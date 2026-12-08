import type { ChangeEvent } from 'react'
import { leerMoneda, MONEDAS, type CodigoMoneda } from './preferencias'

/**
 * Campos de importe con separador de miles en vivo: al teclear "100000" se ve
 * "100.000" (o "100,000" en dólares). Los separadores salen de la moneda principal.
 */

interface Separadores {
  miles: string
  decimal: string
  decimales: number
}

const cache = new Map<CodigoMoneda, Separadores>()

export function separadores(moneda: CodigoMoneda = leerMoneda()): Separadores {
  let s = cache.get(moneda)
  if (!s) {
    const { locale, decimales } = MONEDAS[moneda]
    const partes = new Intl.NumberFormat(locale, { useGrouping: true }).formatToParts(12345.6)
    s = {
      miles: partes.find((p) => p.type === 'group')?.value ?? '.',
      decimal: partes.find((p) => p.type === 'decimal')?.value ?? ',',
      decimales,
    }
    cache.set(moneda, s)
  }
  return s
}

/** "1250000" → "1.250.000" (en bloques de 3 desde la derecha, sin expresiones regulares costosas) */
function agrupar(entero: string, miles: string) {
  const bloques: string[] = []
  for (let fin = entero.length; fin > 0; fin -= 3) bloques.unshift(entero.slice(Math.max(0, fin - 3), fin))
  return bloques.join(miles)
}

/** Número → texto del campo ("1.500", "1.500,50"), sin símbolo de moneda */
export function importeATexto(valor: number, moneda: CodigoMoneda = leerMoneda()) {
  const { miles, decimal, decimales } = separadores(moneda)
  const fijo = valor.toFixed(decimales)
  const [entero, fraccion] = fijo.split('.')
  const conDecimales = fraccion && Number(fraccion) !== 0
  return agrupar(entero, miles) + (conDecimales ? decimal + fraccion : '')
}

/** Da formato a lo que se está tecleando y dice dónde debe quedar el cursor */
export function formatearEntrada(texto: string, cursor: number, moneda: CodigoMoneda = leerMoneda()) {
  const { miles, decimal, decimales } = separadores(moneda)
  let crudo = texto
  // Si se pulsa "." o "," al final (y no hay decimales aún) se entiende como coma decimal
  if (decimales > 0 && !crudo.includes(decimal) && /[.,]$/.test(crudo) && cursor === crudo.length) {
    crudo = crudo.slice(0, -1) + decimal
  }

  const posDecimal = decimales > 0 ? crudo.indexOf(decimal) : -1
  const parteEntera = posDecimal >= 0 ? crudo.slice(0, posDecimal) : crudo
  const parteDecimal = posDecimal >= 0 ? crudo.slice(posDecimal + 1) : ''

  // Cifras que había antes del cursor (para devolverlo a su sitio tras agrupar)
  const antes = crudo.slice(0, cursor)
  let cifrasAntes = antes.replace(/\D/g, '').length
  const cursorEnDecimales = posDecimal >= 0 && cursor > posDecimal

  let entero = parteEntera.replace(/\D/g, '')
  const sinCeros = entero.replace(/^0+(?=\d)/, '')
  cifrasAntes -= Math.min(cifrasAntes, entero.length - sinCeros.length)
  entero = sinCeros
  const fraccion = parteDecimal.replace(/\D/g, '').slice(0, decimales)

  if (posDecimal >= 0 && !entero) {
    entero = '0'
    cifrasAntes += 1
  }

  const resultado = agrupar(entero, miles) + (posDecimal >= 0 ? decimal + fraccion : '')

  // Recolocar el cursor tras la misma cantidad de cifras
  let nuevo = 0
  let vistas = 0
  while (nuevo < resultado.length && vistas < cifrasAntes) {
    if (/\d/.test(resultado[nuevo])) vistas++
    nuevo++
  }
  if (cursorEnDecimales && nuevo <= resultado.indexOf(decimal)) nuevo = resultado.indexOf(decimal) + 1

  return { texto: resultado, cursor: Math.min(nuevo, resultado.length) }
}

/** Texto pegado → número: el último "." o "," con 1–2 cifras detrás es el decimal */
function leerPegado(texto: string): number | null {
  const limpio = texto.replace(/[^\d.,]/g, '')
  if (!/\d/.test(limpio)) return null
  const m = limpio.match(/^(.*)[.,](\d{1,2})$/)
  const entero = (m ? m[1] : limpio).replace(/[.,]/g, '')
  const valor = Number(m ? `${entero || 0}.${m[2]}` : entero)
  return Number.isFinite(valor) ? valor : null
}

/**
 * onChange para un <input> de importe controlado. Borrar un separador de miles con
 * la tecla de retroceso borra la cifra de antes (si no, el punto volvería a aparecer).
 */
export function alTeclearImporte(anterior: string, guardar: (texto: string) => void, moneda?: CodigoMoneda) {
  return (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.target
    let texto = input.value
    let cursor = input.selectionStart ?? texto.length
    const tipo = (e.nativeEvent as InputEvent).inputType
    const cifras = (t: string) => t.replace(/\D/g, '').length
    const soloSeparador =
      texto.length === anterior.length - 1 && cifras(texto) === cifras(anterior) && anterior[cursor] === separadores(moneda).miles
    if (soloSeparador && tipo === 'deleteContentBackward' && cursor > 0) {
      texto = texto.slice(0, cursor - 1) + texto.slice(cursor)
      cursor -= 1
    } else if (soloSeparador && tipo === 'deleteContentForward') {
      texto = texto.slice(0, cursor) + texto.slice(cursor + 1)
    }
    const data = (e.nativeEvent as InputEvent).data
    const pegado = tipo === 'insertFromPaste' || tipo === 'insertFromDrop' || (data?.length ?? 0) > 1
    if (pegado && (data ? texto === data : !anterior)) {
      // Valor pegado en el campo entero ("1500.50", "1,500", "$ 2.000,75"): se interpreta como número
      const valor = leerPegado(texto)
      texto = valor === null ? '' : importeATexto(valor, moneda)
      cursor = texto.length
    }
    const r = formatearEntrada(texto, cursor, moneda)
    // Se escribe ya en el DOM con el cursor en su sitio: al renderizar, React ve el
    // mismo valor y no lo toca (así no salta al final ni se desordena al teclear rápido)
    input.value = r.texto
    if (document.activeElement === input) input.setSelectionRange(r.cursor, r.cursor)
    guardar(r.texto)
  }
}

/** Texto del campo → número, con los separadores de la moneda (null si está vacío) */
export function leerImporte(texto: string, moneda: CodigoMoneda = leerMoneda()): number | null {
  const { miles, decimal } = separadores(moneda)
  const limpio = texto.split(miles).join('').replace(decimal, '.').replace(/[^\d.]/g, '')
  if (!/\d/.test(limpio)) return null
  const valor = Number(limpio)
  return Number.isFinite(valor) ? valor : null
}
