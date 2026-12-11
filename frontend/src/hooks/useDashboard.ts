import { useCallback, useEffect, useState } from 'react'
import { ApiError } from '../api/http'
import { presupuestoService } from '../api/presupuestoService'
import { transaccionService } from '../api/transaccionService'
import type { PresupuestoRespuesta, TipoTransaccion, Transaccion } from '../types'

interface Estado {
  clave: string
  transacciones: Transaccion[]
  presupuesto: PresupuestoRespuesta | null
  error: string | null
}

export function useDashboard(usuarioId: number, mes: number, anio: number) {
  const clave = `${usuarioId}-${anio}-${mes}`
  const [estado, setEstado] = useState<Estado | null>(null)
  const [recarga, setRecarga] = useState(0)

  const recargar = useCallback(() => {
    setRecarga((n) => n + 1)
  }, [])

  useEffect(() => {
    let cancelado = false

    Promise.all([
      transaccionService.listar(usuarioId),
      // 404 = todavía no hay presupuesto para ese mes: no es un error de pantalla
      presupuestoService.consultar(usuarioId, mes, anio).catch((e: unknown) => {
        if (e instanceof ApiError && e.status === 404) return null
        throw e
      }),
    ])
      .then(([transacciones, presupuesto]) => {
        if (cancelado) return
        setEstado({
          clave,
          presupuesto,
          error: null,
          // el backend no valida el texto de "tipo": se normaliza por seguridad
          transacciones: transacciones.map((t) => ({
            ...t,
            tipo: t.tipo.toUpperCase() as TipoTransaccion,
          })),
        })
      })
      .catch((e: unknown) => {
        if (cancelado) return
        setEstado({
          clave,
          transacciones: [],
          presupuesto: null,
          error: e instanceof Error ? e.message : 'No se pudo cargar el panel',
        })
      })

    return () => {
      cancelado = true
    }
  }, [clave, usuarioId, mes, anio, recarga])

  return {
    cargando: estado?.clave !== clave,
    error: estado?.error ?? null,
    transacciones: estado?.transacciones ?? [],
    presupuesto: estado?.presupuesto ?? null,
    recargar,
  }
}