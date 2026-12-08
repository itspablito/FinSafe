import { useEffect, useId, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { ApiError } from '../api/http'
import { presupuestoService } from '../api/presupuestoService'
import { usuarioService } from '../api/usuarioService'
import CampoFormulario from '../components/CampoFormulario'
import Icono from '../components/Icono'
import Selector from '../components/Selector'
import { useAuth } from '../context/AuthContext'
import { simboloMoneda } from '../utils/formato'
import { alTeclearImporte, importeATexto, leerImporte } from '../utils/importe'
import { guardarMoneda, leerMoneda, MONEDAS, type CodigoMoneda } from '../utils/preferencias'
import { validarCorreo } from '../utils/validacion'
import './Perfil.css'

interface Errores {
  nombre?: string
  correo?: string
  presupuesto?: string
}

export default function Perfil() {
  const { usuario, actualizarUsuario } = useAuth()
  const navigate = useNavigate()
  const idMoneda = useId()
  const [hoy] = useState(() => new Date())
  const mes = hoy.getMonth() + 1
  const anio = hoy.getFullYear()

  const [nombre, setNombre] = useState(usuario!.nombre)
  const [correo, setCorreo] = useState(usuario!.correoElectronico)
  const [moneda, setMoneda] = useState<CodigoMoneda>(leerMoneda)
  const [presupuesto, setPresupuesto] = useState('')
  const [limiteActual, setLimiteActual] = useState<number | null>(null)
  const [errores, setErrores] = useState<Errores>({})
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)

  // Presupuesto del mes en curso (404 = aún no se ha configurado)
  useEffect(() => {
    let cancelado = false
    presupuestoService
      .consultar(usuario!.id, mes, anio)
      .then((p) => {
        if (cancelado) return
        setLimiteActual(p.limite)
        setPresupuesto((actual) => actual || importeATexto(p.limite))
      })
      .catch((e: unknown) => {
        if (!cancelado && !(e instanceof ApiError && e.status === 404)) {
          setErrorGeneral('No se pudo cargar tu presupuesto mensual.')
        }
      })
    return () => {
      cancelado = true
    }
  }, [usuario, mes, anio])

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

            <CampoFormulario
              etiqueta={`Presupuesto mensual (${simboloMoneda(moneda)})`}
              inputMode="decimal"
              placeholder={importeATexto(1500, moneda)}
              value={presupuesto}
              onChange={alTeclearImporte(presupuesto, setPresupuesto, moneda)}
              error={errores.presupuesto}
            />
          </div>

          <div className="perfil-acciones">
            <button type="submit" className="perfil-boton" disabled={guardando}>
              {guardando ? 'Guardando…' : 'Guardar y continuar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
