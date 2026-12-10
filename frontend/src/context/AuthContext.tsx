import { createContext, useContext, useState, type ReactNode } from 'react'
import { CLAVE_TOKEN, CLAVE_USUARIO } from '../api/http'
import type { LoginRespuesta, Usuario } from '../types'
import { leerUsuarioGuardado, sesionSegura, usuarioSeguro } from '../utils/sesion'

interface AuthCtx {
  usuario: Usuario | null
  /** El login no devuelve el correo: se toma del formulario */
  iniciarSesion: (respuesta: LoginRespuesta, correoElectronico: string) => void
  /** Tras editar el perfil: actualiza nombre y correo guardados */
  actualizarUsuario: (datos: Pick<Usuario, 'nombre' | 'correoElectronico'>) => void
  cerrarSesion: () => void
}

const AuthContext = createContext<AuthCtx | null>(null)

function leerSesion(): Usuario | null {
  try {
    const usuario = leerUsuarioGuardado(localStorage.getItem(CLAVE_TOKEN), localStorage.getItem(CLAVE_USUARIO))
    // Sesiones de un backend antiguo (sin usuarioId) o datos alterados a mano quedan inválidos
    if (!usuario) {
      localStorage.removeItem(CLAVE_TOKEN)
      localStorage.removeItem(CLAVE_USUARIO)
    }
    return usuario
  } catch {
    return null
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(leerSesion)

  const iniciarSesion = (r: LoginRespuesta, correoElectronico: string) => {
    // Un backend sin autenticación JWT devuelve el usuario en vez de { token, usuarioId }:
    // sin esto se guardaba id = undefined y todas las peticiones iban a /usuario/undefined.
    // Solo se guarda lo que pasa la validación (token JWT, id, correo y nombre limpios).
    const sesion = sesionSegura(r, correoElectronico)
    if (!sesion) {
      throw new Error(
        'El servidor no devolvió una sesión válida. Asegúrate de ejecutar la versión actual del backend.',
      )
    }
    // Se guarda solo lo necesario: token + datos básicos (nunca la contraseña)
    localStorage.setItem(CLAVE_TOKEN, sesion.token)
    localStorage.setItem(CLAVE_USUARIO, JSON.stringify(sesion.usuario))
    setUsuario(sesion.usuario)
  }

  const actualizarUsuario = (datos: Pick<Usuario, 'nombre' | 'correoElectronico'>) => {
    setUsuario((actual) => {
      if (!actual) return actual
      const nuevo = usuarioSeguro({ ...actual, nombre: datos.nombre, correoElectronico: datos.correoElectronico })
      if (!nuevo) return actual
      localStorage.setItem(CLAVE_USUARIO, JSON.stringify(nuevo))
      return nuevo
    })
  }

  const cerrarSesion = () => {
    localStorage.removeItem(CLAVE_TOKEN)
    localStorage.removeItem(CLAVE_USUARIO)
    setUsuario(null)
  }

  return (
    <AuthContext.Provider value={{ usuario, iniciarSesion, actualizarUsuario, cerrarSesion }}>
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider')
  return ctx
}
