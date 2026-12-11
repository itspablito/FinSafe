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
import type { TipoTransaccion, Transaccion } from '../types'
import { CATEGORIAS } from '../utils/categorias'
import {
  cabeceraDia,
  fechaCorta,
  formatearMoneda,
  formatearMovimiento,
  nombreMes,
} from '../utils/formato'
import { notaPresupuesto, porcentajeUsado, resumirMes, rutaConfigurarPresupuesto, type Periodo } from '../utils/resumen'
import './Dashboard.css'
import './Movimientos.css'

const POR_PAGINA = 4 // tabla de escritorio (como en Figma)
const LOTE_MOVIL = 10 // lista móvil: "Ver más"

type Filtro = 'TODOS' | TipoTransaccion
const FILTROS: { valor: Filtro; etiqueta: string }[] = [
  { valor: 'TODOS', etiqueta: 'Todos' },
  { valor: 'GASTO', etiqueta: 'Gastos' },
  { valor: 'INGRESO', etiqueta: 'Ingresos' },
]

const normalizar = (texto: string) =>
  texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

/** Agrupa por día manteniendo el orden (más recientes primero) */
function agruparPorDia(lista: Transaccion[]) {
  const grupos: { fecha: string; items: Transaccion[] }[] = []
  for (const t of lista) {
    const ultimo = grupos[grupos.length - 1]
    if (ultimo?.fecha === t.fecha) ultimo.items.push(t)
    else grupos.push({ fecha: t.fecha, items: [t] })
  }
  return grupos
}

