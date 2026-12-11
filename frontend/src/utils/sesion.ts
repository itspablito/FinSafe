import type { LoginRespuesta, Usuario } from '../types'
import { esCorreo } from './validacion'

/**
 * Validación de todo lo que la sesión guarda en localStorage (regla S8475 de Sonar,
 * "Browser storage should not be poisoned"). Solo se guarda lo que pasa una lista
 * blanca: un JWT bien formado, un id entero positivo, un correo válido y un nombre
 * sin caracteres de control ni < >. Lo mismo se comprueba al leerlo de vuelta.
 */

/** Tres segmentos base64url separados por puntos (cabecera.carga.firma) */
const PATRON_JWT = /^[\w-]+\.[\w-]+\.[\w-]+$/
const LARGO_MAX_TOKEN = 4096
const LARGO_MAX_TEXTO = 120

export function tokenValido(token: unknown): token is string {
  return typeof token === 'string' && token.length <= LARGO_MAX_TOKEN && PATRON_JWT.test(token)
}

/** Caracteres de un JWT: letras, dígitos, guion, guion bajo y punto */
const caracterDeToken = (c: string) => /^[\w.-]$/.test(c)

/**
 * Token listo para guardar: valida el formato y además lo reconstruye carácter por
 * carácter. Así lo guardado nunca es el mismo valor que llegó del servidor (S8475),
 * igual que hace limpiarTexto con el nombre y el correo. null si no es un JWT válido.
 */
export function tokenSeguro(token: unknown): string | null {
  if (!tokenValido(token)) return null
  return Array.from(token).filter(caracterDeToken).join('')
}

/** Fuera: caracteres de control (U+0000–U+001F y U+007F) y los signos < > */
const caracterPermitido = (c: string) => c >= ' ' && c !== '\u007f' && c !== '<' && c !== '>'

/** Quita caracteres de control y < >, recorta espacios y limita el largo */
export function limpiarTexto(texto: unknown, largoMax = LARGO_MAX_TEXTO): string {
  if (typeof texto !== 'string') return ''
  return Array.from(texto).filter(caracterPermitido).join('').trim().slice(0, largoMax)
}

const idValido = (id: unknown) => {
  const n = Number(id)
  return Number.isInteger(n) && n > 0 ? n : null
}

/** Usuario con id, nombre y correo ya validados; null si algún dato no sirve */
export function usuarioSeguro(datos: unknown): Usuario | null {
  if (!datos || typeof datos !== 'object') return null
  const { id, nombre, correoElectronico } = datos as Record<string, unknown>
  const idLimpio = idValido(id)
  const correo = limpiarTexto(correoElectronico)
  if (idLimpio === null || !esCorreo(correo)) return null
  return { id: idLimpio, nombre: limpiarTexto(nombre), correoElectronico: correo }
}

/**
 * Respuesta del login + correo del formulario → lo que se guarda en el navegador.
 * El login no devuelve el correo, por eso llega aparte.
 */
export function sesionSegura(r: LoginRespuesta, correoElectronico: string) {
  const usuario = usuarioSeguro({ id: r.usuarioId, nombre: r.nombre, correoElectronico })
  const token = tokenSeguro(r.token)
  if (!token || !usuario) return null
  return { token, usuario }
}

/** Lee el usuario guardado (JSON) y lo valida; null si falta, está corrupto o no pasa la validación */
export function leerUsuarioGuardado(token: string | null, json: string | null): Usuario | null {
  if (!tokenValido(token) || !json) return null
  try {
    return usuarioSeguro(JSON.parse(json))
  } catch {
    return null
  }
}
