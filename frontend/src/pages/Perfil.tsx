import { useEffect, useId, useMemo, useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { ApiError } from '../api/http'
import { presupuestoService } from '../api/presupuestoService'
import { usuarioService } from '../api/usuarioService'
import CampoFormulario from '../components/CampoFormulario'
import Icono from '../components/Icono'
import Selector from '../components/Selector'
import { useAuth } from '../context/AuthContext'
import { nombreMes, simboloMoneda } from '../utils/formato'
import { alTeclearImporte, importeATexto, leerImporte } from '../utils/importe'
import { guardarMoneda, leerMoneda, MONEDAS, type CodigoMoneda } from '../utils/preferencias'
import type { Periodo } from '../utils/resumen'
import { validarCorreo } from '../utils/validacion'
import './Perfil.css'

/** Meses que se pueden presupuestar: del próximo año al anterior (los más recientes primero) */
function mesesPresupuestables(hoy: Date): Periodo[] {
  return Array.from({ length: 24 }, (_, i) => {
    const f = new Date(hoy.getFullYear(), hoy.getMonth() + 11 - i, 1)
    return { mes: f.getMonth() + 1, anio: f.getFullYear() }
  })
}

/** Mes pedido en la URL (?mes=10&anio=2026, desde el enlace "Configurar") si está en la lista */
function periodoInicial(params: URLSearchParams, opciones: Periodo[], hoy: Date): Periodo {
  const mes = Number(params.get('mes'))
  const anio = Number(params.get('anio'))
  const pedido = opciones.find((o) => o.mes === mes && o.anio === anio)
  return pedido ?? { mes: hoy.getMonth() + 1, anio: hoy.getFullYear() }
}

const clave = (p: Periodo) => `${p.anio}-${p.mes}`

interface Errores {
  nombre?: string
  correo?: string
  presupuesto?: string
}

export default function Perfil() {
  const { usuario, actualizarUsuario } = useAuth()
  const navigate = useNavigate()
  const idMoneda = useId()
  const idMes = useId()
  const [params] = useSearchParams()
  const [hoy] = useState(() => new Date())
  const meses = useMemo(() => mesesPresupuestables(hoy), [hoy])
  const [periodo, setPeriodo] = useState<Periodo>(() => periodoInicial(params, meses, hoy))
  const { mes, anio } = periodo

  const [nombre, setNombre] = useState(usuario!.nombre)
  const [correo, setCorreo] = useState(usuario!.correoElectronico)
  const [moneda, setMoneda] = useState<CodigoMoneda>(leerMoneda)
  const [presupuesto, setPresupuesto] = useState('')
  const [limiteActual, setLimiteActual] = useState<number | null>(null)
  const [cargandoPresupuesto, setCargandoPresupuesto] = useState(true)
  const [errores, setErrores] = useState<Errores>({})
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)

  // Presupuesto guardado para el mes elegido (404 = ese mes aún no tiene)
  useEffect(() => {
    let cancelado = false
    presupuestoService
      .consultar(usuario!.id, mes, anio)
      .then((p) => {
        if (cancelado) return
        setLimiteActual(p.limite)
        setPresupuesto(importeATexto(p.limite))
      })
      .catch((e: unknown) => {
        if (cancelado) return
        setLimiteActual(null)
        setPresupuesto('')
        if (!(e instanceof ApiError && e.status === 404)) {
          setErrorGeneral('No se pudo cargar tu presupuesto mensual.')
        }
      })
      .finally(() => !cancelado && setCargandoPresupuesto(false))
    return () => {
      cancelado = true
    }
  }, [usuario, mes, anio])

  const cambiarPeriodo = (valor: string) => {
    const elegido = meses.find((o) => clave(o) === valor)
    if (!elegido) return
    setCargandoPresupuesto(true)
    setErrores((e) => ({ ...e, presupuesto: undefined }))
    setPeriodo(elegido)
  }

  // Al cambiar de moneda, el presupuesto se reescribe con sus separadores ("1.500" → "1,500")
  const cambiarMoneda = (m: CodigoMoneda) => {
    const valor = leerImporte(presupuesto, moneda)
    setMoneda(m)
    if (valor !== null) setPresupuesto(importeATexto(valor, m))
  }

  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    const limite = presupuesto.trim() ? leerImporte(presupuesto, moneda) : null
    const nuevos: Errores = {
      nombre: nombre.trim().length >= 2 ? undefined : 'Escribe tu nombre completo.',
      correo: validarCorreo(correo),
      presupuesto:
        presupuesto.trim() && (limite === null || limite <= 0)
          ? 'Escribe un valor mayor que cero.'
          : undefined,
    }
    setErrores(nuevos)
    setErrorGeneral(null)
    if (Object.values(nuevos).some(Boolean)) return

    setGuardando(true)
    try {
      const datos = { nombre: nombre.trim(), correoElectronico: correo.trim() }
      if (datos.nombre !== usuario!.nombre || datos.correoElectronico !== usuario!.correoElectronico) {
        const actualizado = await usuarioService.actualizarPerfil(usuario!.id, datos)
        actualizarUsuario({
          nombre: actualizado.nombre,
          correoElectronico: actualizado.correoElectronico,
        })
      }
      if (limite !== null && limite !== limiteActual) {
        await presupuestoService.configurar(usuario!.id, { mes, anio, limite })
      }
      guardarMoneda(moneda)
      navigate('/')
    } catch (err) {
      setErrorGeneral(err instanceof Error ? err.message : 'No se pudieron guardar los cambios.')
      setGuardando(false)
    }
  }

  return (
    <div className="perfil">
      <header className="perfil-cabecera">
        <p className="perfil-antetitulo">MI CUENTA</p>
        <h1>Hagámoslo personal</h1>
        <p className="perfil-subtitulo">Configura tus datos para empezar con buen pie.</p>
      </header>

      <div className="perfil-cuerpo">
        <aside className="perfil-seguridad">
          <Icono nombre="lock" tamano={24} />
          <p className="perfil-seguridad-titulo">Solo tú puedes ver tus finanzas personales.</p>
          <p className="perfil-seguridad-nota">Tus finanzas, siempre a salvo.</p>
        </aside>

        <form className="perfil-tarjeta" onSubmit={enviar} noValidate>
          <div className="perfil-tarjeta-cabecera">
            <h2>Datos básicos</h2>
            <p>Tu información y tus preferencias financieras.</p>
          </div>

          {errorGeneral && (
            <p className="perfil-alerta" role="alert">
              {errorGeneral}
            </p>
          )}

          <div className="perfil-campos">
            <CampoFormulario
              etiqueta="Nombre completo"
              autoComplete="name"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              error={errores.nombre}
            />

            <CampoFormulario
              etiqueta="Correo electrónico"
              type="email"
              autoComplete="email"
              value={correo}
              onChange={(e) => setCorreo(e.target.value)}
              error={errores.correo}
            />

            <div className="campo">
              <label htmlFor={idMoneda}>Moneda principal</label>
              <div className="campo-caja">
                <Selector
                  id={idMoneda}
                  valor={moneda}
                  opciones={(Object.keys(MONEDAS) as CodigoMoneda[]).map((codigo) => ({
                    valor: codigo,
                    etiqueta: MONEDAS[codigo].etiqueta,
                  }))}
                  onCambiar={cambiarMoneda}
                />
              </div>
            </div>

            <div className="campo">
              <label htmlFor={idMes}>Mes del presupuesto</label>
              <div className="campo-caja">
                <Selector
                  id={idMes}
                  valor={clave(periodo)}
                  opciones={meses.map((o) => ({ valor: clave(o), etiqueta: `${nombreMes(o.mes)} ${o.anio}` }))}
                  onCambiar={cambiarPeriodo}
                />
              </div>
            </div>

            <div className="perfil-campo-ancho">
              <CampoFormulario
                etiqueta={`Presupuesto de ${nombreMes(mes).toLowerCase()} (${simboloMoneda(moneda)})`}
                inputMode="decimal"
                autoComplete="off"
                placeholder={cargandoPresupuesto ? 'Cargando…' : importeATexto(1500, moneda)}
                disabled={cargandoPresupuesto}
                value={presupuesto}
                onChange={alTeclearImporte(presupuesto, setPresupuesto, moneda)}
                error={errores.presupuesto}
                ayuda={
                  cargandoPresupuesto || limiteActual !== null
                    ? 'Lo máximo que planeas gastar ese mes, incluida tu parte de los gastos de grupo.'
                    : `${nombreMes(mes)} ${anio} aún no tiene presupuesto. Escribe uno para guardarlo.`
                }
              />
            </div>
          </div>

          <div className="perfil-acciones">
            <button type="submit" className="perfil-boton" disabled={guardando || cargandoPresupuesto}>
              {guardando ? 'Guardando…' : 'Guardar y continuar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