export default function Transacciones() {
  const { usuario } = useAuth()
  const [hoy] = useState(() => new Date())
  const [periodo, setPeriodo] = useState<Periodo>({ mes: hoy.getMonth() + 1, anio: hoy.getFullYear() })
  const [busqueda, setBusqueda] = useState('')
  const [filtro, setFiltro] = useState<Filtro>('TODOS')
  const [pagina, setPagina] = useState(1)
  const [visiblesMovil, setVisiblesMovil] = useState(LOTE_MOVIL)
  const [abiertoRapido, setAbiertoRapido] = useState(false)

  const { cargando, error, transacciones, presupuesto, recargar } = useDashboard(
    usuario!.id,
    periodo.mes,
    periodo.anio,
  )

  const datos = useMemo(() => resumirMes(transacciones, periodo), [transacciones, periodo])

  const filtrados = useMemo(() => {
    const texto = normalizar(busqueda.trim())
    return datos.delMes.filter(
      (t) =>
        (filtro === 'TODOS' || t.tipo === filtro) &&
        (!texto ||
          normalizar(t.descripcion).includes(texto) ||
          normalizar(CATEGORIAS[t.categoria].etiqueta).includes(texto)),
    )
  }, [datos.delMes, busqueda, filtro])

  const totalPaginas = Math.max(1, Math.ceil(filtrados.length / POR_PAGINA))
  const paginaActual = Math.min(pagina, totalPaginas)
  const pagina_ = filtrados.slice((paginaActual - 1) * POR_PAGINA, paginaActual * POR_PAGINA)
  const listaMovil = filtrados.slice(0, visiblesMovil)

  const etiquetaPeriodo = `${nombreMes(periodo.mes)} ${periodo.anio}`
  const usado = porcentajeUsado(presupuesto)
  const restante = presupuesto ? Math.max(0, Math.round(100 - usado)) : null

  const reiniciarPaginas = () => {
    setPagina(1)
    setVisiblesMovil(LOTE_MOVIL)
  }

  const limpiarFiltros = () => {
    setBusqueda('')
    setFiltro('TODOS')
    reiniciarPaginas()
  }

  return (
    <div className={`dashboard movimientos${cargando ? ' dashboard--cargando' : ''}`}>
      <header className="dash-cabecera">
        <div className="dash-saludo">
          <div>
            <h1>Mis movimientos</h1>
            <p className="subtitulo">Cada movimiento cuenta.</p>
          </div>
          <Link to="/transacciones/nuevo" className="mov-mas" aria-label="Nuevo movimiento">
            <Icono nombre="plus" tamano={22} />
          </Link>
        </div>

        <AccionesPeriodo
          periodo={periodo}
          onCambiar={(p) => {
            setPeriodo(p)
            reiniciarPaginas()
          }}
          movimientos={filtrados}
        />
      </header>

      {error && (
        <p className="aviso-error" role="alert">
          {error}
        </p>
      )}

      {/* Móvil: el presupuesto del mes encabeza la pantalla */}
      <article className="mov-presupuesto">
        <p className="mov-presupuesto-titulo">Disponible este mes</p>
        {presupuesto ? (
          <>
            <div className="mov-presupuesto-fila">
              <strong>{formatearMoneda(presupuesto.saldoDisponible)}</strong>
              <span>{restante} % restante</span>
            </div>
            <div className="barra">
              <div className="barra-relleno" style={{ width: `${usado}%` }} />
            </div>
            <p className="mov-presupuesto-nota">{notaPresupuesto(presupuesto)}</p>
          </>
        ) : (
          <p className="mov-presupuesto-nota">
            Sin presupuesto en {etiquetaPeriodo}. <Link to={rutaConfigurarPresupuesto(periodo)}>Configurar</Link>
          </p>
        )}
      </article>

      <TarjetasResumen
        datos={datos}
        presupuesto={presupuesto}
        etiquetaPeriodo={etiquetaPeriodo}
        periodo={periodo}
        balanceSoloEscritorio
      />

      <section className="paneles">
        <PanelDona datos={datos} mes={periodo.mes} className="solo-escritorio" />

        <article className="tarjeta panel panel-movimientos">
          <div className="mov-herramientas">
            <h2>Mis movimientos</h2>
            <label className="mov-buscador">
              <Icono nombre="search" tamano={18} />
              <input
                type="search"
                placeholder="Buscar movimientos"
                value={busqueda}
                onChange={(e) => {
                  setBusqueda(e.target.value)
                  reiniciarPaginas()
                }}
                aria-label="Buscar movimientos"
              />
              <span className="mov-buscador-filtro">
                <Icono nombre="filter" tamano={19} />
              </span>
            </label>
            <div className="mov-filtros" role="group" aria-label="Tipo de movimiento">
              {FILTROS.map((f) => (
                <button
                  key={f.valor}
                  type="button"
                  className={filtro === f.valor ? 'activo' : undefined}
                  aria-pressed={filtro === f.valor}
                  onClick={() => {
                    setFiltro(f.valor)
                    reiniciarPaginas()
                  }}
                >
                  {f.etiqueta}
                </button>
              ))}
            </div>
          </div>

          {filtrados.length === 0 ? (
            datos.delMes.length === 0 ? (
              <EstadoVacio
                icono={<Icono nombre="wallet" tamano={24} />}
                titulo={`Sin movimientos en ${etiquetaPeriodo}`}
                descripcion="Registra tus ingresos y gastos de este mes para consultar el detalle y filtrar por categoría."
                textoAccion="+ Registrar movimiento"
                onAccion={() => setAbiertoRapido(true)}
              />
            ) : (
              <EstadoVacio
                icono={<Icono nombre="search" tamano={24} />}
                titulo="Sin resultados"
                descripcion="Ningún movimiento coincide con tu búsqueda o filtro actual."
                textoAccion="Limpiar filtros"
                onAccion={limpiarFiltros}
              />
            )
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
                  {pagina_.map((t) => (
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
                      <td className={`col-importe${t.tipo === 'INGRESO' ? ' importe-ingreso' : ''}`}>
                        {formatearMovimiento(t.valor, t.tipo)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="mov-dias">
                {agruparPorDia(listaMovil).map((g) => (
                  <section key={g.fecha}>
                    <h3 className="mov-dia">{cabeceraDia(g.fecha)}</h3>
                    <ul className="lista-movil">
                      {g.items.map((t) => (
                        <li key={t.id}>
                          <span className="icono-caja">
                            <Icono nombre={CATEGORIAS[t.categoria].icono} />
                          </span>
                          <div className="mov-texto">
                            <strong>{t.descripcion}</strong>
                            <span>
                              {CATEGORIAS[t.categoria].etiqueta} · {t.tipo === 'GASTO' ? 'Gasto' : 'Ingreso'}
                            </span>
                          </div>
                          <span className={`mov-importe${t.tipo === 'INGRESO' ? ' importe-ingreso' : ''}`}>
                            {formatearMovimiento(t.valor, t.tipo)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
                <p className="mov-pie-movil">
                  Mostrando {listaMovil.length} de {filtrados.length} movimientos
                </p>
                {listaMovil.length < filtrados.length && (
                  <button
                    type="button"
                    className="mov-ver-mas"
                    onClick={() => setVisiblesMovil((n) => n + LOTE_MOVIL)}
                  >
                    Ver más
                  </button>
                )}
              </div>

              <footer className="paginacion">
                <span>
                  Mostrando {pagina_.length} de {filtrados.length} movimientos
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

      <footer className="mov-pie">
        <p>
          {restante !== null
            ? `${restante} % de tu presupuesto mensual sigue disponible.`
            : 'Configura tu presupuesto mensual desde tu perfil.'}
        </p>
        <Link to="/transacciones/nuevo" className="boton-primario">
          <Icono nombre="plus" tamano={19} />
          Nuevo movimiento
        </Link>
      </footer>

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