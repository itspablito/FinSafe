import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  cabeceraDia,
  claveMes,
  esHoy,
  fechaCorta,
  formatearMoneda,
  formatearMonedaCorta,
  formatearMovimiento,
  hoyIso,
  nombreMes,
  simboloMoneda,
} from './formato'
import { guardarMoneda, leerMoneda } from './preferencias'

// Espacio normal o de no separación entre la cifra y el símbolo, según el motor de Intl
const eur = (cifra: string) => new RegExp(`^${cifra.replace(/[.+]/g, '\\$&')}\\s€$`)

describe('moneda', () => {
  it('formatea con la moneda pedida o la guardada (euro por defecto)', () => {
    expect(formatearMoneda(1500.5)).toMatch(eur('1.500,50'))
    expect(formatearMoneda(1500.5, 'USD')).toBe('$1,500.50')
    expect(formatearMonedaCorta(1140.4)).toMatch(eur('1.140'))
  })

  it('pone el signo según el tipo de movimiento', () => {
    expect(formatearMovimiento(3200, 'INGRESO')).toMatch(eur('+3.200,00'))
    expect(formatearMovimiento(-45, 'GASTO')).toMatch(/^−45,00\s€$/)
  })

  it('obtiene el símbolo de la moneda', () => {
    expect(simboloMoneda('EUR')).toBe('€')
    expect(simboloMoneda('USD')).toBe('$')
  })
})

describe('preferencia de moneda', () => {
  const almacen = new Map<string, string>()

  beforeEach(() => {
    almacen.clear()
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => almacen.get(k) ?? null,
      setItem: (k: string, v: string) => almacen.set(k, v),
    })
  })

  afterEach(() => vi.unstubAllGlobals())

  it('guarda y lee la moneda elegida', () => {
    guardarMoneda('COP')
    expect(leerMoneda()).toBe('COP')
  })

  it('ignora valores desconocidos y vuelve al euro', () => {
    almacen.set('moneda', 'XYZ')
    expect(leerMoneda()).toBe('EUR')
  })

  it('funciona aunque el navegador no permita guardar', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new Error('bloqueado')
      },
      setItem: () => {
        throw new Error('bloqueado')
      },
    })
    expect(() => guardarMoneda('USD')).not.toThrow()
    expect(leerMoneda()).toBe('EUR')
  })
})

describe('fechas', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 11, 7, 10, 0))
  })

  afterEach(() => vi.useRealTimers())

  it('nombra los meses y arma la clave año-mes', () => {
    expect(nombreMes(1)).toBe('Enero')
    expect(nombreMes(12)).toBe('Diciembre')
    expect(claveMes(2026, 6)).toBe('2026-06')
  })

  it('acorta la fecha sin depender de la zona horaria', () => {
    expect(fechaCorta('2026-06-18')).toBe('18 jun')
  })

  it('reconoce el día de hoy', () => {
    expect(hoyIso()).toBe('2026-12-07')
    expect(esHoy('2026-12-07')).toBe(true)
    expect(esHoy('2026-12-06')).toBe(false)
  })

  it('arma las cabeceras de la lista por día', () => {
    expect(cabeceraDia('2026-12-07')).toBe('HOY · 07 DIC')
    expect(cabeceraDia('2026-12-01')).toBe('01 DICIEMBRE')
  })
})
