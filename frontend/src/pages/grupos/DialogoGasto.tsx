import { useId, useState, type FormEvent } from 'react'
import { grupoService } from '../../api/grupoService'
import CampoFormulario from '../../components/CampoFormulario'
import Dialogo from '../../components/Dialogo'
import Icono from '../../components/Icono'
import { useAuth } from '../../context/AuthContext'
import type { Grupo, TipoDistribucion } from '../../types'
import { formatearMoneda, hoyIso } from '../../utils/formato'
import { nombreCorto } from '../../utils/grupos'
import { leerMonto } from '../../utils/validacion'

interface Props {
  grupo: Grupo
  onCerrar: () => void
  onGuardado: () => void
}

interface Errores {
  descripcion?: string
  importe?: string
  fecha?: string
  reparto?: string
}

const redondear = (v: number) => Math.round(v * 100) / 100

/** "Añadir gasto común": a partes iguales o con montos exactos por integrante */
export default function DialogoGasto({ grupo, onCerrar, onGuardado }: Props) {
  const { usuario } = useAuth()
  const yo = usuario!.id
  const idPagador = useId()
  const idFecha = useId()

  const [descripcion, setDescripcion] = useState('')
  const [importe, setImporte] = useState('')
  const [fecha, setFecha] = useState(hoyIso)
  const [pagadorId, setPagadorId] = useState(yo)
  const [tipo, setTipo] = useState<TipoDistribucion>('PARTES_IGUALES')
  const [montos, setMontos] = useState<Record<number, string>>({})
  const [errores, setErrores] = useState<Errores>({})
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  const integrantes = [...grupo.integrantes].sort((a, b) => (a.id === yo ? -1 : b.id === yo ? 1 : 0))
  const total = leerMonto(importe)
  const asignado = redondear(
    integrantes.reduce((s, u) => s + (leerMonto(montos[u.id] ?? '') ?? 0), 0),
  )

  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    const detalles = integrantes
      .map((u) => ({ usuarioId: u.id, monto: leerMonto(montos[u.id] ?? '') ?? 0 }))
      .filter((d) => d.monto > 0)
    const nuevos: Errores = {
      descripcion: descripcion.trim() ? undefined : 'Describe el gasto.',
      importe: total === null || total <= 0 ? 'Escribe un importe mayor que cero.' : undefined,
      fecha: fecha ? undefined : 'Elige la fecha.',
      reparto:
        tipo === 'MONTOS_EXACTOS' && total && redondear(total) !== asignado
          ? `Los montos deben sumar ${formatearMoneda(total)} (llevas ${formatearMoneda(asignado)}).`
          : undefined,
    }
    setErrores(nuevos)
    setErrorGeneral(null)
    if (Object.values(nuevos).some(Boolean)) return

    setEnviando(true)
    try {
      await grupoService.registrarGasto(grupo.id, yo, {
        descripcion: descripcion.trim(),
        montoTotal: redondear(total!),
        fecha,
        pagadorId,
        tipoDistribucion: tipo,
        ...(tipo === 'MONTOS_EXACTOS' ? { detalles } : {}),
      })
      onGuardado()
    } catch (err) {
      setErrorGeneral(err instanceof Error ? err.message : 'No se pudo guardar el gasto.')
      setEnviando(false)
    }
  }

  return (
    <Dialogo titulo="Añadir gasto común" descripcion={grupo.nombre} onCerrar={onCerrar}>
      <form className="dialogo-form" onSubmit={enviar} noValidate>
        {errorGeneral && (
          <p className="alerta-error" role="alert">
            {errorGeneral}
          </p>
        )}

        <CampoFormulario
          etiqueta="Concepto"
          placeholder="Supermercado"
          maxLength={120}
          autoFocus
          value={descripcion}
          onChange={(e) => setDescripcion(e.target.value)}
          error={errores.descripcion}
        />

        <div className="dialogo-fila">
          <CampoFormulario
            etiqueta="Importe"
            inputMode="decimal"
            placeholder={formatearMoneda(120)}
            value={importe}
            onChange={(e) => setImporte(e.target.value)}
            onBlur={() => total && total > 0 && setImporte(formatearMoneda(total))}
            error={errores.importe}
          />
          <div className={errores.fecha ? 'campo campo--error' : 'campo'}>
            <label htmlFor={idFecha}>Fecha</label>
            <div className="campo-caja campo-control">
              <input id={idFecha} type="date" value={fecha} max={hoyIso()} onChange={(e) => setFecha(e.target.value)} />
              <span className="campo-control-icono">
                <Icono nombre="calendar" />
              </span>
            </div>
            {errores.fecha && <p className="campo-nota">{errores.fecha}</p>}
          </div>
        </div>

        <div className="campo">
          <label htmlFor={idPagador}>Pagó</label>
          <div className="campo-caja campo-control">
            <select id={idPagador} value={pagadorId} onChange={(e) => setPagadorId(Number(e.target.value))}>
              {integrantes.map((u) => (
                <option key={u.id} value={u.id}>
                  {nombreCorto(u, yo)}
                </option>
              ))}
            </select>
            <span className="campo-control-icono">
              <Icono nombre="down" tamano={20} />
            </span>
          </div>
        </div>

        <div className="campo">
          <span className="campo-etiqueta">Reparto</span>
          <div className="segmentado" role="group" aria-label="Tipo de reparto">
            {(
              [
                ['PARTES_IGUALES', 'A partes iguales'],
                ['MONTOS_EXACTOS', 'Montos exactos'],
              ] as const
            ).map(([valor, etiqueta]) => (
              <button
                key={valor}
                type="button"
                className={tipo === valor ? 'activo' : undefined}
                aria-pressed={tipo === valor}
                onClick={() => setTipo(valor)}
              >
                {etiqueta}
              </button>
            ))}
          </div>
          {tipo === 'PARTES_IGUALES' ? (
            <p className="campo-nota">
              {total && total > 0
                ? `${formatearMoneda(total / integrantes.length)} por persona · ${integrantes.length} integrantes`
                : `Se divide entre los ${integrantes.length} integrantes.`}
            </p>
          ) : (
            <ul className="reparto-lista">
              {integrantes.map((u) => (
                <li key={u.id}>
                  <label htmlFor={`monto-${u.id}`}>{nombreCorto(u, yo)}</label>
                  <input
                    id={`monto-${u.id}`}
                    inputMode="decimal"
                    placeholder="0"
                    value={montos[u.id] ?? ''}
                    onChange={(e) => setMontos((m) => ({ ...m, [u.id]: e.target.value }))}
                  />
                </li>
              ))}
              <li className={`reparto-total${errores.reparto ? ' reparto-total--error' : ''}`}>
                {errores.reparto ?? `Asignado: ${formatearMoneda(asignado)}${total ? ` de ${formatearMoneda(total)}` : ''}`}
              </li>
            </ul>
          )}
        </div>

        <div className="dialogo-acciones">
          <button type="button" className="boton-secundario" onClick={onCerrar}>
            Cancelar
          </button>
          <button type="submit" className="boton-primario" disabled={enviando}>
            {enviando ? 'Guardando…' : 'Guardar gasto'}
          </button>
        </div>
      </form>
    </Dialogo>
  )
}
