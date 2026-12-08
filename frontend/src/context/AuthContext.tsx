import { createContext, useContext, useState, type ReactNode } from 'react'
import { CLAVE_TOKEN, CLAVE_USUARIO } from '../api/http'
import type { LoginRespuesta, Usuario } from '../types'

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
    if (!localStorage.getItem(CLAVE_TOKEN)) return null
    const u = JSON.parse(localStorage.getItem(CLAVE_USUARIO) ?? 'null') as Usuario | null
    // Sesiones guardadas con un backend antiguo (sin usuarioId) quedan inválidas
    if (!u || typeof u.id !== 'number') {
      localStorage.removeItem(CLAVE_TOKEN)
      localStorage.removeItem(CLAVE_USUARIO)
      return null
    }
    return u
  } catch {
    return null
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(leerSesion)

  const iniciarSesion = (r: LoginRespuesta, correoElectronico: string) => {
    // Un backend sin autenticación JWT devuelve el usuario en vez de { token, usuarioId }:
    // sin esto se guardaba id = undefined y todas las peticiones iban a /usuario/undefined
    const id = Number(r.usuarioId)
    if (!r.token || !Number.isInteger(id) || id <= 0) {
      throw new Error(
        'El servidor no devolvió una sesión válida. Asegúrate de ejecutar la versión actual del backend.',
      )
    }
    // Se guarda solo lo necesario: token + datos básicos (nunca la contraseña)
    const datos: Usuario = { id, nombre: r.nombre, correoElectronico }
    localStorage.setItem(CLAVE_TOKEN, r.token)
    localStorage.setItem(CLAVE_USUARIO, JSON.stringify(datos))
    setUsuario(datos)
  }

  const actualizarUsuario = (datos: Pick<Usuario, 'nombre' | 'correoElectronico'>) => {
    setUsuario((actual) => {
      if (!actual) return actual
      const nuevo = { ...actual, nombre: datos.nombre, correoElectronico: datos.correoElectronico }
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
