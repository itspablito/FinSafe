import { formatearMoneda } from './formato'
import type { NombreIcono } from '../components/Icono'
import type { GastoCompartido, Grupo, Usuario } from '../types'

const sinTildes = (t: string) =>
  t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

/** El backend no guarda el tipo de grupo: se deduce del nombre (como en Figma: casa / viaje) */
export function iconoGrupo(nombre: string): NombreIcono {
  const n = sinTildes(nombre)
  if (/viaje|vacacion|paseo|escapada|trip|tour/.test(n)) return 'plane'
  if (/casa|piso|hogar|apartamento|apto|depa|arriendo|alquiler/.test(n)) return 'home'
  return 'users'
}

/** Los gastos compartidos no tienen categoría: se elige el icono por la descripción */
export function iconoGasto(descripcion: string): NombreIcono {
  const d = sinTildes(descripcion)
  if (d.startsWith('pago:')) return 'arrow'
  if (/super|mercado|compra/.test(d)) return 'cart'
  if (/cena|comida|almuerzo|desayuno|restaurante|pizza|bar\b/.test(d)) return 'food'
  if (/luz|agua|gas\b|internet|factura|recibo|telefono|servicio/.test(d)) return 'bill'
  if (/limpieza|casa|hogar|alquiler|arriendo/.test(d)) return 'home'
  if (/taxi|uber|bus|gasolina|vuelo|tren|transporte/.test(d)) return 'car'
  if (/cafe|cine|ocio|fiesta/.test(d)) return 'coffee'
  return 'wallet'
}

export const primerNombre = (nombre: string) => nombre.trim().split(/\s+/)[0]

/** "Ana (tú)" para el usuario en sesión, primer nombre para el resto */
export const nombreCorto = (u: Pick<Usuario, 'id' | 'nombre'>, yoId: number) =>
  u.id === yoId ? `${primerNombre(u.nombre)} (tú)` : primerNombre(u.nombre)

/** "Ana (tú), Luis y Marta" */
export function listaIntegrantes(grupo: Grupo, yoId: number) {
  const ordenados = [...grupo.integrantes].sort((a, b) =>
    a.id === yoId ? -1 : b.id === yoId ? 1 : a.nombre.localeCompare(b.nombre),
  )
  const nombres = ordenados.map((u) => nombreCorto(u, yoId))
  return nombres.length > 1 ? `${nombres.slice(0, -1).join(', ')} y ${nombres.at(-1)}` : nombres[0] ?? ''
}

export const textoIntegrantes = (n: number) => `${n} integrante${n === 1 ? '' : 's'}`

export const gastosDelMes = (gastos: GastoCompartido[], clave: string) =>
  gastos.filter((g) => g.fecha.startsWith(clave) && !esPago(g))

/** Pago entre integrantes (DialogoPago). Los anteriores al campo esPago se reconocen por la descripción */
export const esPago = (g: GastoCompartido) => g.esPago === true || g.descripcion.startsWith('Pago: ')

/** "FS-7K2P": el código se muestra partido para leerlo mejor; se copia sin guion */
export const codigoLegible = (codigo: string) =>
  codigo.length > 4 ? `${codigo.slice(0, 4)}-${codigo.slice(4)}` : codigo

/** "+90,00 €" / "−30,00 €" (signo menos tipográfico, como en Figma) */
export const conSigno = (valor: number) =>
  `${valor > 0.004 ? '+' : valor < -0.004 ? '−' : ''}${formatearMoneda(Math.abs(valor))}`
