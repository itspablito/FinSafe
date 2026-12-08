import { describe, expect, it } from 'vitest'
import { formatearEntrada, importeATexto, leerImporte, separadores } from './importe'

describe('separadores', () => {
  it('usa punto de miles y coma decimal en euros', () => {
    expect(separadores('EUR')).toEqual({ miles: '.', decimal: ',', decimales: 2 })
  })

  it('usa coma de miles y punto decimal en dólares', () => {
    expect(separadores('USD')).toEqual({ miles: ',', decimal: '.', decimales: 2 })
  })

  it('no admite decimales en pesos colombianos', () => {
    expect(separadores('COP').decimales).toBe(0)
  })
})

describe('importeATexto', () => {
  it('agrupa de tres en tres sin decimales si son cero', () => {
    expect(importeATexto(1250000, 'EUR')).toBe('1.250.000')
    expect(importeATexto(1250000, 'USD')).toBe('1,250,000')
  })

  it('muestra los decimales cuando los hay', () => {
    expect(importeATexto(1500.5, 'EUR')).toBe('1.500,50')
    expect(importeATexto(1500.5, 'USD')).toBe('1,500.50')
  })

  it('redondea en monedas sin decimales', () => {
    expect(importeATexto(1999.6, 'COP')).toBe('2.000')
  })
})

describe('formatearEntrada', () => {
  it('pone el separador de miles mientras se escribe', () => {
    expect(formatearEntrada('1250000', 7, 'EUR')).toEqual({ texto: '1.250.000', cursor: 9 })
  })

  it('reagrupa al escribir en medio y deja el cursor tras la cifra escrita', () => {
    // "125.000" con un 7 tecleado tras el 5 → "1257.000"
    expect(formatearEntrada('1257.000', 4, 'EUR')).toEqual({ texto: '1.257.000', cursor: 5 })
  })

  it('convierte el punto final en coma decimal en euros', () => {
    expect(formatearEntrada('2.500.', 6, 'EUR')).toEqual({ texto: '2.500,', cursor: 6 })
  })

  it('limita los decimales a los de la moneda', () => {
    expect(formatearEntrada('10,999', 6, 'EUR').texto).toBe('10,99')
  })

  it('ignora el separador decimal en pesos colombianos', () => {
    expect(formatearEntrada('2500.', 5, 'COP').texto).toBe('2.500')
  })

  it('quita los ceros a la izquierda y completa "0," al empezar por la coma', () => {
    expect(formatearEntrada('0007', 4, 'EUR').texto).toBe('7')
    expect(formatearEntrada(',5', 2, 'EUR')).toEqual({ texto: '0,5', cursor: 3 })
  })

  it('descarta letras y símbolos', () => {
    expect(formatearEntrada('1a2b3€', 6, 'EUR').texto).toBe('123')
  })

  it('devuelve vacío si no hay cifras', () => {
    expect(formatearEntrada('', 0, 'EUR')).toEqual({ texto: '', cursor: 0 })
  })
})

describe('leerImporte', () => {
  it('lee el texto con los separadores de la moneda', () => {
    expect(leerImporte('1.250.000', 'EUR')).toBe(1250000)
    expect(leerImporte('1.500,50', 'EUR')).toBe(1500.5)
    expect(leerImporte('1,500.50', 'USD')).toBe(1500.5)
  })

  it('devuelve null si el campo está vacío', () => {
    expect(leerImporte('', 'EUR')).toBeNull()
    expect(leerImporte('€', 'EUR')).toBeNull()
  })
})
