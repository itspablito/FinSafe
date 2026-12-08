import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import DonaCategorias, { type SegmentoDona } from '../components/DonaCategorias'
import Icono from '../components/Icono'
import { useAuth } from '../context/AuthContext'
import { useDashboard } from '../hooks/useDashboard'
import type { CategoriaFinanciera, TipoTransaccion, Transaccion } from '../types'
import { CATEGORIAS, COLORES_DONA } from '../utils/categorias'
import {
  claveMes,
  esHoy,
  fechaCorta,
  formatearMoneda,
  formatearMonedaCorta,
  formatearMovimiento,
  nombreMes,
} from '../utils/formato'
import './Dashboard.css'

const POR_PAGINA = 4

function exportarCsv(lista: Transaccion[], nombreArchivo: string) {
  const filas = [
    ['Fecha', 'Descripción', 'Categoría', 'Tipo', 'Valor'],
    ...lista.map((t) => [
      t.fecha,
      t.descripcion,
      CATEGORIAS[t.categoria].etiqueta,
      t.tipo,
      String(t.valor),
    ]),
  ]
  const csv = filas.map((f) => f.map((c) => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n')
  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = nombreArchivo
  a.click()
  URL.revokeObjectURL(url)
}

const sumar = (lista: Transaccion[], tipo: TipoTransaccion) =>
  lista.filter((t) => t.tipo === tipo).reduce((suma, t) => suma + t.valor, 0)

export default function Dashboard() {
  const { usuario } = useAuth()
  const [hoy] = useState(() => new Date())
  const [periodo, setPeriodo] = useState({ mes: hoy.getMonth() + 1, anio: hoy.getFullYear() })
  const [pagina, setPagina] = useState(1)

  const { cargando, error, transacciones, presupuesto } = useDashboard(
    usuario!.id,
    periodo.mes,
    periodo.anio,
  )

  // Últimos 12 meses para el selector
  const opcionesMes = useMemo(
    () =>
      Array.from({ length: 12 }, (_, i) => {
        const f = new Date(hoy.getFullYear(), hoy.getMonth() - i, 1)
        return { mes: f.getMonth() + 1, anio: f.getFullYear() }
      }),
    [hoy],
  )

  const datos = useMemo(() => {
    const clave = claveMes(periodo.anio, periodo.mes)
    const delMes = transacciones
      .filter((t) => t.fecha.startsWith(clave))
      .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id - a.id)

    const porCategoria = new Map<CategoriaFinanciera, number>()
    delMes
      .filter((t) => t.tipo === 'GASTO')
      .forEach((t) => porCategoria.set(t.categoria, (porCategoria.get(t.categoria) ?? 0) + t.valor))

    const ordenadas = [...porCategoria.entries()].sort((a, b) => b[1] - a[1])
    const hayResto = ordenadas.length > 4
    const principales = hayResto ? ordenadas.slice(0, 3) : ordenadas
    const segmentos: SegmentoDona[] = principales.map(([cat, valor], i) => ({
      etiqueta: CATEGORIAS[cat].etiqueta,
      valor,
      color: COLORES_DONA[i],
    }))
    if (hayResto) {
      segmentos.push({
        etiqueta: 'Otros',
        valor: ordenadas.slice(3).reduce((suma, [, v]) => suma + v, 0),
        color: COLORES_DONA[3],
      })
    }

    return {
      delMes,
      ingresos: sumar(delMes, 'INGRESO'),
      gastos: sumar(delMes, 'GASTO'),
      balance: sumar(transacciones, 'INGRESO') - sumar(transacciones, 'GASTO'),
      segmentos,
    }
  }, [transacciones, periodo])

  const totalPaginas = Math.max(1, Math.ceil(datos.delMes.length / POR_PAGINA))
  const paginaActual = Math.min(pagina, totalPaginas)
  const visibles = datos.delMes.slice((paginaActual - 1) * POR_PAGINA, paginaActual * POR_PAGINA)

  const primerNombre = usuario?.nombre.split(' ')[0]
  const etiquetaPeriodo = `${nombreMes(periodo.mes)} ${periodo.anio}`
  const porcentajeUsado = presupuesto
    ? Math.min(100, (presupuesto.gastoAcumulado / presupuesto.limite) * 100)
    : 0

  const cambiarPeriodo = (valor: string) => {
    const [anio, mes] = valor.split('-').map(Number)
    setPeriodo({ anio, mes })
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

        <div className="dash-acciones">
          <label className="boton-contorno selector-mes">
            <select
              value={`${periodo.anio}-${periodo.mes}`}
              onChange={(e) => cambiarPeriodo(e.target.value)}
              aria-label="Mes a consultar"
            >
              {opcionesMes.map((o) => (
                <option key={`${o.anio}-${o.mes}`} value={`${o.anio}-${o.mes}`}>
                  {nombreMes(o.mes)} {o.anio}
                </option>
              ))}
            </select>
            <span className="icono-select">
              <Icono nombre="down" tamano={19} />
            </span>
          </label>
          <button className="boton-contorno" onClick={() => window.print()}>
            <Icono nombre="download" tamano={14} /> PDF
          </button>
          <button
            className="boton-contorno"
            onClick={() =>
              exportarCsv(datos.delMes, `finsafe-${claveMes(periodo.anio, periodo.mes)}.csv`)
            }
          >
            <Icono nombre="download" tamano={14} /> CSV
          </button>
        </div>
      </header>

      {error && (
        <p className="aviso-error" role="alert">
          {error}
        </p>
      )}

      <section className="resumen">
        <article className="tarjeta tarjeta--azul tarjeta-balance">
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
                <div className="barra-relleno" style={{ width: `${porcentajeUsado}%` }} />
              </div>
              <p className="tarjeta-nota">
                {formatearMonedaCorta(presupuesto.gastoAcumulado)} de{' '}
                {formatearMonedaCorta(presupuesto.limite)} utilizados
              </p>
            </>
          ) : (
            <>
              <p className="tarjeta-valor">—</p>
              <p className="tarjeta-nota">
                Sin presupuesto en {etiquetaPeriodo}. <Link to="/presupuestos">Configurar</Link>
              </p>
            </>
          )}
        </article>
      </section>

      <section className="paneles">
        <article className="tarjeta panel panel-dona">
          <h2>¿En qué estás gastando?</h2>
          <p className="subtitulo-chico">Distribución por categoría · {nombreMes(periodo.mes)}</p>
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

        <article className="tarjeta panel panel-movimientos">
          <div className="panel-cabecera">
            <div>
              <h2>Últimos movimientos</h2>
              <p className="subtitulo-chico">Tu actividad personal más reciente.</p>
            </div>
            <Link to="/transacciones">Ver todos</Link>
          </div>

          {datos.delMes.length === 0 ? (
            <p className="vacio">No hay movimientos en este mes.</p>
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
    </div>
  )
}