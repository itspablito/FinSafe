import { http } from './http'
import type { Transaccion, TransaccionDTO } from '../types'

export const transaccionService = {
  registrar: (usuarioId: number, d: TransaccionDTO) =>
    http<Transaccion>(`/transacciones/usuario/${usuarioId}`, {
      method: 'POST',
      body: JSON.stringify(d),
    }),
  listar: (usuarioId: number) => http<Transaccion[]>(`/transacciones/usuario/${usuarioId}`),
}