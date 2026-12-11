import { describe, expect, it } from 'vitest'
import type { LoginRespuesta } from '../types'
import { leerUsuarioGuardado, limpiarTexto, sesionSegura, tokenSeguro, tokenValido, usuarioSeguro } from './sesion'

const JWT = 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJhbmFAY29ycmVvLmNvbSJ9.c2lnbmF0dXJhLWRlLXBydWViYQ'
const respuesta = (r: Partial<LoginRespuesta> = {}): LoginRespuesta => ({
  mensaje: 'ok',
  token: JWT,
  usuarioId: 7,
  nombre: 'Ana García',
  ...r,
})

describe('tokenSeguro', () => {
  it('devuelve el mismo JWT reconstruido', () => {
    expect(tokenSeguro(JWT)).toBe(JWT)
  })
  it('rechaza lo que no es un JWT', () => {
    expect(tokenSeguro(undefined)).toBeNull()
    expect(tokenSeguro('<script>.b.c')).toBeNull()
    expect(tokenSeguro(`${JWT}\n`)).toBeNull()
  })
})

describe('tokenValido', () => {
  it('acepta un JWT de tres partes base64url', () => {
    expect(tokenValido(JWT)).toBe(true)
  })

  it('rechaza lo que no tiene forma de JWT', () => {
    expect(tokenValido(undefined)).toBe(false)
    expect(tokenValido(42)).toBe(false)
    expect(tokenValido('')).toBe(false)
    expect(tokenValido('solo.dos')).toBe(false)
    expect(tokenValido('a.b.c.d')).toBe(false)
    expect(tokenValido('<script>.b.c')).toBe(false)
    expect(tokenValido(`${JWT} `)).toBe(false)
  })

  it('rechaza tokens desmesurados', () => {
    expect(tokenValido(`${'a'.repeat(5000)}.b.c`)).toBe(false)
  })
})

describe('limpiarTexto', () => {
  it('quita caracteres de control y < >, y recorta espacios', () => {
    expect(limpiarTexto('  Ana\u0000 <b>García</b>\n ')).toBe('Ana bGarcía/b')
    expect(limpiarTexto('Peña\u007f')).toBe('Peña')
  })

  it('limita el largo y devuelve vacío si no es texto', () => {
    expect(limpiarTexto('x'.repeat(500))).toHaveLength(120)
    expect(limpiarTexto('abcdef', 3)).toBe('abc')
    expect(limpiarTexto(null)).toBe('')
    expect(limpiarTexto({ nombre: 'Ana' })).toBe('')
  })
})

describe('usuarioSeguro', () => {
  it('devuelve el usuario con los datos limpios', () => {
    expect(usuarioSeguro({ id: '3', nombre: ' Luis ', correoElectronico: ' luis@correo.com ' })).toEqual({
      id: 3,
      nombre: 'Luis',
      correoElectronico: 'luis@correo.com',
    })
  })

  it('rechaza id o correo inválidos', () => {
    expect(usuarioSeguro(null)).toBeNull()
    expect(usuarioSeguro('ana')).toBeNull()
    expect(usuarioSeguro({ id: 0, nombre: 'Ana', correoElectronico: 'ana@correo.com' })).toBeNull()
    expect(usuarioSeguro({ id: 1.5, nombre: 'Ana', correoElectronico: 'ana@correo.com' })).toBeNull()
    expect(usuarioSeguro({ id: 'x', nombre: 'Ana', correoElectronico: 'ana@correo.com' })).toBeNull()
    expect(usuarioSeguro({ id: 1, nombre: 'Ana', correoElectronico: 'ana@correo' })).toBeNull()
    expect(usuarioSeguro({ id: 1, nombre: 'Ana' })).toBeNull()
  })
})

describe('sesionSegura', () => {
  it('arma el token y el usuario a guardar', () => {
    expect(sesionSegura(respuesta(), 'ana@correo.com')).toEqual({
      token: JWT,
      usuario: { id: 7, nombre: 'Ana García', correoElectronico: 'ana@correo.com' },
    })
  })

  it('rechaza un backend sin JWT, sin id o un correo inválido', () => {
    expect(sesionSegura(respuesta({ token: '' }), 'ana@correo.com')).toBeNull()
    expect(sesionSegura(respuesta({ token: 'no-es-jwt' }), 'ana@correo.com')).toBeNull()
    expect(sesionSegura(respuesta({ usuarioId: undefined as unknown as number }), 'ana@correo.com')).toBeNull()
    expect(sesionSegura(respuesta(), 'ana')).toBeNull()
  })
})

describe('leerUsuarioGuardado', () => {
  const guardado = JSON.stringify({ id: 7, nombre: 'Ana', correoElectronico: 'ana@correo.com' })

  it('devuelve el usuario si el token y el JSON son válidos', () => {
    expect(leerUsuarioGuardado(JWT, guardado)).toEqual({ id: 7, nombre: 'Ana', correoElectronico: 'ana@correo.com' })
  })

  it('devuelve null sin token, con token alterado o con JSON corrupto o incompleto', () => {
    expect(leerUsuarioGuardado(null, guardado)).toBeNull()
    expect(leerUsuarioGuardado('basura', guardado)).toBeNull()
    expect(leerUsuarioGuardado(JWT, null)).toBeNull()
    expect(leerUsuarioGuardado(JWT, '{roto')).toBeNull()
    expect(leerUsuarioGuardado(JWT, 'null')).toBeNull()
    expect(leerUsuarioGuardado(JWT, JSON.stringify({ nombre: 'Ana' }))).toBeNull()
  })
})
