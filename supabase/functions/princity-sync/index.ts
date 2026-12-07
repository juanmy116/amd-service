import { getPrincityClient }                      from '../_shared/princity-client.ts'
import { getAdminClient, updateHealth, writeLog } from '../_shared/db.ts'
import { notifyAdmin }                            from '../_shared/notify.ts'
import { isValidSecretKey }                       from '../_shared/secret-key.ts'
import { dedupeDevicesBySerial }                  from '../_shared/princity-parse.ts'

const FUNCTION_NAME = 'princity-sync'

interface V1Contract {
  prefix:           string
  location:         { name: string; street?: string; city?: string; postalCode?: string; phone?: string | null; email?: string | null; active?: boolean }
  timezone?:        string
  taxNumber?:       string | null
  settlementMethod?: string
}

interface V1Device {
  id:           string
  serial?:      string
  mac?:         string
  hostname?:    string
  sysName?:     string
  sysLocation?: string
  hrDeviceDescr?: string
  deviceModel?: { name?: string; manufacturer?: string; color?: boolean }
  deviceStatus?: string
}

// `status` es obligatorio en /v1/devices. No se pide DELETED: son equipos dados de baja en Princity
// y un mismo serial puede salir borrado en un contrato y activo en otro.
const DEVICE_STATUSES = ['ACTIVE', 'INACTIVE'] as const

async function fetchAllDevices(princity: ReturnType<typeof getPrincityClient>, contracts: V1Contract[]) {
  // Paralelizar en lotes de 5 contratos (2 llamadas cada uno = 10 a la vez) para no saturar
  const batchSize = 5
  const allDevices: Array<V1Device & { contractPrefix: string; companyName: string }> = []
  let failedCalls = 0

  for (let i = 0; i < contracts.length; i += batchSize) {
    const batch = contracts.slice(i, i + batchSize)
    const results = await Promise.all(
      batch.flatMap(c =>
        DEVICE_STATUSES.map(status =>
          princity.getV1<V1Device[]>('/v1/devices', { contract: c.prefix, status })
            .then(devices => devices.map(d => ({ ...d, contractPrefix: c.prefix, companyName: c.location.name })))
            .catch(err => {
              console.error(`[princity-sync] devices fetch error for contract ${c.prefix} (${status}):`, err instanceof Error ? err.message : String(err))
              failedCalls++
              return []
            })
        )
      )
    )
    for (const list of results) allDevices.push(...list)
  }

  return { devices: dedupeDevicesBySerial(allDevices), failedCalls }
}

async function runInitialImport(
  db: ReturnType<typeof getAdminClient>,
  princity: ReturnType<typeof getPrincityClient>
) {
  // 1. Borrar datos existentes en orden FK
  const { error: wipeErr } = await db.rpc('wipe_data_tables')
  if (wipeErr) throw new Error(`WIPE_FAILED: ${wipeErr.message}`)

  // 2. Obtener contratos (= clientes en Princity)
  const contracts = await princity.getV1<V1Contract[]>('/v1/contracts')

  // 3. Insertar clientes
  let clientsCreated = 0
  let clientsFailed  = 0
  for (const c of contracts) {
    const { error } = await db.from('clients').insert({
      nom_client:          c.location.name,
      princity_company_id: c.prefix,
      princity_prefix:     c.prefix,
      adresse:             c.location.street ?? null,
      ville:               c.location.city ?? null,
      telephone:           c.location.phone ?? null,
      email:               c.location.email ?? null,
      ninea:               c.taxNumber ?? null,
      active:              c.location.active ?? true,
    })
    if (error) {
      console.error(`[princity-sync] client insert error (${c.prefix} ${c.location.name}):`, error.message)
      clientsFailed++
    } else {
      clientsCreated++
    }
  }

  // 4. Obtener todos los equipos (paralelo en lotes)
  const { devices } = await fetchAllDevices(princity, contracts)

  // 5. Insertar equipos
  let machinesCreated = 0
  let machinesFailed  = 0
  for (const d of devices) {
    const serie = String(d.serial ?? '').trim()
    if (!serie) continue

    const isColor = d.deviceModel?.color === true

    const { error } = await db.from('machines').insert({
      numero_serie:       serie,
      marque:             d.deviceModel?.manufacturer ?? 'Ricoh',
      modele:             d.deviceModel?.name ?? '',
      type:               isColor ? 'color' : 'noir_blanc',
      princity_device_id: d.id,
      princity_pending:   true,
      active:             d.deviceStatus === 'ACTIVE',
    })
    if (error) {
      console.error(`[princity-sync] machine insert error (${d.id} ${serie}):`, error.message)
      machinesFailed++
    } else {
      machinesCreated++
    }
  }

  return {
    clientsCreated,
    machinesCreated,
    companiesTotal: contracts.length,
    devicesTotal:   devices.length,
  }
}

