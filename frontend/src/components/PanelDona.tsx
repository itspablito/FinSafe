import { formatearMonedaCorta, nombreMes } from '../utils/formato'
import type { ResumenMes } from '../utils/resumen'
import DonaCategorias from './DonaCategorias'

interface Props {
  datos: ResumenMes
  mes: number
  className?: string
}

export default function PanelDona({ datos, mes, className = '' }: Props) {
  return (
    <article className={`tarjeta panel panel-dona ${className}`}>
      <h2>¿En qué estás gastando?</h2>
      <p className="subtitulo-chico">Distribución por categoría · {nombreMes(mes)}</p>
      {datos.segmentos.length === 0 ? (
        <p className="vacio">Aún no hay gastos registrados en este mes.</p>
      ) : (
        <div className="dona-contenido">
          <DonaCategorias
            segmentos={datos.segmentos}
            centroTitulo={formatearMonedaCorta(datos.gastos)}
            centroSubtitulo="este mes"
          />
          <ul className="leyenda">
            {datos.segmentos.map((s) => (
              <li key={s.etiqueta}>
                <span className="punto" style={{ background: s.color }} />
                <span className="leyenda-nombre">{s.etiqueta}</span>
                <strong>{formatearMonedaCorta(s.valor)}</strong>
              </li>
            ))}
          </ul>
        </div>
      )}
    </article>
  )
}
