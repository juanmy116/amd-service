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

function toCounter(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null
  const n = Number(value)
  return Number.isFinite(n) ? n : null
}
