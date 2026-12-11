import { beforeAll, describe, expect, it } from 'vitest'
import { ApiError, CLAVE_TOKEN } from '../../src/api/http'
import { usuarioService } from '../../src/api/usuarioService'
import { sesionSegura } from '../../src/utils/sesion'
import { cerrarSesion, correoUnico, crearUsuarioConSesion, guardarSesion, type UsuarioDePrueba } from './ayudas'
import { redirecciones } from './setup'

describe('Usuarios: registro, inicio de sesión y perfil (FIN-1, FIN-2, FIN-3, FIN-28, FIN-29)', () => {
  const correo = correoUnico('registro')

  it('registra un usuario y la respuesta coincide con UsuarioApi, sin la contraseña', async () => {
    cerrarSesion()
    const u = await usuarioService.registro({ nombre: 'Laura Registro', correoElectronico: correo, password: 'Clave123' })
    expect(u.id).toEqual(expect.any(Number))
    expect(u.nombre).toBe('Laura Registro')
    expect(u.correoElectronico).toBe(correo)
    expect(u).not.toHaveProperty('passwordHash')
    expect(JSON.stringify(u)).not.toContain('Clave123')
  })

  it('rechaza un correo ya registrado con un mensaje legible (400)', async () => {
    const error = await usuarioService
      .registro({ nombre: 'Otra', correoElectronico: correo, password: 'Clave123' })
      .catch((e) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect(error.status).toBe(400)
    expect(error.message.length).toBeGreaterThan(0)
  })

  it('rechaza datos inválidos del formulario de registro (400)', async () => {
    const error = await usuarioService
      .registro({ nombre: '', correoElectronico: 'no-es-correo', password: '1' })
      .catch((e) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect(error.status).toBe(400)
  })

  it('el login devuelve lo que AuthContext necesita: token, usuarioId numérico y nombre', async () => {
    const r = await usuarioService.login({ correoElectronico: correo, password: 'Clave123' })
    expect(r.token).toMatch(/^[\w-]+\.[\w-]+\.[\w-]+$/)
    expect(Number.isInteger(r.usuarioId)).toBe(true)
    expect(r.nombre).toBe('Laura Registro')
    // FIN-34: la respuesta real del backend pasa la validación que se aplica antes de guardar la sesión
    expect(sesionSegura(r, correo)?.usuario).toEqual({ id: r.usuarioId, nombre: 'Laura Registro', correoElectronico: correo })
  })

  it('rechaza una contraseña incorrecta (401)', async () => {
    const error = await usuarioService.login({ correoElectronico: correo, password: 'Incorrecta9' }).catch((e) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect(error.status).toBe(401)
  })

  describe('con sesión iniciada', () => {
    let u: UsuarioDePrueba
    beforeAll(async () => {
      u = await crearUsuarioConSesion('Mario Perfil')
    })

    it('envía el token y obtiene su propio perfil', async () => {
      const perfil = await usuarioService.obtenerPerfil(u.id)
      expect(perfil).toMatchObject({ id: u.id, nombre: 'Mario Perfil', correoElectronico: u.correoElectronico })
    })

    it('actualiza el perfil y el cambio se ve al volver a consultarlo', async () => {
      const nuevoCorreo = correoUnico('perfil.editado')
      await usuarioService.actualizarPerfil(u.id, { nombre: 'Mario Editado', correoElectronico: nuevoCorreo })
      const perfil = await usuarioService.obtenerPerfil(u.id)
      expect(perfil).toMatchObject({ nombre: 'Mario Editado', correoElectronico: nuevoCorreo })
    })

    it('sin token, el backend rechaza el perfil (403) y no se redirige a nadie', async () => {
      cerrarSesion()
      const antes = redirecciones.length
      const error = await usuarioService.obtenerPerfil(u.id).catch((e) => e)
      expect(error).toBeInstanceOf(ApiError)
      expect(error.status).toBe(403)
      expect(redirecciones.length).toBe(antes)
      guardarSesion(u)
    })

    // DEFECTO CONOCIDO (D4): desde el PR #6, http.ts solo cierra la sesión si el 403 llega sin
    // cuerpo, pero Spring responde el token inválido con un JSON. Quitar el .fails cuando se corrija.
    it.fails('con un token alterado, el backend responde 403 y el cliente cierra la sesión y va a /login', async () => {
      localStorage.setItem(CLAVE_TOKEN, u.token.slice(0, -4) + 'abcd')
      const error = await usuarioService.obtenerPerfil(u.id).catch((e) => e)
      expect(error).toBeInstanceOf(ApiError)
      expect(error.status).toBe(403)
      expect(localStorage.getItem(CLAVE_TOKEN)).toBeNull()
      expect(redirecciones.at(-1)).toBe('/login')
      guardarSesion(u)
    })
  })
})
