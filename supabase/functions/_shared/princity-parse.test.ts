import { describe, expect, it } from 'vitest'
import { dedupeDevicesBySerial, parseBillingCounter } from './princity-parse'

describe('dedupeDevicesBySerial', () => {
  it('mismo serial: prioridad al ACTIVE, sea cual sea el orden', () => {
    const a = { id: '1-0', serial: 'S1', deviceStatus: 'INACTIVE' }
    const b = { id: '2-0', serial: 'S1', deviceStatus: 'ACTIVE' }
    expect(dedupeDevicesBySerial([a, b])).toEqual([b])
    expect(dedupeDevicesBySerial([b, a])).toEqual([b])
  })

  it('series distintas se conservan y las vacías no se mezclan', () => {
    expect(dedupeDevicesBySerial([{ serial: 'S1' }, { serial: 'S2' }, { serial: '' }, {}])).toHaveLength(4)
  })
})

describe('parseBillingCounter', () => {
  it('clave corta: lee fecha y contadores', () => {
    expect(parseBillingCounter({ date: '2026-09-15', deviceId: '17-0', endMono: 42497, endColor: 28210 })).toEqual({
      readingDate: '2026-09-15', year: 2026, month: 9, day: 15, counterBw: 42497, counterColor: 28210,
    })
  })

  it('claves largas: devuelve null', () => {
    expect(parseBillingCounter({
      'BillingCounter.date': '2026-09-15', 'BillingCounter.endMono': 10, 'BillingCounter.endColor': 5,
    })).toBeNull()
  })

  it('fecha con hora: el día no cae a NaN ni a 1', () => {
    expect(parseBillingCounter({ date: '2026-09-15T02:00:00.000+00:00', endMono: 1 })?.day).toBe(15)
    expect(parseBillingCounter({ date: '2026-09-15 02:00:00', endMono: 1 })?.readingDate).toBe('2026-09-15')
  })

  it('fecha ausente o inválida: null', () => {
    expect(parseBillingCounter({ endMono: 1 })).toBeNull()
    expect(parseBillingCounter({ date: 'hier', endMono: 1 })).toBeNull()
    expect(parseBillingCounter({ date: '2026-09', endMono: 1 })).toBeNull()
    expect(parseBillingCounter({ date: '2026-13-01', endMono: 1 })).toBeNull()
    expect(parseBillingCounter({ date: '2026-09-00', endMono: 1 })).toBeNull()
  })

  it('sin endMono (o no numérico): null, no importa un 0', () => {
    expect(parseBillingCounter({ date: '2026-09-15', endColor: 5 })).toBeNull()
    expect(parseBillingCounter({ date: '2026-09-15', endMono: null })).toBeNull()
    expect(parseBillingCounter({ date: '2026-09-15', endMono: 'abc' })).toBeNull()
  })

  it('sin endColor: color a 0', () => {
    expect(parseBillingCounter({ date: '2026-09-15', endMono: 100 })?.counterColor).toBe(0)
  })

  it('endMono 0 real es válido', () => {
    expect(parseBillingCounter({ date: '2026-09-15', endMono: 0 })?.counterBw).toBe(0)
  })
})
