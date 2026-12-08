import { http } from './http'
import type { BalanceGrupo, CrearGastoCompartido, GastoCompartido, Grupo } from '../types'

export const grupoService = {
  listar: (usuarioId: number) => http<Grupo[]>(`/grupos/usuario/${usuarioId}`),
  obtener: (grupoId: number, usuarioId: number) =>
    http<Grupo>(`/grupos/${grupoId}/usuario/${usuarioId}`),
  crear: (usuarioId: number, nombre: string) =>
    http<Grupo>(`/grupos/usuario/${usuarioId}`, { method: 'POST', body: JSON.stringify({ nombre }) }),
  unirse: (usuarioId: number, codigoInvitacion: string) =>
    http<Grupo>(`/grupos/unirse/usuario/${usuarioId}`, {
      method: 'POST',
      body: JSON.stringify({ codigoInvitacion }),
    }),

  // Gastos comunes del grupo
  listarGastos: (grupoId: number, usuarioId: number) =>
    http<GastoCompartido[]>(`/grupos/${grupoId}/gastos/usuario/${usuarioId}`),
  registrarGasto: (grupoId: number, usuarioId: number, d: CrearGastoCompartido) =>
    http<GastoCompartido>(`/grupos/${grupoId}/gastos/usuario/${usuarioId}`, {
      method: 'POST',
      body: JSON.stringify(d),
    }),
  balance: (grupoId: number, usuarioId: number) =>
    http<BalanceGrupo>(`/grupos/${grupoId}/gastos/balances/usuario/${usuarioId}`),
}
