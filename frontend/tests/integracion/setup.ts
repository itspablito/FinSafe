// Entorno mínimo de navegador para usar el código real de src/api desde Node.

// URL del frontend (servidor de Vite). Las llamadas /api/* pasan por su proxy al backend.
export const URL_FRONTEND = process.env.FINSAFE_URL ?? 'http://localhost:5173'

class AlmacenEnMemoria implements Storage {
  private datos = new Map<string, string>()
  get length() {
    return this.datos.size
  }
  clear() {
    this.datos.clear()
  }
  getItem(clave: string) {
    return this.datos.get(clave) ?? null
  }
  key(i: number) {
    return [...this.datos.keys()][i] ?? null
  }
  removeItem(clave: string) {
    this.datos.delete(clave)
  }
  setItem(clave: string, valor: string) {
    this.datos.set(clave, String(valor))
  }
}

// Redirecciones que el cliente HTTP pide al navegador (por ejemplo, a /login)
export const redirecciones: string[] = []

Object.defineProperty(globalThis, 'localStorage', { value: new AlmacenEnMemoria(), configurable: true })
Object.defineProperty(globalThis, 'window', {
  value: { location: { assign: (ruta: string) => redirecciones.push(ruta) } },
  configurable: true,
})

// En el navegador fetch('/api/...') es relativo a la página; aquí se completa con la URL del frontend.
const fetchOriginal = globalThis.fetch
globalThis.fetch = (entrada: RequestInfo | URL, opciones?: RequestInit) =>
  fetchOriginal(
    typeof entrada === 'string' && entrada.startsWith('/') ? URL_FRONTEND + entrada : entrada,
    opciones,
  )
