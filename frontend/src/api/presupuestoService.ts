import { http } from './http'
import type { PresupuestoDTO, PresupuestoRespuesta } from '../types'

export const presupuestoService = {
  configurar: (usuarioId: number, d: PresupuestoDTO) =>
    http<PresupuestoRespuesta>(`/presupuestos/usuario/${usuarioId}`, {
      method: 'POST',
      body: JSON.stringify(d),
    }),
  consultar: (usuarioId: number, mes: number, anio: number) =>
    http<PresupuestoRespuesta>(`/presupuestos/usuario/${usuarioId}?mes=${mes}&anio=${anio}`),
}