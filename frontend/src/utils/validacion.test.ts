import { describe, expect, it } from 'vitest'
import { validarContrasenaNueva, validarCorreo } from './validacion'

describe('validarCorreo', () => {
  it('pide el correo si está vacío', () => {
    expect(validarCorreo('   ')).toBe('Escribe tu correo electrónico.')
  })

  it('rechaza correos mal formados', () => {
    expect(validarCorreo('ana@correo')).toBe('Escribe un correo válido.')
    expect(validarCorreo('ana correo.com')).toBe('Escribe un correo válido.')
  })

  it('acepta un correo válido aunque tenga espacios alrededor', () => {
    expect(validarCorreo(' ana@correo.com ')).toBeUndefined()
  })
})

describe('validarContrasenaNueva', () => {
  it('pide una contraseña si está vacía', () => {
    expect(validarContrasenaNueva('')).toBe('Crea una contraseña.')
  })

  it('exige 8 caracteres con letras y números', () => {
    const regla = 'Usa al menos 8 caracteres, letras y números.'
    expect(validarContrasenaNueva('abc123')).toBe(regla)
    expect(validarContrasenaNueva('solamenteletras')).toBe(regla)
    expect(validarContrasenaNueva('12345678')).toBe(regla)
  })

  it('acepta una contraseña que cumple la regla', () => {
    expect(validarContrasenaNueva('segura2026')).toBeUndefined()
  })
})
