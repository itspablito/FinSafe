export class ApiError extends Error {
  status: number

  constructor(mensaje: string, status: number) {
    super(mensaje)
    this.status = status
  }
}

export const CLAVE_TOKEN = 'token'
export const CLAVE_USUARIO = 'usuario'

const leerToken = () => {
  try {
    return localStorage.getItem(CLAVE_TOKEN)
  } catch {
    return null
  }
}

// El backend responde texto plano en sus errores, pero las validaciones de
// Spring (@Valid) devuelven JSON: se extrae un mensaje legible en ambos casos.
function mensajeDeError(cuerpo: string, status: number) {
  try {
    const json = JSON.parse(cuerpo)
    if (typeof json === 'string') return json
    if (json?.message) return String(json.message)
    if (status === 400) return 'Revisa los datos ingresados.'
  } catch {
    if (cuerpo.trim()) return cuerpo
  }
  return `Error ${status}`
}

export async function http<T>(url: string, options: RequestInit = {}): Promise<T> {
  const token = leerToken()
  const res = await fetch(`/api${url}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  })

  if (!res.ok) {
    const cuerpo = await res.text()
    // 403 sin cuerpo = Spring Security rechazó el token (inválido o vencido a las 24 h):
    // se cierra la sesión. Un 403 con mensaje es una regla de negocio
    // (p. ej. "No perteneces a este grupo") y se muestra en pantalla.
    if (res.status === 403 && token && !cuerpo.trim()) {
      localStorage.removeItem(CLAVE_TOKEN)
      localStorage.removeItem(CLAVE_USUARIO)
      window.location.assign('/login')
    }
    throw new ApiError(mensajeDeError(cuerpo, res.status), res.status)
  }
  return res.json() as Promise<T>
}
