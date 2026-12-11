import { afterEach, describe, expect, it, vi } from 'vitest'
import type { PresupuestoRespuesta, Transaccion } from '../types'
import {
  exportarCsv,
  notaPresupuesto,
  porcentajeUsado,
  resumirMes,
  rutaConfigurarPresupuesto,
  sumar,
  ultimosMeses,
} from './resumen'

let id = 0
const mov = (fecha: string, tipo: Transaccion['tipo'], valor: number, categoria: Transaccion['categoria']): Transaccion => ({
  id: ++id,
  fecha,
  tipo,
  valor,
  categoria,
  descripcion: 'Prueba',
})

const movimientos = [
  mov('2026-12-01', 'INGRESO', 3200, 'SUELDO'),
  mov('2026-12-01', 'GASTO', 600, 'VIVIENDA'),
  mov('2026-12-07', 'GASTO', 45, 'ALIMENTACION'),
  mov('2026-12-08', 'GASTO', 30, 'TRANSPORTE'),
  mov('2026-12-09', 'GASTO', 20, 'SALUD'),
  mov('2026-12-10', 'GASTO', 10, 'EDUCACION'),
  mov('2026-11-15', 'GASTO', 100, 'ALIMENTACION'),
]

const presupuesto = (p: Partial<PresupuestoRespuesta>): PresupuestoRespuesta => ({
  mes: 12,
  anio: 2026,
  limite: 1500,
  gastoAcumulado: 855,
  saldoDisponible: 645,
  ...p,
})

describe('sumar', () => {
  it('suma solo el tipo pedido', () => {
    expect(sumar(movimientos, 'INGRESO')).toBe(3200)
    expect(sumar(movimientos, 'GASTO')).toBe(805)
  })
})

describe('ultimosMeses', () => {
  it('devuelve 12 meses empezando por el actual y cruzando de año', () => {
    const meses = ultimosMeses(new Date(2026, 1, 15))
    expect(meses).toHaveLength(12)
    expect(meses[0]).toEqual({ mes: 2, anio: 2026 })
    expect(meses[2]).toEqual({ mes: 12, anio: 2025 })
  })
})

describe('resumirMes', () => {
  const r = resumirMes(movimientos, { mes: 12, anio: 2026 })

  it('filtra el mes y ordena del más reciente al más antiguo', () => {
    expect(r.delMes).toHaveLength(6)
    expect(r.delMes[0].fecha).toBe('2026-12-10')
  })

  it('calcula ingresos y gastos del mes y el balance total', () => {
    expect(r.ingresos).toBe(3200)
    expect(r.gastos).toBe(705)
    expect(r.balance).toBe(3200 - 805)
  })

  it('agrupa en "Otros" a partir de la cuarta categoría', () => {
    expect(r.segmentos.map((s) => s.etiqueta)).toEqual(['Vivienda', 'Alimentación', 'Transporte', 'Otros'])
    expect(r.segmentos[3].valor).toBe(30)
  })

  it('con cuatro categorías o menos no agrupa en "Otros"', () => {
    const pocas = resumirMes(movimientos.slice(0, 4), { mes: 12, anio: 2026 })
    expect(pocas.segmentos.map((s) => s.etiqueta)).toEqual(['Vivienda', 'Alimentación', 'Transporte'])
  })
})

describe('porcentajeUsado', () => {
  it('devuelve el porcentaje gastado con tope en 100', () => {
    expect(porcentajeUsado(presupuesto({ gastoAcumulado: 750 }))).toBe(50)
    expect(porcentajeUsado(presupuesto({ gastoAcumulado: 3000 }))).toBe(100)
  })

  it('devuelve 0 sin presupuesto', () => {
    expect(porcentajeUsado(null)).toBe(0)
  })
})

describe('presupuesto del mes', () => {
  it('enlaza al perfil con el mes consultado', () => {
    expect(rutaConfigurarPresupuesto({ mes: 11, anio: 2026 })).toBe('/perfil?mes=11&anio=2026')
  })

  it('indica cuánto viene de los grupos solo si hay gastos de grupo', () => {
    expect(notaPresupuesto(presupuesto({ gastoGrupos: 210 }))).toMatch(/utilizados · 210\s€ de grupos$/)
    expect(notaPresupuesto(presupuesto({ gastoGrupos: 0 }))).toMatch(/utilizados$/)
  })
})

describe('exportarCsv', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('descarga un CSV con cabecera, comillas escapadas y BOM para Excel', async () => {
    const enlace = { href: '', download: '', click: vi.fn() }
    vi.stubGlobal('document', { createElement: () => enlace })
    const crear = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:csv')
    const liberar = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})

    exportarCsv([{ ...movimientos[1], descripcion: 'Alquiler "piso"' }], 'finsafe-2026-12.csv')

    expect(enlace.download).toBe('finsafe-2026-12.csv')
    expect(enlace.click).toHaveBeenCalled()
    expect(liberar).toHaveBeenCalledWith('blob:csv')
    const blob = crear.mock.calls[0][0] as Blob
    // BOM UTF-8 (EF BB BF) al inicio para que Excel muestre bien las tildes; .text() lo quita al leer
    expect([...new Uint8Array(await blob.arrayBuffer()).slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf])
    expect(await blob.text()).toBe(
      '"Fecha","Descripción","Categoría","Tipo","Valor"\n' +
        '"2026-12-01","Alquiler ""piso""","Vivienda","GASTO","600"',
    )
  })
})
