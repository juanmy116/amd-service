import { describe, expect, it } from 'vitest'
import { dedupeDevicesBySerial, parseBillingCounter, planSync } from './princity-parse'

describe('planSync', () => {
  const now = new Date('2026-12-07T12:00:00Z')
  const day = 24 * 60 * 60 * 1000
  const ago = (days: number) => new Date(now.getTime() - days * day).toISOString()
  const contracts = [{ prefix: '1' }, { prefix: '2' }, { prefix: '3' }]
  const dev = (serial: string, contractPrefix: string, lastSeen?: string | null) => ({ serial, contractPrefix, lastSeen })
  const plan = (devices: ReturnType<typeof dev>[], existing: [string, string | null][] = [], clients: string[] = []) =>
    planSync({ contracts, devices, existingMachines: new Map(existing), existingClientPrefixes: new Set(clients), now })

  it('fecha reciente: se crea, y su cliente también', () => {
    const p = plan([dev('A', '1', ago(2))])
    expect(p.machinesToCreate.map(d => d.serial)).toEqual(['A'])
    expect(p.clientsToCreate.map(c => c.prefix)).toEqual(['1'])
  })

  it('justo en el límite de 30 días: se crea; un segundo más: antigua', () => {
    expect(plan([dev('A', '1', ago(30))]).machinesToCreate).toHaveLength(1)
    const p = plan([dev('A', '1', new Date(now.getTime() - 30 * day - 1000).toISOString())])
    expect(p.machinesSkipped).toEqual([{ device: expect.objectContaining({ serial: 'A' }), reason: 'antigua' }])
  })

  it('antigua: no se crea ni su cliente', () => {
    const p = plan([dev('A', '1', ago(90))])
    expect(p.machinesToCreate).toEqual([])
    expect(p.clientsToCreate).toEqual([])
  })

  it('fecha ausente o ilegible: sin_fecha', () => {
    const p = plan([dev('A', '1'), dev('B', '1', null), dev('C', '1', 'pas une date')])
    expect(p.machinesSkipped.map(s => s.reason)).toEqual(['sin_fecha', 'sin_fecha', 'sin_fecha'])
    expect(p.machinesToCreate).toEqual([])
  })

  it('máquina existente: no se filtra por fecha; se enlaza solo si le falta el id', () => {
    const p = plan([dev('A', '1', ago(400)), dev('B', '1')], [['A', null], ['B', '1-1']])
    expect(p.machinesToCreate).toEqual([])
    expect(p.machinesSkipped).toEqual([])
    expect(p.machinesToLink.map(d => d.serial)).toEqual(['A'])
  })

  it('cliente sin equipos válidos: no se crea', () => {
    const p = plan([dev('A', '1', ago(1)), dev('B', '2', ago(100))])
    expect(p.clientsToCreate.map(c => c.prefix)).toEqual(['1'])
  })

  it('cliente nuevo cuyo único equipo ya existe en machines: se crea', () => {
    expect(plan([dev('A', '2')], [['A', '2-0']]).clientsToCreate.map(c => c.prefix)).toEqual(['2'])
  })

  it('cliente ya existente: no se vuelve a crear', () => {
    expect(plan([dev('A', '1', ago(1))], [], ['1']).clientsToCreate).toEqual([])
  })
})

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