async function runNormalSync(
  db: ReturnType<typeof getAdminClient>,
  princity: ReturnType<typeof getPrincityClient>
) {
  let created = 0
  let insertErrors = 0
  const newSerials: string[] = []

  // 1. Contratos
  const contracts = await princity.getV1<V1Contract[]>('/v1/contracts')

  for (const c of contracts) {
    const { data: existing } = await db.from('clients')
      .select('id').eq('princity_company_id', c.prefix).maybeSingle()

    if (!existing) {
      await db.from('clients').insert({
        nom_client:          c.location.name,
        princity_company_id: c.prefix,
        princity_prefix:     c.prefix,
        adresse:             c.location.street ?? null,
        ville:               c.location.city ?? null,
        telephone:           c.location.phone ?? null,
        email:               c.location.email ?? null,
        ninea:               c.taxNumber ?? null,
        active:              c.location.active ?? true,
      })
      await notifyAdmin(
        `🆕 NOUVEAU CLIENT PRINCITY\nEntreprise: ${c.location.name}\nID Princity: ${c.prefix}\n→ À lier manuellement: /admin/clients`
      )
      created++
    }
  }

  // 2. Equipos
  const { devices, failedCalls } = await fetchAllDevices(princity, contracts)

  for (const d of devices) {
    const serie = String(d.serial ?? '').trim()
    if (!serie) continue

    const isColor = d.deviceModel?.color === true

    const { data: existing } = await db.from('machines')
      .select('numero_serie, princity_device_id').eq('numero_serie', serie).maybeSingle()

    if (!existing) {
      const { error } = await db.from('machines').insert({
        numero_serie:       serie,
        marque:             d.deviceModel?.manufacturer ?? 'Ricoh',
        modele:             d.deviceModel?.name ?? '',
        type:               isColor ? 'color' : 'noir_blanc',
        princity_device_id: d.id,
        princity_pending:   true,
        active:             d.deviceStatus === 'ACTIVE',
      })
      if (error) {
        console.error(`[princity-sync] machine insert error (${d.id} ${serie}):`, error.message)
        insertErrors++
        continue
      }
      newSerials.push(serie)
      created++
    } else if (!existing.princity_device_id) {
      await db.from('machines').update({ princity_device_id: d.id })
        .eq('numero_serie', serie)
    }
  }

  // Un solo aviso: la primera ejecución tras el arreglo puede crear decenas de máquinas de golpe
  if (newSerials.length > 0) {
    const maxListed = 20
    const listed = newSerials.slice(0, maxListed).join(', ')
    const more   = newSerials.length > maxListed ? ` … (+${newSerials.length - maxListed})` : ''
    await notifyAdmin(
      `🆕 NOUVEAUX ÉQUIPEMENTS PRINCITY\nÉquipements créés: ${newSerials.length}\nSéries: ${listed}${more}\n→ Créer les contrats: /admin/contracts`
    )
  }

  return { created, companiesTotal: contracts.length, devicesTotal: devices.length, failedCalls, insertErrors }
}

Deno.serve(async (req: Request) => {
  const db       = getAdminClient()
  const princity = getPrincityClient()

  const body = await req.json().catch(() => ({})) as { mode?: string }
  const mode = body.mode === 'initial' ? 'initial' : 'normal'

  // El modo 'initial' ejecuta wipe_data_tables (TRUNCATE de clientes, contratos, máquinas,
  // incidencias, contadores…): exige una secret key del proyecto en Authorization, que solo
  // envía la Server Action de /admin/princity (createAdminClient). El cron diario llama sin
  // Authorization y en modo 'normal', que solo inserta lo que falta.
  if (mode === 'initial') {
    const auth  = req.headers.get('Authorization') ?? ''
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : ''
    if (!isValidSecretKey(token)) {
      return new Response(JSON.stringify({ ok: false, error: 'Non autorisé' }), {
        status:  401,
        headers: { 'Content-Type': 'application/json' },
      })
    }
  }

  try {
    let result: Record<string, number>

    if (mode === 'initial') {
      result = await runInitialImport(db, princity)
      await notifyAdmin(
        `✅ IMPORTATION INITIALE TERMINÉE\n` +
        `Clients: ${result.clientsCreated}/${result.companiesTotal}\n` +
        `Machines: ${result.machinesCreated}/${result.devicesTotal}\n` +
        `→ Étape suivante: créer les contrats dans /admin/contracts`
      )
    } else {
      result = await runNormalSync(db, princity)
    }

    const failures = (result.failedCalls ?? 0) + (result.insertErrors ?? 0)

    await updateHealth(db, FUNCTION_NAME, true)
    await writeLog(db, {
      functionName:     FUNCTION_NAME,
      endpointCalled:   '/v1/contracts + /v1/devices',
      status:           failures > 0 ? 'partial' : 'success',
      recordsProcessed: (result.companiesTotal ?? 0) + (result.devicesTotal ?? 0),
      recordsCreated:   result.created ?? (result.clientsCreated ?? 0) + (result.machinesCreated ?? 0),
      errorMessage:     failures > 0
        ? `${result.failedCalls ?? 0} llamadas a /v1/devices fallidas, ${result.insertErrors ?? 0} inserciones fallidas`
        : undefined,
    })

    return new Response(JSON.stringify({ ok: true, mode, ...result }), {
      headers: { 'Content-Type': 'application/json' },
    })

  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    console.error(`[${FUNCTION_NAME}]`, msg)
    await updateHealth(db, FUNCTION_NAME, false, msg).catch(() => {})
    await writeLog(db, {
      functionName:     FUNCTION_NAME,
      endpointCalled:   '/v1/contracts + /v1/devices',
      status:           'error',
      recordsProcessed: 0,
      recordsCreated:   0,
      errorMessage:     msg,
    }).catch(() => {})

    return new Response(JSON.stringify({ ok: false, error: msg }), {
      status:  500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
})
