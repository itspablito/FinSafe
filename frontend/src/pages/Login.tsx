import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { usuarioService } from '../api/usuarioService'
import CampoFormulario from '../components/CampoFormulario'
import { useAuth } from '../context/AuthContext'
import AuthLayout from '../layouts/AuthLayout'
import { validarCorreo } from '../utils/validacion'
import './Acceso.css'

interface Errores {
  correo?: string
  password?: string
}

export default function Login() {
  const { usuario, iniciarSesion } = useAuth()
  const navigate = useNavigate()

  const [correo, setCorreo] = useState('')
  const [password, setPassword] = useState('')
  const [errores, setErrores] = useState<Errores>({})
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  if (usuario) return <Navigate to="/" replace />

  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    const nuevos: Errores = {
      correo: validarCorreo(correo),
      password: password ? undefined : 'Escribe tu contraseña.',
    }
    setErrores(nuevos)
    setErrorGeneral(null)
    if (nuevos.correo || nuevos.password) return

    setEnviando(true)
    try {
      const correoLimpio = correo.trim()
      const respuesta = await usuarioService.login({ correoElectronico: correoLimpio, password })
      iniciarSesion(respuesta, correoLimpio)
      navigate('/', { replace: true })
    } catch (err) {
      setErrorGeneral(err instanceof Error ? err.message : 'No se pudo iniciar sesión.')
      setEnviando(false)
    }
  }

  return (
    <AuthLayout>
      {/* En móvil la presentación de la marca va encima del formulario */}
      <header className="acceso-marca">
        <span className="acceso-logo">FinSafe</span>
        <p className="acceso-lema">TU DINERO, EN CALMA</p>
        <p className="acceso-titular">
          Todo bajo
          <br />
          tu control.
        </p>
        <p className="acceso-bajada">
          Tus finanzas y las de tu grupo,
          <br />
          en un solo lugar.
        </p>
      </header>

      <header className="acceso-cabecera acceso-cabecera--login">
        <h1>Iniciar sesión</h1>
        <p>Todo bajo tu control.</p>
      </header>

      <form className="acceso-form acceso-form--login" onSubmit={enviar} noValidate>
        {errorGeneral && (
          <p className="acceso-alerta" role="alert">
            {errorGeneral}
          </p>
        )}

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
          autoComplete="current-password"
          placeholder="••••••••••••"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errores.password}
        />

        <div className="acceso-olvido">
          <button
            type="button"
            className="acceso-enlace"
            onClick={() => setAviso('La recuperación de contraseña estará disponible pronto.')}
          >
            ¿Olvidaste tu contraseña?
          </button>
          {aviso && (
            <p className="acceso-aviso" role="status">
              {aviso}
            </p>
          )}
        </div>

        <button type="submit" className="acceso-boton" disabled={enviando}>
          {enviando ? 'Ingresando…' : 'Iniciar sesión'}
        </button>
      </form>

      <p className="acceso-alterno">
        ¿Primera vez por aquí? <Link to="/registro">Crear cuenta</Link>
      </p>
    </AuthLayout>
  )
}
