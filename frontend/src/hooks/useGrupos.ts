import { useCallback, useEffect, useState } from 'react'
import { grupoService } from '../api/grupoService'
import type { BalanceGrupo, GastoCompartido, Grupo } from '../types'

export interface DatosGrupo {
  grupo: Grupo
  gastos: GastoCompartido[]
  balance: BalanceGrupo
}

const cargarDatos = async (grupoId: number, usuarioId: number): Promise<DatosGrupo> => {
  const [grupo, gastos, balance] = await Promise.all([
    grupoService.obtener(grupoId, usuarioId),
    grupoService.listarGastos(grupoId, usuarioId),
    grupoService.balance(grupoId, usuarioId),
  ])
  // Más recientes primero
  gastos.sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id - a.id)
  return { grupo, gastos, balance }
}

interface Estado<T> {
  clave: string
  datos: T | null
  error: string | null
}

const mensaje = (e: unknown, porDefecto: string) => (e instanceof Error ? e.message : porDefecto)

/** Grupo + historial de gastos + balance. `recargar` tras registrar un gasto o un pago. */
export function useGrupo(grupoId: number, usuarioId: number) {
  const clave = `${grupoId}-${usuarioId}`
  const [estado, setEstado] = useState<Estado<DatosGrupo> | null>(null)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let cancelado = false
    cargarDatos(grupoId, usuarioId)
      .then((datos) => !cancelado && setEstado({ clave, datos, error: null }))
      .catch((e: unknown) => {
        if (!cancelado) setEstado({ clave, datos: null, error: mensaje(e, 'No se pudo cargar el grupo.') })
      })
    return () => {
      cancelado = true
    }
  }, [clave, grupoId, usuarioId, version])

  const recargar = useCallback(() => setVersion((v) => v + 1), [])
  const vigente = estado?.clave === clave ? estado : null

  return {
    cargando: !vigente,
    datos: vigente?.datos ?? null,
    error: vigente?.error ?? null,
    recargar,
  }
}

/** Todos los grupos del usuario con sus gastos y balances (para "Mis grupos") */
export function useMisGrupos(usuarioId: number) {
  const [estado, setEstado] = useState<Estado<DatosGrupo[]> | null>(null)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let cancelado = false
    grupoService
      .listar(usuarioId)
      .then((grupos) => Promise.all(grupos.map((g) => cargarDatos(g.id, usuarioId))))
      .then((datos) => {
        if (!cancelado) setEstado({ clave: '', datos: datos.sort((a, b) => a.grupo.id - b.grupo.id), error: null })
      })
      .catch((e: unknown) => {
        if (!cancelado) setEstado({ clave: '', datos: null, error: mensaje(e, 'No se pudieron cargar tus grupos.') })
      })
    return () => {
      cancelado = true
    }
  }, [usuarioId, version])

  return {
    cargando: estado === null,
    grupos: estado?.datos ?? [],
    error: estado?.error ?? null,
    recargar: useCallback(() => setVersion((v) => v + 1), []),
  }
}
