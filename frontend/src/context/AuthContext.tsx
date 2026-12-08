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
    return JSON.parse(localStorage.getItem(CLAVE_USUARIO) ?? 'null')
  } catch {
    return null
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(leerSesion)

  const iniciarSesion = (r: LoginRespuesta, correoElectronico: string) => {
    // Se guarda solo lo necesario: token + datos básicos (nunca la contraseña)
    const datos: Usuario = { id: r.usuarioId, nombre: r.nombre, correoElectronico }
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
