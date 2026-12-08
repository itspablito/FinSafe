const PATRON_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function validarCorreo(correo: string) {
  if (!correo.trim()) return 'Escribe tu correo electrónico.'
  if (!PATRON_CORREO.test(correo.trim())) return 'Escribe un correo válido.'
}

/**
 * Convierte lo que escribe el usuario ("1.500,00 €", "1500.5", "$ 2,000") en número.
 * El último "." o "," con 1–2 cifras detrás se toma como separador decimal.
 */
export function leerMonto(texto: string): number | null {
  const limpio = texto.replace(/[^\d.,-]/g, '')
  if (!/\d/.test(limpio)) return null
  const m = limpio.match(/^(.*)[.,](\d{1,2})$/)
  const entero = (m ? m[1] : limpio).replace(/[.,]/g, '')
  const valor = Number(m ? `${entero}.${m[2]}` : entero)
  return Number.isFinite(valor) ? valor : null
}

/** Regla del diseño: al menos 8 caracteres, con letras y números */
export function validarContrasenaNueva(password: string) {
  if (!password) return 'Crea una contraseña.'
  if (password.length < 8 || !/[A-Za-zÀ-ÿ]/.test(password) || !/\d/.test(password)) {
    return 'Usa al menos 8 caracteres, letras y números.'
  }
}
