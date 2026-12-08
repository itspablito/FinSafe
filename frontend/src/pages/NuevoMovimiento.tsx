import { useEffect, useId, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { ApiError } from '../api/http'
import { presupuestoService } from '../api/presupuestoService'
import { transaccionService } from '../api/transaccionService'
import CampoFormulario from '../components/CampoFormulario'
import Icono from '../components/Icono'
import { useAuth } from '../context/AuthContext'
import type { CategoriaFinanciera, PresupuestoRespuesta, TipoTransaccion } from '../types'
import { CATEGORIAS } from '../utils/categorias'
import { formatearMoneda, formatearMonedaCorta, hoyIso, simboloMoneda } from '../utils/formato'
import { leerMoneda } from '../utils/preferencias'
import { porcentajeUsado } from '../utils/resumen'
import { leerMonto } from '../utils/validacion'
import './Dashboard.css'
import './Movimientos.css'

const CATEGORIAS_POR_TIPO: Record<TipoTransaccion, CategoriaFinanciera[]> = {
  GASTO: ['ALIMENTACION', 'VIVIENDA', 'TRANSPORTE', 'ENTRETENIMIENTO', 'SALUD', 'EDUCACION', 'OTROS_GASTOS'],
  INGRESO: ['SUELDO', 'HONORARIOS', 'RENDIMIENTOS', 'OTROS_INGRESOS'],
}

interface Errores {
  importe?: string
  categoria?: string
  fecha?: string
  descripcion?: string
}

export default function NuevoMovimiento() {
  const { usuario } = useAuth()
  const navigate = useNavigate()
  const idCategoria = useId()
  const idFecha = useId()
  const idImporte = useId()

  const [tipo, setTipo] = useState<TipoTransaccion>('GASTO')
  const [importe, setImporte] = useState('')
  const [categoria, setCategoria] = useState<CategoriaFinanciera | ''>('')
  const [fecha, setFecha] = useState(hoyIso)
  const [descripcion, setDescripcion] = useState('')
  const [errores, setErrores] = useState<Errores>({})
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)
  const [presupuesto, setPresupuesto] = useState<PresupuestoRespuesta | null>(null)

  const moneda = leerMoneda()

  // Presupuesto del mes en curso para el panel lateral (404 = sin configurar)
  useEffect(() => {
    let cancelado = false
    const h = new Date()
    presupuestoService
      .consultar(usuario!.id, h.getMonth() + 1, h.getFullYear())
      .then((p) => !cancelado && setPresupuesto(p))
      .catch((e: unknown) => {
        if (!(e instanceof ApiError && e.status === 404)) console.warn(e)
      })
    return () => {
      cancelado = true
    }
  }, [usuario])

  const cambiarTipo = (t: TipoTransaccion) => {
    setTipo(t)
    // La categoría elegida puede no existir en el otro tipo
    if (categoria && !CATEGORIAS_POR_TIPO[t].includes(categoria)) setCategoria('')
  }

  const formatearImporte = () => {
    const valor = leerMonto(importe)
    if (valor !== null && valor > 0) setImporte(formatearMoneda(valor).replace(/[^\d.,]/g, ''))
  }

  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    const valor = leerMonto(importe)
    const nuevos: Errores = {
      importe: valor === null || valor <= 0 ? 'Escribe un importe mayor que cero.' : undefined,
      categoria: categoria ? undefined : 'Elige una categoría.',
      fecha: fecha ? undefined : 'Elige la fecha del movimiento.',
      descripcion: descripcion.trim() ? undefined : 'Describe el movimiento.',
    }
    setErrores(nuevos)
    setErrorGeneral(null)
    if (Object.values(nuevos).some(Boolean)) return

    setGuardando(true)
    try {
      await transaccionService.registrar(usuario!.id, {
        valor: valor!,
        descripcion: descripcion.trim(),
        fecha,
        tipo,
        categoria: categoria as CategoriaFinanciera,
      })
      navigate('/transacciones')
    } catch (err) {
      setErrorGeneral(err instanceof Error ? err.message : 'No se pudo guardar el movimiento.')
      setGuardando(false)
    }
  }

  const usado = porcentajeUsado(presupuesto)
  const etiquetaTipo = tipo === 'GASTO' ? 'gasto' : 'ingreso'

  return (
    <div className="nuevo">
      <button type="button" className="nuevo-volver" onClick={() => navigate(-1)} aria-label="Volver">
        <Icono nombre="left" tamano={22} />
      </button>

      <header className="nuevo-cabecera">
        <h1>Nuevo movimiento</h1>
        <p>Cada movimiento cuenta.</p>
      </header>

      <div className="nuevo-cuerpo">
        <form className="nuevo-form" onSubmit={enviar} noValidate>
          {errorGeneral && (
            <p className="alerta-error" role="alert">
              {errorGeneral}
            </p>
          )}

          <div className="segmentado" role="group" aria-label="Tipo de movimiento">
            {(['GASTO', 'INGRESO'] as const).map((t) => (
              <button
                key={t}
                type="button"
                className={tipo === t ? 'activo' : undefined}
                aria-pressed={tipo === t}
                onClick={() => cambiarTipo(t)}
              >
                {t === 'GASTO' ? 'Gasto' : 'Ingreso'}
              </button>
            ))}
          </div>

          <label className={`importe${errores.importe ? ' importe--error' : ''}`} htmlFor={idImporte}>
            <span className="importe-etiqueta">Importe</span>
            <span className="importe-fila">
              <input
                id={idImporte}
                inputMode="decimal"
                autoComplete="off"
                placeholder={formatearMoneda(0).replace(/[^\d.,]/g, '')}
                value={importe}
                onChange={(e) => setImporte(e.target.value)}
                onBlur={formatearImporte}
                aria-invalid={errores.importe ? true : undefined}
              />
              <span className="importe-moneda">
                {moneda}  {simboloMoneda(moneda)}
              </span>
            </span>
            {errores.importe && <span className="importe-nota">{errores.importe}</span>}
          </label>

          <div className="nuevo-fila">
            <div className={errores.categoria ? 'campo campo--error' : 'campo'}>
              <label htmlFor={idCategoria}>Categoría</label>
              <div className="campo-caja campo-control">
                <select
                  id={idCategoria}
                  value={categoria}
                  onChange={(e) => setCategoria(e.target.value as CategoriaFinanciera)}
                  aria-invalid={errores.categoria ? true : undefined}
                >
                  <option value="" disabled>
                    Elige una categoría
                  </option>
                  {CATEGORIAS_POR_TIPO[tipo].map((c) => (
                    <option key={c} value={c}>
                      {CATEGORIAS[c].etiqueta}
                    </option>
                  ))}
                </select>
                <span className="campo-control-icono">
                  <Icono nombre="down" tamano={20} />
                </span>
              </div>
              {errores.categoria && <p className="campo-nota">{errores.categoria}</p>}
            </div>

            <div className={errores.fecha ? 'campo campo--error' : 'campo'}>
              <label htmlFor={idFecha}>Fecha</label>
              <div className="campo-caja campo-control">
                <input
                  id={idFecha}
                  type="date"
                  value={fecha}
                  max={hoyIso()}
                  onChange={(e) => setFecha(e.target.value)}
                  aria-invalid={errores.fecha ? true : undefined}
                />
                <span className="campo-control-icono">
                  <Icono nombre="calendar" />
                </span>
              </div>
              {errores.fecha && <p className="campo-nota">{errores.fecha}</p>}
            </div>
          </div>

          <CampoFormulario
            etiqueta="Descripción"
            placeholder={tipo === 'GASTO' ? 'Supermercado' : 'Nómina de junio'}
            maxLength={120}
            value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)}
            error={errores.descripcion}
          />

          <div className="nuevo-acciones">
            <button type="button" className="boton-secundario" onClick={() => navigate('/transacciones')}>
              Cancelar
            </button>
            <button type="submit" className="boton-primario" disabled={guardando}>
              {guardando ? 'Guardando…' : `Guardar ${etiquetaTipo}`}
            </button>
          </div>
        </form>

        <aside className="nuevo-aside">
          <p className="nuevo-aside-titulo">Disponible este mes</p>
          {presupuesto ? (
            <>
              <p className="nuevo-aside-valor">{formatearMoneda(presupuesto.saldoDisponible)}</p>
              <p className="nuevo-aside-restante">{Math.max(0, Math.round(100 - usado))} % restante</p>
              <div className="barra">
                <div className="barra-relleno" style={{ width: `${usado}%` }} />
              </div>
              <p className="nuevo-aside-nota">
                {formatearMonedaCorta(presupuesto.gastoAcumulado)} de{' '}
                {formatearMonedaCorta(presupuesto.limite)} utilizados
              </p>
            </>
          ) : (
            <p className="nuevo-aside-nota">Aún no has configurado el presupuesto de este mes.</p>
          )}
        </aside>
      </div>
    </div>
  )
}
