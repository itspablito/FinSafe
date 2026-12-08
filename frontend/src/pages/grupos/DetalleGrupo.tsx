import { useMemo, useState } from 'react'
import { Link, NavLink, useNavigate, useParams } from 'react-router-dom'
import Icono from '../../components/Icono'
import { useAuth } from '../../context/AuthContext'
import { useGrupo } from '../../hooks/useGrupos'
import { claveMes, fechaCorta, formatearMoneda, nombreMes } from '../../utils/formato'
import {
  conSigno,
  esPago,
  gastosDelMes,
  iconoGasto,
  listaIntegrantes,
  nombreCorto,
  textoIntegrantes,
} from '../../utils/grupos'
import DialogoGasto from './DialogoGasto'
import DialogoPago from './DialogoPago'
import PanelLiquidacion from './PanelLiquidacion'
import './Grupos.css'

interface Props {
  seccion: 'gastos' | 'liquidacion'
}

export default function DetalleGrupo({ seccion }: Props) {
  const { usuario } = useAuth()
  const yo = usuario!.id
  const navigate = useNavigate()
  const grupoId = Number(useParams().grupoId)
  const { cargando, datos, error, recargar } = useGrupo(grupoId, yo)
  const [dialogo, setDialogo] = useState<'gasto' | 'pago' | null>(null)

  const [hoy] = useState(() => new Date())
  const mes = hoy.getMonth() + 1
  const clave = claveMes(hoy.getFullYear(), mes)

  const resumen = useMemo(() => {
    if (!datos) return null
    const delMes = gastosDelMes(datos.gastos, clave)
    const total = delMes.reduce((s, g) => s + g.montoTotal, 0)
    const n = datos.grupo.integrantes.length
    const iguales = delMes.every((g) => g.tipoDistribucion === 'PARTES_IGUALES')
    return { total, porPersona: n ? total / n : 0, iguales, n }
  }, [datos, clave])

  if (!datos || !resumen) {
    return (
      <div className="grupos grupos--cargando">
        <Link to="/presupuestos" className="grupos-volver" aria-label="Volver a mis grupos">
          <Icono nombre="left" tamano={22} />
        </Link>
        {error ? (
          <p className="alerta-error" role="alert">
            {error}
          </p>
        ) : (
          <p className="grupos-cargando-texto">{cargando ? 'Cargando grupo…' : ''}</p>
        )}
      </div>
    )
  }

  const { grupo, gastos, balance } = datos
  const enLiquidacion = seccion === 'liquidacion'
  const nombrePagador = (id: number, nombre: string) => nombreCorto({ id, nombre }, yo).replace(' (tú)', '')

  return (
    <div className={`grupos detalle${enLiquidacion ? ' detalle--liquidacion' : ''}`}>
      <Link
        to={enLiquidacion ? `/presupuestos/${grupo.id}` : '/presupuestos'}
        className="grupos-volver"
        aria-label="Volver"
      >
        <Icono nombre="left" tamano={22} />
      </Link>

      <header className="grupos-cabecera">
        <div>
          <h1>{enLiquidacion ? 'Cuentas claras' : grupo.nombre}</h1>
          <p>
            {enLiquidacion
              ? `${grupo.nombre} · ${nombreMes(mes)} ${hoy.getFullYear()}`
              : `${listaIntegrantes(grupo, yo)} · ${textoIntegrantes(resumen.n)}`}
          </p>
        </div>
        <div className="grupos-acciones detalle-acciones">
          <button
            type="button"
            className="boton-secundario"
            onClick={() => navigate(`/presupuestos/${grupo.id}/invitar`)}
          >
            <Icono nombre="plus" tamano={19} />
            Invitar al grupo
          </button>
          {!enLiquidacion && (
            <button type="button" className="boton-primario" onClick={() => setDialogo('gasto')}>
              <Icono nombre="plus" tamano={19} />
              Añadir gasto común
            </button>
          )}
        </div>
        {!enLiquidacion && (
          <button
            type="button"
            className="grupos-mas solo-movil"
            onClick={() => setDialogo('gasto')}
            aria-label="Añadir gasto común"
          >
            <Icono nombre="plus" tamano={22} />
          </button>
        )}
      </header>

      <div className="detalle-cuerpo">
        <article className="detalle-tarjeta">
          <div className="detalle-total">
            <div>
              <p className="detalle-total-etiqueta">Gastos comunes · {nombreMes(mes)}</p>
              <strong>{formatearMoneda(resumen.total)}</strong>
            </div>
            <div className="detalle-reparto">
              <p>{resumen.iguales ? 'A partes iguales' : 'Reparto personalizado'}</p>
              <p className="detalle-reparto-cuota">{formatearMoneda(resumen.porPersona)} por persona</p>
            </div>
          </div>

          <nav className="detalle-secciones" aria-label="Secciones del grupo">
            <NavLink to={`/presupuestos/${grupo.id}`} end>
              Gastos
            </NavLink>
            <NavLink to={`/presupuestos/${grupo.id}/liquidacion`}>Liquidación</NavLink>
          </nav>

          {enLiquidacion ? (
            <>
              <div className="detalle-subcabecera">
                <h2>Saldos por integrante</h2>
                <span>{textoIntegrantes(resumen.n)}</span>
              </div>
              <table className="detalle-tabla">
                <thead>
                  <tr>
                    <th>INTEGRANTE</th>
                    <th>PAGÓ</th>
                    <th>CONSUMIÓ</th>
                    <th className="col-derecha">SALDO NETO</th>
                  </tr>
                </thead>
                <tbody>
                  {balance.saldosIndividuales.map((s) => (
                    <tr key={s.usuarioId}>
                      <td className="celda-principal">{nombreCorto({ id: s.usuarioId, nombre: s.nombre }, yo)}</td>
                      <td>{formatearMoneda(s.totalPagado)}</td>
                      <td>{formatearMoneda(s.totalConsumido)}</td>
                      <td className={`col-derecha celda-importe${s.usuarioId === yo ? ' es-mio' : ''}`}>
                        {conSigno(s.balanceNeto)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          ) : (
            <>
              <div className="detalle-subcabecera">
                <h2>Gastos compartidos</h2>
                <span>
                  {gastos.length} gasto{gastos.length === 1 ? '' : 's'}
                </span>
              </div>
              {gastos.length === 0 ? (
                <p className="detalle-vacio">
                  Todavía no hay gastos en este grupo.{' '}
                  <button type="button" className="enlace-boton" onClick={() => setDialogo('gasto')}>
                    Añade el primero
                  </button>
                </p>
              ) : (
                <table className="detalle-tabla detalle-gastos">
                  <thead>
                    <tr>
                      <th>CONCEPTO</th>
                      <th>PAGÓ</th>
                      <th>FECHA</th>
                      <th className="col-derecha">IMPORTE</th>
                    </tr>
                  </thead>
                  <tbody>
                    {gastos.map((g) => (
                      <tr key={g.id} className={esPago(g) ? 'fila-pago' : undefined}>
                        <td className="celda-principal">
                          <div className="celda-gasto">
                            <span className="icono-caja">
                              <Icono nombre={iconoGasto(g.descripcion)} />
                            </span>
                            <div>
                              {g.descripcion}
                              <span className="celda-gasto-meta">
                                {nombrePagador(g.pagador.id, g.pagador.nombre)} · {fechaCorta(g.fecha)}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td>{nombrePagador(g.pagador.id, g.pagador.nombre)}</td>
                        <td>{fechaCorta(g.fecha)}</td>
                        <td className="col-derecha celda-importe">{formatearMoneda(g.montoTotal)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </>
          )}

          <p className="detalle-integrantes">
            <Icono nombre="users" />
            {listaIntegrantes(grupo, yo)} · {textoIntegrantes(resumen.n)}
          </p>
        </article>

        <PanelLiquidacion
          datos={datos}
          yoId={yo}
          totalMes={resumen.total}
          onRegistrarPago={() => setDialogo('pago')}
        />
      </div>

      {/* Móvil: invitar (y la liquidación desde la pestaña de gastos) */}
      <div className="detalle-movil-acciones">
        <Link to={`/presupuestos/${grupo.id}/invitar`} className="boton-secundario">
          <Icono nombre="plus" tamano={19} />
          Invitar al grupo
        </Link>
        {!enLiquidacion && (
          <Link to={`/presupuestos/${grupo.id}/liquidacion`} className="boton-primario">
            Ver liquidación
          </Link>
        )}
      </div>

      {dialogo === 'gasto' && (
        <DialogoGasto
          grupo={grupo}
          onCerrar={() => setDialogo(null)}
          onGuardado={() => {
            setDialogo(null)
            recargar()
          }}
        />
      )}
      {dialogo === 'pago' && (
        <DialogoPago
          grupo={grupo}
          deudas={balance.liquidacionSugerida}
          onCerrar={() => setDialogo(null)}
          onGuardado={() => {
            setDialogo(null)
            recargar()
          }}
        />
      )}
    </div>
  )
}
