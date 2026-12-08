import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { usuarioService } from '../api/usuarioService'
import CampoFormulario from '../components/CampoFormulario'
import Icono from '../components/Icono'
import { useAuth } from '../context/AuthContext'
import AuthLayout from '../layouts/AuthLayout'
import { validarContrasenaNueva, validarCorreo } from '../utils/validacion'
import './Acceso.css'

interface Errores {
  nombre?: string
  correo?: string
  password?: string
  terminos?: string
}

export default function Registro() {
  const { usuario, iniciarSesion } = useAuth()
  const navigate = useNavigate()

  const [nombre, setNombre] = useState('')
  const [correo, setCorreo] = useState('')
  const [password, setPassword] = useState('')
  const [acepta, setAcepta] = useState(false)
  const [errores, setErrores] = useState<Errores>({})
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  if (usuario) return <Navigate to="/" replace />

  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    const nuevos: Errores = {
      nombre: nombre.trim().length >= 2 ? undefined : 'Escribe tu nombre completo.',
      correo: validarCorreo(correo),
      password: validarContrasenaNueva(password),
      terminos: acepta ? undefined : 'Debes aceptar los términos para continuar.',
    }
    setErrores(nuevos)
    setErrorGeneral(null)
    if (Object.values(nuevos).some(Boolean)) return

    setEnviando(true)
    const datos = { correoElectronico: correo.trim(), password }
    try {
      await usuarioService.registro({ nombre: nombre.trim(), ...datos })
      // Cuenta creada: se inicia sesión de una vez para obtener el token
      const respuesta = await usuarioService.login(datos)
      iniciarSesion(respuesta, datos.correoElectronico)
      navigate('/', { replace: true })
    } catch (err) {
      setErrorGeneral(err instanceof Error ? err.message : 'No se pudo crear la cuenta.')
      setEnviando(false)
    }
  }

  return (
    <AuthLayout>
      <div className="acceso-barra">
        <Link to="/login" className="acceso-volver" aria-label="Volver a iniciar sesión">
          <Icono nombre="left" tamano={22} />
        </Link>
        <span className="acceso-logo acceso-logo--barra">FinSafe</span>
      </div>

      <header className="acceso-cabecera acceso-cabecera--registro">
        <h1>Empieza con tranquilidad</h1>
        <p>Crea tu cuenta y toma el control de tu dinero.</p>
      </header>

      <form className="acceso-form acceso-form--registro" onSubmit={enviar} noValidate>
        {errorGeneral && (
          <p className="acceso-alerta" role="alert">
            {errorGeneral}
          </p>
        )}

        <CampoFormulario
          etiqueta="Nombre completo"
          autoComplete="name"
          placeholder="Ana García"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          error={errores.nombre}
        />

        <CampoFormulario
          etiqueta="Correo electrónico"
          type="email"
          autoComplete="email"
          placeholder="ana@correo.com"
          value={correo}
          onChange={(e) => setCorreo(e.target.value)}
          error={errores.correo}
        />

        <CampoFormulario
          etiqueta="Contraseña"
          type="password"
          autoComplete="new-password"
          placeholder="Crea una contraseña"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errores.password}
          ayuda="Usa al menos 8 caracteres, letras y números."
        />

        <div className={errores.terminos ? 'consentimiento consentimiento--error' : 'consentimiento'}>
          <label>
            <input type="checkbox" checked={acepta} onChange={(e) => setAcepta(e.target.checked)} />
            <span className="consentimiento-caja" aria-hidden="true">
              <Icono nombre="check" tamano={16} />
            </span>
            <span>
              Acepto los Términos de uso y la
              <br />
              Política de privacidad.
            </span>
          </label>
          {errores.terminos && <p className="campo-nota">{errores.terminos}</p>}
        </div>

        <button type="submit" className="acceso-boton" disabled={enviando}>
          {enviando ? 'Creando cuenta…' : 'Crear mi cuenta'}
        </button>
      </form>

      <p className="acceso-alterno">
        ¿Ya tienes una cuenta? <Link to="/login">Inicia sesión</Link>
      </p>
    </AuthLayout>
  )
}
