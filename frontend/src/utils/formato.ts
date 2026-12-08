import type { TipoTransaccion } from '../types'

// Para pesos colombianos: LOCALE = 'es-CO', MONEDA = 'COP' y DECIMALES = 0
const LOCALE = 'de-DE'
const MONEDA = 'EUR'
const DECIMALES = 2

const formatoMoneda = new Intl.NumberFormat(LOCALE, {
  style: 'currency',
  currency: MONEDA,
  minimumFractionDigits: DECIMALES,
  maximumFractionDigits: DECIMALES,
})

export const formatearMoneda = (valor: number) => formatoMoneda.format(valor)

// Sin decimales: dona, leyenda y nota del presupuesto ("1.140 €")
const formatoCorto = new Intl.NumberFormat(LOCALE, {
  style: 'currency',
  currency: MONEDA,
  maximumFractionDigits: 0,
})

export const formatearMonedaCorta = (valor: number) => formatoCorto.format(valor)

export const formatearMovimiento = (valor: number, tipo: TipoTransaccion) =>
  `${tipo === 'INGRESO' ? '+' : '−'}${formatoMoneda.format(Math.abs(valor))}`

const MESES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
]
const MESES_CORTOS = [
  'ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic',
]

export const nombreMes = (mes: number) => MESES[mes - 1]

const dos = (n: number) => String(n).padStart(2, '0')

/** "2026-06" para comparar con las fechas yyyy-MM-dd del backend */
export const claveMes = (anio: number, mes: number) => `${anio}-${dos(mes)}`

/** "18 jun" (se parte el texto a mano para evitar problemas de zona horaria) */
export function fechaCorta(fecha: string) {
  const [, mes, dia] = fecha.split('-').map(Number)
  return `${dos(dia)} ${MESES_CORTOS[mes - 1]}`
}

export function esHoy(fecha: string) {
  const h = new Date()
  return fecha === `${h.getFullYear()}-${dos(h.getMonth() + 1)}-${dos(h.getDate())}`
}