export class ApiError extends Error {
  status: number

  constructor(mensaje: string, status: number) {
    super(mensaje)
    this.status = status
  }
}

export async function http<T>(url: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`/api${url}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options.headers },
  })
  if (!res.ok) {
    const mensaje = await res.text() // el backend responde texto plano en los errores
    throw new ApiError(mensaje || `Error ${res.status}`, res.status)
  }
  return res.json() as Promise<T>
}