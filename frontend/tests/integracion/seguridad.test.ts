import { beforeAll, describe, expect, it } from 'vitest'
import { ApiError, CLAVE_TOKEN, http } from '../../src/api/http'
import { transaccionService } from '../../src/api/transaccionService'
import { usuarioService } from '../../src/api/usuarioService'
import { crearUsuarioConSesion, guardarSesion, hoy, type UsuarioDePrueba } from './ayudas'

// D1 / riesgo R4 (FIN-31): el backend validaba que el token fuera auténtico, pero no que el
// {usuarioId} de la URL fuera su dueño, así que cualquiera podía leer o modificar datos ajenos
// cambiando el número. Corregido con PropietarioInterceptor: ahora responde 403 con un mensaje.

async function estado(promesa: Promise<unknown>) {
  try {
    await promesa
    return 200
  } catch (e) {
    return e instanceof ApiError ? e.status : -1
  }
}

describe('Seguridad: un usuario no debe acceder a los datos de otro', () => {
  let atacante: UsuarioDePrueba
  let victima: UsuarioDePrueba

  beforeAll(async () => {
    victima = await crearUsuarioConSesion('Victor Victima')
    atacante = await crearUsuarioConSesion('Andres Atacante')
    guardarSesion(atacante)
  })

  it('no puede leer el perfil de otro usuario', async () => {
    expect(await estado(usuarioService.obtenerPerfil(victima.id))).toBe(403)
  })

  it('no puede registrar movimientos en la cuenta de otro usuario', async () => {
    const intento = transaccionService.registrar(victima.id, {
      valor: 1000,
      descripcion: 'prueba de acceso',
      fecha: hoy(),
      tipo: 'GASTO',
      categoria: 'OTROS_GASTOS',
    })
    expect(await estado(intento)).toBe(403)
  })

  it('no puede ver el panel financiero de otro usuario', async () => {
    expect(await estado(http(`/dashboard/usuario/${victima.id}`))).toBe(403)
  })

  it('no puede cambiar el perfil de otro usuario', async () => {
    const intento = usuarioService.actualizarPerfil(victima.id, {
      nombre: 'Cambiado por otro',
      correoElectronico: victima.correoElectronico,
    })
    expect(await estado(intento)).toBe(403)
  })

  it('el 403 trae un mensaje legible y no cierra la sesión del que lo intentó', async () => {
    const error = await http(`/presupuestos/usuario/${victima.id}?mes=1&anio=2026`).catch((e) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect(error.status).toBe(403)
    expect(error.message).toMatch(/datos de otro usuario/)
    expect(localStorage.getItem(CLAVE_TOKEN)).toBe(atacante.token)
  })

  it('el dueño sí accede a sus propios datos', async () => {
    guardarSesion(victima)
    expect(await estado(usuarioService.obtenerPerfil(victima.id))).toBe(200)
    // y el intento del atacante no dejó ningún movimiento en su cuenta
    expect(await transaccionService.listar(victima.id)).toEqual([])
    guardarSesion(atacante)
  })
})
