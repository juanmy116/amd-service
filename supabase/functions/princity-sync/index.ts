import { getPrincityClient }                      from '../_shared/princity-client.ts'
import { getAdminClient, updateHealth, writeLog } from '../_shared/db.ts'
import { notifyAdmin }                            from '../_shared/notify.ts'
import { isValidSecretKey }                       from '../_shared/secret-key.ts'
import { dedupeDevicesBySerial, planSync }        from '../_shared/princity-parse.ts'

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

// `lastUpdate` NO viene en /v1/devices ni en /v1/deviceDetails (modelos Device v1 / DetailedDevice v1).
// La fecha de última comunicación se toma de `currentCounter.date` («día en que se leyó el contador»)
// de /v1/deviceDetails, y solo se pide para los candidatos a alta (equipos que aún no están en `machines`).
interface V1DeviceDetails {
  currentCounter?: { date?: string | null } | null
}

async function fetchLastSeen(
  princity: ReturnType<typeof getPrincityClient>,
  candidates: Array<{ id: string }>
) {
  const lastSeen = new Map<string, string | null>()
  let failedCalls = 0
  const batchSize = 10

  for (let i = 0; i < candidates.length; i += batchSize) {
    await Promise.all(
      candidates.slice(i, i + batchSize).map(d =>
        princity.getV1<V1DeviceDetails>('/v1/deviceDetails', { deviceId: d.id })
          .then(details => { lastSeen.set(d.id, details.currentCounter?.date ?? null) })
          .catch(err => {
            console.error(`[princity-sync] deviceDetails fetch error for ${d.id}:`, err instanceof Error ? err.message : String(err))
            failedCalls++
          })
      )
    )
  }

  return { lastSeen, failedCalls }
}

// Supabase corta cada consulta a 1000 filas: se lee por páginas hasta agotar la tabla.
async function selectAll<T>(
  page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>
): Promise<T[]> {
  const pageSize = 1000
  const rows: T[] = []
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await page(from, from + pageSize - 1)
    if (error) throw new Error(`DB_READ_FAILED: ${error.message}`)
    rows.push(...(data ?? []))
    if ((data ?? []).length < pageSize) return rows
  }
}

// Lectura + decisión (idéntica en modo real y en simulación). No escribe nada.
// `assumeCleanup` (solo simulación): trata como existentes únicamente las máquinas con línea de
// contrato abierta y los clientes con algún contrato, es decir, lo que quedará tras la limpieza.
async function buildSyncPlan(
  db: ReturnType<typeof getAdminClient>,
  princity: ReturnType<typeof getPrincityClient>,
  assumeCleanup = false
) {
  const contracts = await princity.getV1<V1Contract[]>('/v1/contracts')
  const { devices, failedCalls: deviceListFailures } = await fetchAllDevices(princity, contracts)

  let machineRows = await selectAll<{ numero_serie: string; princity_device_id: string | null }>(
    (from, to) => db.from('machines').select('numero_serie, princity_device_id').order('numero_serie').range(from, to)
  )
  let clientRows = await selectAll<{ id: number; princity_company_id: string | null }>(
    (from, to) => db.from('clients').select('id, princity_company_id').order('id').range(from, to)
  )

  if (assumeCleanup) {
    const openLines = await selectAll<{ machine_id: string }>(
      (from, to) => db.from('contract_machines').select('machine_id').is('date_fin', null).order('id').range(from, to)
    )
    const contractRows = await selectAll<{ client_id: number }>(
      (from, to) => db.from('contracts').select('client_id').order('id').range(from, to)
    )
    const serialsWithLine   = new Set(openLines.map(l => l.machine_id))
    const clientsWithContract = new Set(contractRows.map(c => c.client_id))
    machineRows = machineRows.filter(m => serialsWithLine.has(m.numero_serie))
    clientRows  = clientRows.filter(c => clientsWithContract.has(c.id))
  }

  const existingMachines = new Map<string, string | null>(
    machineRows.map(m => [m.numero_serie, m.princity_device_id ?? null])
  )
  const existingClientPrefixes = new Set<string>(
    clientRows.map(c => c.princity_company_id).filter((p): p is string => !!p)
  )

  // Detalle solo de los candidatos a alta
  const candidates = devices.filter(d => {
    const serie = String(d.serial ?? '').trim()
    return serie && !existingMachines.has(serie)
  })
  const { lastSeen, failedCalls: detailFailures } = await fetchLastSeen(princity, candidates)

  const plan = planSync({
    contracts,
    devices: devices.map(d => ({ ...d, lastSeen: lastSeen.get(d.id) ?? null })),
    existingMachines,
    existingClientPrefixes,
    now: new Date(),
  })

  return {
    plan,
    companiesTotal: contracts.length,
    devicesTotal:   devices.length,
    failedCalls:    deviceListFailures + detailFailures,
    existingMachinesCount: existingMachines.size,
    existingClientsCount:  existingClientPrefixes.size,
  }
}

