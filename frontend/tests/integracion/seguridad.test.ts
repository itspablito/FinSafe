import { beforeAll, describe, expect, it } from 'vitest'
import { ApiError, http } from '../../src/api/http'
import { transaccionService } from '../../src/api/transaccionService'
import { usuarioService } from '../../src/api/usuarioService'
import { crearUsuarioConSesion, guardarSesion, hoy, type UsuarioDePrueba } from './ayudas'

// DEFECTO CONOCIDO (FIN-31): el backend valida que el token sea auténtico, pero no que el
// {usuarioId} de la URL sea el dueño del token. Cualquier usuario con sesión puede leer o
// modificar los datos de otro cambiando el número en la URL.
// Estas pruebas describen el comportamiento correcto (403) y están marcadas con it.fails
// mientras el defecto exista. Cuando el backend se corrija, Vitest las reportará como fallidas
// por "pasar inesperadamente": ese es el aviso para quitar el .fails.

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

  it.fails('no puede leer el perfil de otro usuario', async () => {
    expect(await estado(usuarioService.obtenerPerfil(victima.id))).toBe(403)
  })

  it.fails('no puede registrar movimientos en la cuenta de otro usuario', async () => {
    const intento = transaccionService.registrar(victima.id, {
      valor: 1000,
      descripcion: 'prueba de acceso',
      fecha: hoy(),
      tipo: 'GASTO',
      categoria: 'OTROS_GASTOS',
    })
    expect(await estado(intento)).toBe(403)
  })

  it.fails('no puede ver el panel financiero de otro usuario', async () => {
    expect(await estado(http(`/dashboard/usuario/${victima.id}`))).toBe(403)
  })

  it.fails('no puede cambiar el perfil de otro usuario', async () => {
    const intento = usuarioService.actualizarPerfil(victima.id, {
      nombre: 'Cambiado por otro',
      correoElectronico: victima.correoElectronico,
    })
    expect(await estado(intento)).toBe(403)
  })
})
