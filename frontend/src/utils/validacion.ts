/**
 * "usuario@dominio.ext": una sola @, sin espacios, algo antes de la @ y un punto
 * con texto a ambos lados en el dominio. Se valida sin expresión regular para no
 * exponerse a retrocesos exponenciales con textos largos (regla S8786 de Sonar).
 */
export function esCorreo(texto: string) {
  const arroba = texto.indexOf('@')
  if (arroba < 1 || arroba !== texto.lastIndexOf('@') || /\s/.test(texto)) return false
  return texto.slice(arroba + 2, -1).includes('.')
}

export function validarCorreo(correo: string) {
  if (!correo.trim()) return 'Escribe tu correo electrónico.'
  if (!esCorreo(correo.trim())) return 'Escribe un correo válido.'
}

/** Regla del diseño: al menos 8 caracteres, con letras y números */
export function validarContrasenaNueva(password: string) {
  if (!password) return 'Crea una contraseña.'
  if (password.length < 8 || !/[A-Za-zÀ-ÿ]/.test(password) || !/\d/.test(password)) {
    return 'Usa al menos 8 caracteres, letras y números.'
  }
}
