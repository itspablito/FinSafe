import { beforeAll, describe, expect, it } from 'vitest'
import { ApiError, http } from '../../src/api/http'
import { crearUsuarioConSesion, guardarSesion, hoy, type UsuarioDePrueba } from './ayudas'

// Formas de las respuestas del backend para el módulo compartido (Grupo, BalanceGrupoDTO)
interface Grupo {
  id: number
  nombre: string
  codigoInvitacion: string
}
interface Balance {
  grupoId: number
  gastoTotalGrupo: number
  saldosIndividuales: { usuarioId: number; balanceNeto: number }[]
  liquidacionSugerida: unknown[]
}

describe('Módulo compartido: grupos, invitación, gastos y liquidación (FIN-7 a FIN-10)', () => {
  let ana: UsuarioDePrueba
  let beto: UsuarioDePrueba
  let ajeno: UsuarioDePrueba
  let grupo: Grupo

  beforeAll(async () => {
    ajeno = await crearUsuarioConSesion('Carla Ajena')
    beto = await crearUsuarioConSesion('Beto Grupo')
    ana = await crearUsuarioConSesion('Ana Grupo')
  })

  it('crea un grupo y devuelve un código de invitación', async () => {
    guardarSesion(ana)
    grupo = await http<Grupo>(`/grupos/usuario/${ana.id}`, { method: 'POST', body: JSON.stringify({ nombre: 'Apartamento' }) })
    expect(grupo.id).toEqual(expect.any(Number))
    expect(grupo.nombre).toBe('Apartamento')
    expect(grupo.codigoInvitacion).toMatch(/\S{4,}/)
  })

  it('otro usuario se une con el código y ve el grupo en su lista', async () => {
    guardarSesion(beto)
    await http<Grupo>(`/grupos/unirse/usuario/${beto.id}`, {
      method: 'POST',
      body: JSON.stringify({ codigoInvitacion: grupo.codigoInvitacion }),
    })
    const grupos = await http<Grupo[]>(`/grupos/usuario/${beto.id}`)
    expect(grupos.map((g) => g.id)).toContain(grupo.id)
  })

  it('rechaza un código de invitación inexistente (400)', async () => {
    guardarSesion(ajeno)
    const error = await http(`/grupos/unirse/usuario/${ajeno.id}`, {
      method: 'POST',
      body: JSON.stringify({ codigoInvitacion: 'NO-EXISTE-123' }),
    }).catch((e) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect(error.status).toBe(400)
  })

  it('registra un gasto en partes iguales y la liquidación cuadra', async () => {
    guardarSesion(ana)
    await http(`/grupos/${grupo.id}/gastos/usuario/${ana.id}`, {
      method: 'POST',
      body: JSON.stringify({
        descripcion: 'Arriendo',
        montoTotal: 1200000,
        fecha: hoy(),
        pagadorId: ana.id,
        tipoDistribucion: 'PARTES_IGUALES',
      }),
    })
    const b = await http<Balance>(`/grupos/${grupo.id}/gastos/balances/usuario/${ana.id}`)
    expect(b.gastoTotalGrupo).toBe(1200000)
    const saldo = (id: number) => b.saldosIndividuales.find((s) => s.usuarioId === id)?.balanceNeto
    expect(saldo(ana.id)).toBe(600000)
    expect(saldo(beto.id)).toBe(-600000)
    expect(b.liquidacionSugerida.length).toBe(1)
  })

  it('un usuario que no pertenece al grupo no puede ver sus gastos (403 con mensaje)', async () => {
    guardarSesion(ajeno)
    const error = await http(`/grupos/${grupo.id}/gastos/usuario/${ajeno.id}`).catch((e) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect(error.status).toBe(403)
    expect(error.message.length).toBeGreaterThan(0)
  })
})
