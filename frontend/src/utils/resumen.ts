import type { SegmentoDona } from '../components/DonaCategorias'
import type { CategoriaFinanciera, PresupuestoRespuesta, TipoTransaccion, Transaccion } from '../types'
import { CATEGORIAS, COLORES_DONA } from './categorias'
import { claveMes, formatearMonedaCorta } from './formato'

export interface Periodo {
  mes: number
  anio: number
}

export const sumar = (lista: Transaccion[], tipo: TipoTransaccion) =>
  lista.filter((t) => t.tipo === tipo).reduce((suma, t) => suma + t.valor, 0)

/** Últimos 12 meses (el actual primero) para el selector de periodo */
export function ultimosMeses(hoy: Date): Periodo[] {
  return Array.from({ length: 12 }, (_, i) => {
    const f = new Date(hoy.getFullYear(), hoy.getMonth() - i, 1)
    return { mes: f.getMonth() + 1, anio: f.getFullYear() }
  })
}

/** Movimientos del mes (más recientes primero), totales y segmentos de la dona */
export function resumirMes(transacciones: Transaccion[], periodo: Periodo) {
  const clave = claveMes(periodo.anio, periodo.mes)
  const delMes = transacciones
    .filter((t) => t.fecha.startsWith(clave))
    .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id - a.id)

  const porCategoria = new Map<CategoriaFinanciera, number>()
  delMes
    .filter((t) => t.tipo === 'GASTO')
    .forEach((t) => porCategoria.set(t.categoria, (porCategoria.get(t.categoria) ?? 0) + t.valor))

  // Máximo 4 segmentos: las 3 categorías más altas + "Otros"
  const ordenadas = [...porCategoria.entries()].sort((a, b) => b[1] - a[1])
  const hayResto = ordenadas.length > 4
  const principales = hayResto ? ordenadas.slice(0, 3) : ordenadas
  const segmentos: SegmentoDona[] = principales.map(([cat, valor], i) => ({
    etiqueta: CATEGORIAS[cat].etiqueta,
    valor,
    color: COLORES_DONA[i],
  }))
  if (hayResto) {
    segmentos.push({
      etiqueta: 'Otros',
      valor: ordenadas.slice(3).reduce((suma, [, v]) => suma + v, 0),
      color: COLORES_DONA[3],
    })
  }

  return {
    delMes,
    ingresos: sumar(delMes, 'INGRESO'),
    gastos: sumar(delMes, 'GASTO'),
    balance: sumar(transacciones, 'INGRESO') - sumar(transacciones, 'GASTO'),
    segmentos,
  }
}

export type ResumenMes = ReturnType<typeof resumirMes>

export function exportarCsv(lista: Transaccion[], nombreArchivo: string) {
  const filas = [
    ['Fecha', 'Descripción', 'Categoría', 'Tipo', 'Valor'],
    ...lista.map((t) => [
      t.fecha,
      t.descripcion,
      CATEGORIAS[t.categoria].etiqueta,
      t.tipo,
      String(t.valor),
    ]),
  ]
  const csv = filas.map((f) => f.map((c) => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n')
  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = nombreArchivo
  a.click()
  URL.revokeObjectURL(url)
}

/** % del presupuesto mensual ya gastado (0–100) */
export const porcentajeUsado = (p: PresupuestoRespuesta | null) =>
  p && p.limite > 0 ? Math.min(100, (p.gastoAcumulado / p.limite) * 100) : 0

/** Enlace "Configurar": abre el perfil con el mes que se está consultando */
export const rutaConfigurarPresupuesto = (p: Periodo) => `/perfil?mes=${p.mes}&anio=${p.anio}`

/** "645 € de 1.500 € utilizados · 120 € de grupos" */
export function notaPresupuesto(p: PresupuestoRespuesta) {
  const base = `${formatearMonedaCorta(p.gastoAcumulado)} de ${formatearMonedaCorta(p.limite)} utilizados`
  return p.gastoGrupos ? `${base} · ${formatearMonedaCorta(p.gastoGrupos)} de grupos` : base
}
