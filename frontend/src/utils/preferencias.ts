/**
 * Moneda principal del usuario. El backend aún no la guarda, así que vive en
 * este navegador (localStorage) y la usan los formatos de utils/formato.ts.
 */
export const MONEDAS = {
  EUR: { etiqueta: 'EUR · Euro (€)', locale: 'de-DE', decimales: 2 },
  COP: { etiqueta: 'COP · Peso colombiano ($)', locale: 'es-CO', decimales: 0 },
  USD: { etiqueta: 'USD · Dólar estadounidense ($)', locale: 'en-US', decimales: 2 },
} as const

export type CodigoMoneda = keyof typeof MONEDAS

const CLAVE = 'moneda'
const PREDETERMINADA: CodigoMoneda = 'EUR'

export function leerMoneda(): CodigoMoneda {
  try {
    const guardada = localStorage.getItem(CLAVE)
    return guardada && guardada in MONEDAS ? (guardada as CodigoMoneda) : PREDETERMINADA
  } catch {
    return PREDETERMINADA
  }
}

export function guardarMoneda(moneda: CodigoMoneda) {
  try {
    localStorage.setItem(CLAVE, moneda)
  } catch {
    // sin almacenamiento disponible: se mantiene la predeterminada
  }
}
