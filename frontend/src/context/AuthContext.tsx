import { createContext, useContext, useState, type ReactNode } from 'react'
import type { Usuario, UsuarioApi } from '../types'

interface AuthCtx {
  usuario: Usuario | null
  iniciarSesion: (u: UsuarioApi) => void
  cerrarSesion: () => void
}

const AuthContext = createContext<AuthCtx | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(() => {
    try {
      return JSON.parse(localStorage.getItem('usuario') ?? 'null')
    } catch {
      return null
    }
  })

  const iniciarSesion = (u: UsuarioApi) => {
    // Se guarda solo lo necesario: nunca el passwordHash
    const seguro: Usuario = {
      id: u.id,
      nombre: u.nombre,
      correoElectronico: u.correoElectronico,
    }
    localStorage.setItem('usuario', JSON.stringify(seguro))
    setUsuario(seguro)
  }

  const cerrarSesion = () => {
    localStorage.removeItem('usuario')
    setUsuario(null)
  }

  return (
    <AuthContext.Provider value={{ usuario, iniciarSesion, cerrarSesion }}>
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