import type { ChangeEvent } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { alTeclearImporte, formatearEntrada, importeATexto, leerImporte, separadores } from './importe'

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

  it('devuelve null si el número no es finito', () => {
    expect(leerImporte('9'.repeat(400), 'EUR')).toBeNull()
  })

  it('devuelve null si el campo está vacío', () => {
    expect(leerImporte('', 'EUR')).toBeNull()
    expect(leerImporte('€', 'EUR')).toBeNull()
  })
})

describe('alTeclearImporte', () => {
  /** Simula el evento de React: el input ya trae el valor con lo tecleado */
  function teclear(anterior: string, valor: string, cursor: number, inputType: string, data: string | null = null) {
    const input = { value: valor, selectionStart: cursor, setSelectionRange: vi.fn() }
    vi.stubGlobal('document', { activeElement: input })
    const guardar = vi.fn()
    const evento = { target: input, nativeEvent: { inputType, data } } as unknown as ChangeEvent<HTMLInputElement>
    alTeclearImporte(anterior, guardar, 'EUR')(evento)
    return { guardado: guardar.mock.calls[0][0], input }
  }

  afterEach(() => vi.unstubAllGlobals())

  it('formatea lo tecleado y recoloca el cursor', () => {
    const { guardado, input } = teclear('100.000', '1000000', 7, 'insertText', '0')
    expect(guardado).toBe('1.000.000')
    expect(input.value).toBe('1.000.000')
    expect(input.setSelectionRange).toHaveBeenCalledWith(9, 9)
  })

  it('al borrar un separador con retroceso borra la cifra anterior', () => {
    // "1.000" con el cursor tras el punto: el retroceso quita el punto → se borra el 1
    expect(teclear('1.000', '1000', 1, 'deleteContentBackward').guardado).toBe('0')
  })

  it('al borrar un separador con suprimir borra la cifra siguiente', () => {
    expect(teclear('12.345', '12345', 2, 'deleteContentForward').guardado).toBe('1.245')
  })

  it('interpreta un valor pegado con decimales', () => {
    expect(teclear('', '2500.5', 6, 'insertFromPaste', '2500.5').guardado).toBe('2.500,50')
    expect(teclear('', '$ 1,500', 7, 'insertFromPaste', '$ 1,500').guardado).toBe('1.500')
    expect(teclear('', 'abc', 3, 'insertFromPaste', 'abc').guardado).toBe('')
  })

  it('pegado sin parte entera ni datos del evento (arrastrar y soltar)', () => {
    expect(teclear('', ',50', 3, 'insertFromPaste', ',50').guardado).toBe('0,50')
    expect(teclear('', '1500', 4, 'insertFromDrop').guardado).toBe('1.500')
  })

  it('descarta un valor pegado que no es un número finito', () => {
    const enorme = '9'.repeat(400)
    expect(teclear('', enorme, 400, 'insertFromPaste', enorme).guardado).toBe('')
  })

  it('sin posición de cursor ni foco no recoloca el cursor', () => {
    const input = { value: '1234', selectionStart: null, setSelectionRange: vi.fn() }
    vi.stubGlobal('document', { activeElement: null })
    const guardar = vi.fn()
    const evento = { target: input, nativeEvent: { inputType: 'insertText', data: '4' } } as unknown as ChangeEvent<HTMLInputElement>
    alTeclearImporte('123', guardar, 'EUR')(evento)
    expect(guardar).toHaveBeenCalledWith('1.234')
    expect(input.setSelectionRange).not.toHaveBeenCalled()
  })
})
