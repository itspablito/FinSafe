const PATRON_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function validarCorreo(correo: string) {
  if (!correo.trim()) return 'Escribe tu correo electrónico.'
  if (!PATRON_CORREO.test(correo.trim())) return 'Escribe un correo válido.'
}

/** Regla del diseño: al menos 8 caracteres, con letras y números */
export function validarContrasenaNueva(password: string) {
  if (!password) return 'Crea una contraseña.'
  if (password.length < 8 || !/[A-Za-zÀ-ÿ]/.test(password) || !/\d/.test(password)) {
    return 'Usa al menos 8 caracteres, letras y números.'
  }
}
