import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import AccionesPeriodo from '../components/AccionesPeriodo'
import DialogoMovimientoRapido from '../components/DialogoMovimientoRapido'
import EstadoVacio from '../components/EstadoVacio'
import Icono from '../components/Icono'
import PanelDona from '../components/PanelDona'
import TarjetasResumen from '../components/TarjetasResumen'
import { useAuth } from '../context/AuthContext'
import { useDashboard } from '../hooks/useDashboard'
import { CATEGORIAS } from '../utils/categorias'
import { esHoy, fechaCorta, formatearMovimiento, nombreMes } from '../utils/formato'
import { resumirMes, type Periodo } from '../utils/resumen'
import './Dashboard.css'

const POR_PAGINA = 4

export default function Dashboard() {
  const { usuario } = useAuth()
  const [hoy] = useState(() => new Date())
  const [periodo, setPeriodo] = useState<Periodo>({ mes: hoy.getMonth() + 1, anio: hoy.getFullYear() })
  const [pagina, setPagina] = useState(1)
  const [abiertoRapido, setAbiertoRapido] = useState(false)

  const { cargando, error, transacciones, presupuesto, recargar } = useDashboard(
    usuario!.id,
    periodo.mes,
    periodo.anio,
  )

  const datos = useMemo(() => resumirMes(transacciones, periodo), [transacciones, periodo])

  const totalPaginas = Math.max(1, Math.ceil(datos.delMes.length / POR_PAGINA))
  const paginaActual = Math.min(pagina, totalPaginas)
  const visibles = datos.delMes.slice((paginaActual - 1) * POR_PAGINA, paginaActual * POR_PAGINA)

  const primerNombre = usuario?.nombre.split(' ')[0]
  const etiquetaPeriodo = `${nombreMes(periodo.mes)} ${periodo.anio}`
  const cambiarPeriodo = (p: Periodo) => {
    setPeriodo(p)
    setPagina(1)
  }

  return (
    <div className={cargando ? 'dashboard dashboard--cargando' : 'dashboard'}>
      <header className="dash-cabecera">
        <div className="dash-saludo">
          <div>
            <h1>Hola, {primerNombre}</h1>
            <p className="subtitulo">Tu dinero, en equilibrio.</p>
          </div>
          <button className="campana-movil" aria-label="Notificaciones">
            <Icono nombre="bell" tamano={22} />
          </button>
        </div>

        <div className="dash-acciones-derecha">
          <AccionesPeriodo periodo={periodo} onCambiar={cambiarPeriodo} movimientos={datos.delMes} />
          <button
            type="button"
            className="btn-registro-rapido"
            onClick={() => setAbiertoRapido(true)}
          >
            + Registrar movimiento
          </button>
        </div>
      </header>

      {error && (
        <p className="aviso-error" role="alert">
          {error}
        </p>
      )}

      <TarjetasResumen datos={datos} presupuesto={presupuesto} etiquetaPeriodo={etiquetaPeriodo} periodo={periodo} />

      <section className="paneles">
        <PanelDona datos={datos} mes={periodo.mes} />

        <article className="tarjeta panel panel-movimientos">
          <div className="panel-cabecera">
            <div>
              <h2>Últimos movimientos</h2>
              <p className="subtitulo-chico">Tu actividad personal más reciente.</p>
            </div>
            <Link to="/transacciones">Ver todos</Link>
          </div>

          {datos.delMes.length === 0 ? (
            <EstadoVacio
              icono={<Icono nombre="wallet" tamano={24} />}
              titulo={`Sin movimientos en ${etiquetaPeriodo}`}
              descripcion="Registra tus ingresos y gastos del mes para ver tu balance y el gráfico por categorías."
              textoAccion="+ Registrar primer movimiento"
              onAccion={() => setAbiertoRapido(true)}
            />
          ) : (
            <>
              <table className="tabla">
                <thead>
                  <tr>
                    <th>MOVIMIENTO</th>
                    <th>CATEGORÍA</th>
                    <th>FECHA</th>
                    <th className="col-importe">IMPORTE</th>
                  </tr>
                </thead>
                <tbody>
                  {visibles.map((t) => (
                    <tr key={t.id}>
                      <td>
                        <div className="celda-mov">
                          <span className="icono-caja">
                            <Icono nombre={CATEGORIAS[t.categoria].icono} />
                          </span>
                          {t.descripcion}
                        </div>
                      </td>
                      <td>{CATEGORIAS[t.categoria].etiqueta}</td>
                      <td>{fechaCorta(t.fecha)}</td>
                      <td className="col-importe">{formatearMovimiento(t.valor, t.tipo)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <ul className="lista-movil">
                {datos.delMes.slice(0, 5).map((t) => (
                  <li key={t.id}>
                    <span className="icono-caja">
                      <Icono nombre={CATEGORIAS[t.categoria].icono} />
                    </span>
                    <div className="mov-texto">
                      <strong>{t.descripcion}</strong>
                      <span>
                        {esHoy(t.fecha) ? 'Hoy' : fechaCorta(t.fecha)} · {CATEGORIAS[t.categoria].etiqueta}
                      </span>
                    </div>
                    <span className="mov-importe">{formatearMovimiento(t.valor, t.tipo)}</span>
                  </li>
                ))}
              </ul>

              <footer className="paginacion">
                <span>
                  Mostrando {visibles.length} de {datos.delMes.length} movimientos
                </span>
                <div className="paginacion-controles">
                  <button
                    onClick={() => setPagina(paginaActual - 1)}
                    disabled={paginaActual === 1}
                    aria-label="Página anterior"
                  >
                    ‹
                  </button>
                  <span>
                    {paginaActual} / {totalPaginas}
                  </span>
                  <button
                    onClick={() => setPagina(paginaActual + 1)}
                    disabled={paginaActual === totalPaginas}
                    aria-label="Página siguiente"
                  >
                    ›
                  </button>
                </div>
              </footer>
            </>
          )}
        </article>
      </section>

      <p className="pie-dashboard">Tu dinero, en calma.</p>

      {abiertoRapido && (
        <DialogoMovimientoRapido
          usuarioId={usuario!.id}
          onCerrar={() => setAbiertoRapido(false)}
          onGuardado={recargar}
        />
      )}
    </div>
  )
}