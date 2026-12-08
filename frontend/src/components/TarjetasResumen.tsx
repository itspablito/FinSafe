import { Link } from 'react-router-dom'
import type { PresupuestoRespuesta } from '../types'
import { formatearMoneda } from '../utils/formato'
import {
  notaPresupuesto,
  porcentajeUsado,
  rutaConfigurarPresupuesto,
  type Periodo,
  type ResumenMes,
} from '../utils/resumen'

interface Props {
  datos: ResumenMes
  presupuesto: PresupuestoRespuesta | null
  etiquetaPeriodo: string
  periodo: Periodo
  /** En "Mis movimientos" (móvil) el balance se sustituye por la tarjeta del presupuesto */
  balanceSoloEscritorio?: boolean
}

export default function TarjetasResumen({
  datos,
  presupuesto,
  etiquetaPeriodo,
  periodo,
  balanceSoloEscritorio,
}: Props) {
  return (
    <section className="resumen">
      <article
        className={`tarjeta tarjeta--azul tarjeta-balance${balanceSoloEscritorio ? ' solo-escritorio' : ''}`}
      >
        <p className="tarjeta-titulo">Balance general</p>
        <p className="tarjeta-valor">{formatearMoneda(datos.balance)}</p>
        <p className="tarjeta-nota">Tu balance actual</p>
        <div className="balance-desglose">
          <div>
            <span>↙ Ingresos del mes</span>
            <strong>{formatearMoneda(datos.ingresos)}</strong>
          </div>
          <div>
            <span>↗ Gastos del mes</span>
            <strong>{formatearMoneda(datos.gastos)}</strong>
          </div>
        </div>
      </article>

      <article className="tarjeta solo-escritorio">
        <p className="tarjeta-titulo">Ingresos del mes</p>
        <p className="tarjeta-valor">{formatearMoneda(datos.ingresos)}</p>
        <p className="tarjeta-nota">{etiquetaPeriodo}</p>
      </article>

      <article className="tarjeta solo-escritorio">
        <p className="tarjeta-titulo">Gastos del mes</p>
        <p className="tarjeta-valor">{formatearMoneda(datos.gastos)}</p>
        <p className="tarjeta-nota">{etiquetaPeriodo}</p>
      </article>

      <article className="tarjeta tarjeta--azul solo-escritorio">
        <p className="tarjeta-titulo">Presupuesto disponible</p>
        {presupuesto ? (
          <>
            <p className="tarjeta-valor">{formatearMoneda(presupuesto.saldoDisponible)}</p>
            <div className="barra">
              <div className="barra-relleno" style={{ width: `${porcentajeUsado(presupuesto)}%` }} />
            </div>
            <p className="tarjeta-nota">{notaPresupuesto(presupuesto)}</p>
          </>
        ) : (
          <>
            <p className="tarjeta-valor">—</p>
            <p className="tarjeta-nota">
              Sin presupuesto en {etiquetaPeriodo}. <Link to={rutaConfigurarPresupuesto(periodo)}>Configurar</Link>
            </p>
          </>
        )}
      </article>
    </section>
  )
}
