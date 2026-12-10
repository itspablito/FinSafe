import { describe, expect, it } from 'vitest'
import { esCorreo, validarContrasenaNueva, validarCorreo } from './validacion'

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

describe('esCorreo', () => {
  it('acepta correos con un punto en el dominio', () => {
    expect(esCorreo('a@b.c')).toBe(true)
    expect(esCorreo('ana.garcia@correo.com.co')).toBe(true)
    expect(esCorreo('x@a.b.')).toBe(true)
  })

  it('rechaza los mismos casos que la expresión anterior', () => {
    expect(esCorreo('@correo.com')).toBe(false)
    expect(esCorreo('ana@@correo.com')).toBe(false)
    expect(esCorreo('ana@co@rreo.com')).toBe(false)
    expect(esCorreo('ana@.com')).toBe(false)
    expect(esCorreo('ana@correo.')).toBe(false)
    expect(esCorreo('ana@correo')).toBe(false)
    expect(esCorreo('ana@cor reo.com')).toBe(false)
    expect(esCorreo('ana\t@correo.com')).toBe(false)
  })

  it('responde rápido con textos largos y maliciosos', () => {
    const inicio = performance.now()
    expect(esCorreo(`${'a@'.repeat(50000)}`)).toBe(false)
    expect(esCorreo(`a@${'.'.repeat(100000)}`)).toBe(true)
    expect(performance.now() - inicio).toBeLessThan(200)
  })
})
