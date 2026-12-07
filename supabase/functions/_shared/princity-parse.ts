// Lectura de las respuestas de Princity. Módulo puro (sin imports de Deno) para poder testearlo con vitest.
//
// La petición v3 exige nombres LARGOS (`BillingCounter.date`) en fieldIds/filtros/orders, pero
// las entradas de la respuesta llegan con la clave CORTA (`date`, `endMono`…).

export interface BillingCounterReading {
  readingDate:  string   // YYYY-MM-DD
  year:         number
  month:        number
  day:          number
  counterBw:    number
  counterColor: number
}

/**
 * Lee una entrada de `/v3/billingCounters`. Devuelve null si falta la fecha, no es válida
 * o falta `endMono` (nunca se inventa un día ni se importa un contador a 0).
 * `endColor` ausente → 0 (máquinas en blanco y negro).
 */
export function parseBillingCounter(entry: Record<string, unknown>): BillingCounterReading | null {
  // Fecha YYYY-MM-DD, con hora opcional detrás (`T…` o espacio)
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:[T ].*)?$/.exec(String(entry.date ?? '').trim())
  if (!match) return null

  const year  = Number(match[1])
  const month = Number(match[2])
  const day   = Number(match[3])
  if (month < 1 || month > 12 || day < 1 || day > 31) return null

  const counterBw = toCounter(entry.endMono)
  if (counterBw === null) return null

  return {
    readingDate:  `${match[1]}-${match[2]}-${match[3]}`,
    year,
    month,
    day,
    counterBw,
    counterColor: toCounter(entry.endColor) ?? 0,
  }
}

/** Un mismo serial puede salir en varios contratos o estados: se queda uno, con prioridad al ACTIVE. */
export function dedupeDevicesBySerial<T extends { serial?: string; deviceStatus?: string }>(devices: T[]): T[] {
  const bySerial = new Map<string, T>()
  const withoutSerial: T[] = []

  for (const d of devices) {
    const serial = String(d.serial ?? '').trim()
    if (!serial) { withoutSerial.push(d); continue }
    const prev = bySerial.get(serial)
    if (!prev || (prev.deviceStatus !== 'ACTIVE' && d.deviceStatus === 'ACTIVE')) bySerial.set(serial, d)
  }

  return [...bySerial.values(), ...withoutSerial]
}

/** Una máquina nueva solo se da de alta si ha comunicado en los últimos días indicados. */
export const RECENT_DEVICE_DAYS = 30

export interface PlannedDevice {
  serial?:         string
  deviceStatus?:   string
  contractPrefix:  string
  /** Fecha de última comunicación tal como llegó de Princity; solo se pide para candidatos a alta. */
  lastSeen?:       string | null
}

export type SkipReason = 'sin_fecha' | 'antigua'

export interface SyncPlan<D extends PlannedDevice, C extends { prefix: string }> {
  clientsToCreate:  C[]
  machinesToCreate: D[]
  machinesSkipped:  Array<{ device: D; reason: SkipReason }>
  /** Máquinas que ya existen sin `princity_device_id`: solo se les rellena el id. */
  machinesToLink:   D[]
}

/**
 * Decide qué crea la sincronización normal (la usan por igual el modo real y la simulación).
 * - Máquina nueva: solo si `lastSeen` es una fecha de los últimos RECENT_DEVICE_DAYS días
 *   (sin fecha o ilegible → no se crea, por prudencia).
 * - Máquina existente: no se filtra; solo se enlaza si le falta el id de Princity.
 * - Cliente nuevo: solo si tiene al menos una máquina existente o a crear.
 * `existingMachines` mapea serial → princity_device_id actual (null si no tiene).
 */
export function planSync<D extends PlannedDevice, C extends { prefix: string }>(input: {
  contracts:              C[]
  devices:                D[]
  existingMachines:       Map<string, string | null>
  existingClientPrefixes: Set<string>
  now:                    Date
}): SyncPlan<D, C> {
  const limit = input.now.getTime() - RECENT_DEVICE_DAYS * 24 * 60 * 60 * 1000
  const machinesToCreate: D[] = []
  const machinesSkipped: Array<{ device: D; reason: SkipReason }> = []
  const machinesToLink: D[] = []
  const prefixesWithMachines = new Set<string>()

  for (const d of input.devices) {
    const serial = String(d.serial ?? '').trim()
    if (!serial) continue

    if (input.existingMachines.has(serial)) {
      prefixesWithMachines.add(d.contractPrefix)
      if (!input.existingMachines.get(serial)) machinesToLink.push(d)
      continue
    }

    const raw = d.lastSeen == null ? '' : String(d.lastSeen).trim()
    const time = raw ? Date.parse(raw) : NaN
    if (Number.isNaN(time)) {
      machinesSkipped.push({ device: d, reason: 'sin_fecha' })
    } else if (time < limit) {
      machinesSkipped.push({ device: d, reason: 'antigua' })
    } else {
      machinesToCreate.push(d)
      prefixesWithMachines.add(d.contractPrefix)
    }
  }

  const clientsToCreate = input.contracts.filter(c =>
    !input.existingClientPrefixes.has(c.prefix) && prefixesWithMachines.has(c.prefix)
  )

  return { clientsToCreate, machinesToCreate, machinesSkipped, machinesToLink }
}

function toCounter(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null
  const n = Number(value)
  return Number.isFinite(n) ? n : null
}
