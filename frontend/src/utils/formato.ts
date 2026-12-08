import type { TipoTransaccion } from '../types'
import { leerMoneda, MONEDAS, type CodigoMoneda } from './preferencias'

// Formateadores por moneda (la moneda principal se elige en el perfil)
const cache = new Map<string, Intl.NumberFormat>()

function formateador(corto: boolean, moneda: CodigoMoneda = leerMoneda()) {
  const clave = `${moneda}-${corto}`
  let f = cache.get(clave)
  if (!f) {
    const { locale, decimales } = MONEDAS[moneda]
    f = new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: moneda,
      minimumFractionDigits: corto ? 0 : decimales,
      maximumFractionDigits: corto ? 0 : decimales,
    })
    cache.set(clave, f)
  }
  return f
}

export const formatearMoneda = (valor: number, moneda?: CodigoMoneda) =>
  formateador(false, moneda).format(valor)

// Sin decimales: dona, leyenda y nota del presupuesto ("1.140 €")
export const formatearMonedaCorta = (valor: number) => formateador(true).format(valor)

export const formatearMovimiento = (valor: number, tipo: TipoTransaccion) =>
  `${tipo === 'INGRESO' ? '+' : '−'}${formatearMoneda(Math.abs(valor))}`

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
/** Símbolo de la moneda principal ("€", "$") para el campo de importe */
export function simboloMoneda(moneda: CodigoMoneda = leerMoneda()) {
  return (
    formateador(false, moneda)
      .formatToParts(0)
      .find((p) => p.type === 'currency')?.value ?? moneda
  )
}

/** "HOY · 18 JUN" / "01 JUNIO": cabeceras de la lista agrupada por día (móvil) */
export function cabeceraDia(fecha: string) {
  const [, mes, dia] = fecha.split('-').map(Number)
  return esHoy(fecha)
    ? `HOY · ${dos(dia)} ${MESES_CORTOS[mes - 1].toUpperCase()}`
    : `${dos(dia)} ${MESES[mes - 1].toUpperCase()}`
}

/** Fecha de hoy en formato yyyy-MM-dd (zona horaria local) */
export function hoyIso() {
  const h = new Date()
  return `${h.getFullYear()}-${dos(h.getMonth() + 1)}-${dos(h.getDate())}`
}
