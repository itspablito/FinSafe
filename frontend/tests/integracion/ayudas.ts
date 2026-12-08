import { CLAVE_TOKEN, CLAVE_USUARIO } from '../../src/api/http'
import { usuarioService } from '../../src/api/usuarioService'
import type { Usuario } from '../../src/types'

export interface UsuarioDePrueba extends Usuario {
  password: string
  token: string
}

let contador = 0

/** Correo único por ejecución, para no chocar con datos de corridas anteriores. */
export function correoUnico(prefijo: string) {
  contador += 1
  return `${prefijo}.${Date.now()}.${contador}@pruebas.finsafe.co`
}

/** Guarda la sesión igual que AuthContext.iniciarSesion: token + datos básicos. */
export function guardarSesion(u: UsuarioDePrueba) {
  localStorage.setItem(CLAVE_TOKEN, u.token)
  localStorage.setItem(
    CLAVE_USUARIO,
    JSON.stringify({ id: u.id, nombre: u.nombre, correoElectronico: u.correoElectronico }),
  )
}

export function cerrarSesion() {
  localStorage.removeItem(CLAVE_TOKEN)
  localStorage.removeItem(CLAVE_USUARIO)
}

/** Registra un usuario nuevo, inicia sesión con él y deja su sesión activa. */
export async function crearUsuarioConSesion(nombre: string): Promise<UsuarioDePrueba> {
  cerrarSesion()
  const correoElectronico = correoUnico(nombre.toLowerCase().replace(/\s+/g, '.'))
  const password = 'Clave123'
  await usuarioService.registro({ nombre, correoElectronico, password })
  const r = await usuarioService.login({ correoElectronico, password })
  const u: UsuarioDePrueba = { id: r.usuarioId, nombre: r.nombre, correoElectronico, password, token: r.token }
  guardarSesion(u)
  return u
}

/** Fecha de hoy en formato yyyy-MM-dd, como la envía el formulario. */
export function hoy() {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}
