import Icono from '../../components/Icono'
import type { DatosGrupo } from '../../hooks/useGrupos'
import { formatearMoneda } from '../../utils/formato'
import { conSigno, nombreCorto, textoIntegrantes } from '../../utils/grupos'

interface Props {
  datos: DatosGrupo
  yoId: number
  /** Total del mes y cuota por persona (de la tarjeta de gastos comunes) */
  totalMes: number
  onRegistrarPago?: () => void
}

/** "Resumen de liquidación": saldo propio, saldos netos y quién debe a quién */
export default function PanelLiquidacion({ datos, yoId, totalMes, onRegistrarPago }: Props) {
  const { grupo, balance } = datos
  const n = grupo.integrantes.length
  const porPersona = n ? totalMes / n : 0
  const yo = balance.saldosIndividuales.find((s) => s.usuarioId === yoId)
  const saldo = yo?.balanceNeto ?? 0
  const nombre = (id: number, completo: string) => nombreCorto({ id, nombre: completo }, yoId)

  // El usuario en sesión primero, como en el diseño
  const saldos = [...balance.saldosIndividuales].sort((a, b) =>
    a.usuarioId === yoId ? -1 : b.usuarioId === yoId ? 1 : 0,
  )

  return (
    <aside className="liquidacion">
      <h2 className="liquidacion-titulo">Resumen de liquidación</h2>

      <div className="liquidacion-saldo">
        <p className="liquidacion-saldo-etiqueta">Tu saldo neto</p>
        <div className="liquidacion-saldo-fila">
          <strong>{conSigno(saldo)}</strong>
          <span>{saldo > 0.004 ? 'Te deben' : saldo < -0.004 ? 'Debes' : 'Al día'}</span>
        </div>
        <p className="liquidacion-saldo-nota">
          <span className="solo-movil">{formatearMoneda(totalMes)} en total · </span>
          {formatearMoneda(porPersona)} por persona
          <span className="solo-web"> · {textoIntegrantes(n)}</span>
        </p>
      </div>

      <h3 className="liquidacion-subtitulo solo-movil">Saldos por integrante</h3>
      <table className="liquidacion-tabla">
        <thead>
          <tr>
            <th>INTEGRANTE</th>
            <th>PAGÓ</th>
            <th>SALDO NETO</th>
          </tr>
        </thead>
        <tbody>
          {saldos.map((s) => (
            <tr key={s.usuarioId}>
              <td>{nombre(s.usuarioId, s.nombre)}</td>
              <td>{formatearMoneda(s.totalPagado)}</td>
              <td className={s.usuarioId === yoId ? 'es-mio' : undefined}>{conSigno(s.balanceNeto)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h3 className="liquidacion-subtitulo">Quién debe a quién</h3>
      {balance.liquidacionSugerida.length === 0 ? (
        <p className="liquidacion-vacio">Todo el mundo está al día.</p>
      ) : (
        <ul className="liquidacion-deudas">
          {balance.liquidacionSugerida.map((d) => (
            <li key={`${d.deudorId}-${d.acreedorId}`}>
              <span className="liquidacion-nombre">{nombre(d.deudorId, d.nombreDeudor)}</span>
              <Icono nombre="arrow" tamano={18} />
              <span className="liquidacion-nombre">{nombre(d.acreedorId, d.nombreAcreedor)}</span>
              <strong>{formatearMoneda(d.monto)}</strong>
            </li>
          ))}
        </ul>
      )}

      {onRegistrarPago && (
        <button
          type="button"
          className="boton-primario liquidacion-boton"
          onClick={onRegistrarPago}
          disabled={balance.liquidacionSugerida.length === 0}
        >
          Registrar un pago
        </button>
      )}
    </aside>
  )
}