async function runNormalSync(
  db: ReturnType<typeof getAdminClient>,
  princity: ReturnType<typeof getPrincityClient>
) {
  const { plan, companiesTotal, devicesTotal, failedCalls } = await buildSyncPlan(db, princity)
  let created = 0
  let insertErrors = 0
  const newSerials: string[] = []

  for (const c of plan.clientsToCreate) {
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
      insertErrors++
      continue
    }
    await notifyAdmin(
      `🆕 NOUVEAU CLIENT PRINCITY\nEntreprise: ${c.location.name}\nID Princity: ${c.prefix}\n→ À lier manuellement: /admin/clients`
    )
    created++
  }

  for (const d of plan.machinesToCreate) {
    const serie = String(d.serial).trim()
    const { error } = await db.from('machines').insert({
      numero_serie:       serie,
      marque:             d.deviceModel?.manufacturer ?? 'Ricoh',
      modele:             d.deviceModel?.name ?? '',
      type:               d.deviceModel?.color === true ? 'color' : 'noir_blanc',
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
  }

  for (const d of plan.machinesToLink) {
    await db.from('machines').update({ princity_device_id: d.id }).eq('numero_serie', String(d.serial).trim())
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

  return { created, companiesTotal, devicesTotal, failedCalls, insertErrors, skippedMachines: plan.machinesSkipped.length }
}

// Simulación: misma lectura y misma decisión que runNormalSync, pero sin escribir nada.
async function runDryRun(
  db: ReturnType<typeof getAdminClient>,
  princity: ReturnType<typeof getPrincityClient>,
  assumeCleanup: boolean
) {
  const { plan, companiesTotal, devicesTotal, failedCalls, existingMachinesCount, existingClientsCount } =
    await buildSyncPlan(db, princity, assumeCleanup)

  return {
    assumeCleanup,
    counts: {
      existingMachinesCount,
      existingClientsCount,
      companiesTotal,
      devicesTotal,
      clientsToCreate:  plan.clientsToCreate.length,
      machinesToCreate: plan.machinesToCreate.length,
      machinesSkipped:  plan.machinesSkipped.length,
      sinFecha:         plan.machinesSkipped.filter(s => s.reason === 'sin_fecha').length,
      antigua:          plan.machinesSkipped.filter(s => s.reason === 'antigua').length,
      machinesToLink:   plan.machinesToLink.length,
      failedCalls,
    },
    clientsToCreate: plan.clientsToCreate.map(c => ({ prefix: c.prefix, name: c.location.name })),
    machinesToCreate: plan.machinesToCreate.map(d => ({
      serial:   d.serial,
      model:    d.deviceModel?.name ?? null,
      client:   d.companyName,
      status:   d.deviceStatus,
      lastSeen: d.lastSeen,
    })),
    machinesSkipped: plan.machinesSkipped.map(s => ({
      serial:   s.device.serial,
      client:   s.device.companyName,
      reason:   s.reason,
      lastSeen: s.device.lastSeen,
    })),
    machinesToLink: plan.machinesToLink.map(d => ({ serial: d.serial, princityDeviceId: d.id })),
  }
}

Deno.serve(async (req: Request) => {
  const db       = getAdminClient()
  const princity = getPrincityClient()

  const body = await req.json().catch(() => ({})) as { mode?: string; assumeCleanup?: boolean }
  const mode = body.mode === 'initial' || body.mode === 'dry-run' ? body.mode : 'normal'

  // El modo 'initial' ejecuta wipe_data_tables (TRUNCATE de clientes, contratos, máquinas,
  // incidencias, contadores…): exige una secret key del proyecto en Authorization, que solo
  // envía la Server Action de /admin/princity (createAdminClient). El modo 'dry-run' (simulación
  // de 'normal' sin escribir nada) devuelve nombres de clientes: exige la misma clave.
  // El cron diario llama sin Authorization y en modo 'normal', que solo inserta lo que falta.
  if (mode === 'initial' || mode === 'dry-run') {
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
    if (mode === 'dry-run') {
      return new Response(JSON.stringify({ ok: true, mode, ...await runDryRun(db, princity, body.assumeCleanup === true) }), {
        headers: { 'Content-Type': 'application/json' },
      })
    }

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
        ? `${result.failedCalls ?? 0} llamadas a /v1/devices o /v1/deviceDetails fallidas, ${result.insertErrors ?? 0} inserciones fallidas`
        : undefined,
    })

    return new Response(JSON.stringify({ ok: true, mode, ...result }), {
      headers: { 'Content-Type': 'application/json' },
    })

  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    console.error(`[${FUNCTION_NAME}]`, msg)

    if (mode === 'dry-run') {
      return new Response(JSON.stringify({ ok: false, error: msg }), {
        status:  500,
        headers: { 'Content-Type': 'application/json' },
      })
    }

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
