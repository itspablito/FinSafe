import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import './EstadoVacio.css'

interface Props {
  readonly titulo: string
  readonly descripcion: string
  readonly icono?: ReactNode
  readonly textoAccion?: string
  readonly onAccion?: () => void
  readonly rutaAccion?: string
}

export default function EstadoVacio({
  titulo,
  descripcion,
  icono,
  textoAccion,
  onAccion,
  rutaAccion,
}: Props) {
  return (
    <div className="estado-vacio">
      {icono && <div className="estado-vacio-icono">{icono}</div>}
      <h3 className="estado-vacio-titulo">{titulo}</h3>
      <p className="estado-vacio-descripcion">{descripcion}</p>

      {textoAccion && onAccion && (
        <button type="button" className="estado-vacio-accion" onClick={onAccion}>
          {textoAccion}
        </button>
      )}

      {textoAccion && !onAccion && rutaAccion && (
        <Link to={rutaAccion} className="estado-vacio-accion">
          {textoAccion}
        </Link>
      )}
    </div>
  )
}