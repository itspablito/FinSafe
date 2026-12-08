import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import Icono from './Icono'
import './Selector.css'

export interface OpcionSelector<T extends string | number> {
  valor: T
  etiqueta: ReactNode
  /** Texto para buscar al teclear (por defecto, la etiqueta si es texto) */
  texto?: string
}

interface Props<T extends string | number> {
  valor: T | ''
  opciones: OpcionSelector<T>[]
  onCambiar: (valor: T) => void
  id?: string
  placeholder?: string
  /** "campo": caja de 54 px de los formularios · "mes": botón del selector de periodo */
  variante?: 'campo' | 'mes'
  invalido?: boolean
  'aria-label'?: string
}

interface Posicion {
  left: number
  width: number
  top?: number
  bottom?: number
  maxHeight: number
}

const MARGEN = 6

/**
 * Desplegable propio con el estilo del diseño (bordes redondeados, sombra suave),
 * en lugar del <select> nativo, cuyo menú no se puede estilizar. La lista se pinta
 * en un portal con posición fija para que no la recorten los diálogos.
 */
export default function Selector<T extends string | number>({
  valor,
  opciones,
  onCambiar,
  id,
  placeholder = 'Selecciona una opción',
  variante = 'campo',
  invalido,
  'aria-label': ariaLabel,
}: Props<T>) {
  const idLista = useId()
  const boton = useRef<HTMLButtonElement>(null)
  const lista = useRef<HTMLUListElement>(null)
  const busqueda = useRef({ texto: '', hasta: 0 })
  const [abierto, setAbierto] = useState(false)
  const [activo, setActivo] = useState(0)
  const [posicion, setPosicion] = useState<Posicion | null>(null)

  const indiceActual = opciones.findIndex((o) => o.valor === valor)
  const seleccionada = opciones[indiceActual]

  const abrir = () => {
    setActivo(Math.max(0, indiceActual))
    setAbierto(true)
  }

  const cerrar = (devolverFoco = true) => {
    setAbierto(false)
    if (devolverFoco) boton.current?.focus()
  }

  const elegir = (i: number) => {
    const o = opciones[i]
    if (o && o.valor !== valor) onCambiar(o.valor)
    cerrar()
  }

  // Coloca la lista bajo el botón (o encima si no cabe)
  useLayoutEffect(() => {
    if (!abierto) return
    const colocar = () => {
      const r = boton.current!.getBoundingClientRect()
      const abajo = window.innerHeight - r.bottom - MARGEN * 2
      const arriba = r.top - MARGEN * 2
      const alto = Math.min(280, opciones.length * 44 + 12)
      const haciaArriba = abajo < Math.min(alto, 180) && arriba > abajo
      setPosicion({
        left: r.left,
        width: Math.max(r.width, variante === 'mes' ? 190 : 0),
        maxHeight: Math.max(120, haciaArriba ? arriba : abajo),
        ...(haciaArriba ? { bottom: window.innerHeight - r.top + MARGEN } : { top: r.bottom + MARGEN }),
      })
    }
    colocar()
    window.addEventListener('resize', colocar)
    window.addEventListener('scroll', colocar, true)
    return () => {
      window.removeEventListener('resize', colocar)
      window.removeEventListener('scroll', colocar, true)
    }
  }, [abierto, opciones.length, variante])

  // Cerrar al pulsar fuera
  useEffect(() => {
    if (!abierto) return
    const fuera = (e: PointerEvent) => {
      const t = e.target as Node
      if (!boton.current?.contains(t) && !lista.current?.contains(t)) setAbierto(false)
    }
    document.addEventListener('pointerdown', fuera)
    return () => document.removeEventListener('pointerdown', fuera)
  }, [abierto])

  // Mantener visible la opción activa al moverse con el teclado
  useEffect(() => {
    if (abierto) lista.current?.children[activo]?.scrollIntoView({ block: 'nearest' })
  }, [abierto, activo, posicion])

  const buscar = (letra: string) => {
    const ahora = Date.now()
    const b = busqueda.current
    b.texto = ahora < b.hasta ? b.texto + letra : letra
    b.hasta = ahora + 700
    const texto = (o: OpcionSelector<T>) =>
      (o.texto ?? (typeof o.etiqueta === 'string' ? o.etiqueta : String(o.valor))).toLowerCase()
    const desde = abierto ? activo : Math.max(0, indiceActual)
    const orden = opciones.map((_, i) => (desde + (b.texto.length === 1 ? 1 : 0) + i) % opciones.length)
    const i = orden.find((j) => texto(opciones[j]).startsWith(b.texto))
    if (i === undefined) return
    if (abierto) setActivo(i)
    else if (opciones[i].valor !== valor) onCambiar(opciones[i].valor)
  }

  const alPulsar = (e: KeyboardEvent) => {
    const ultimo = opciones.length - 1
    switch (e.key) {
      case 'ArrowDown':
      case 'ArrowUp':
        e.preventDefault()
        if (!abierto) return abrir()
        setActivo((a) => (e.key === 'ArrowDown' ? Math.min(ultimo, a + 1) : Math.max(0, a - 1)))
        return
      case 'Home':
      case 'End':
        if (!abierto) return
        e.preventDefault()
        setActivo(e.key === 'Home' ? 0 : ultimo)
        return
      case 'Enter':
      case ' ':
        e.preventDefault()
        if (abierto) elegir(activo)
        else abrir()
        return
      case 'Escape':
        if (!abierto) return
        // Que no cierre también el diálogo que contiene el selector
        e.preventDefault()
        e.stopPropagation()
        cerrar()
        return
      case 'Tab':
        if (abierto) cerrar(false)
        return
      default:
        if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) buscar(e.key.toLowerCase())
    }
  }

  return (
    <div className={`selector selector--${variante}${abierto ? ' selector--abierto' : ''}`}>
      <button
        ref={boton}
        id={id}
        type="button"
        className="selector-boton"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={abierto}
        aria-controls={abierto ? idLista : undefined}
        aria-activedescendant={abierto ? `${idLista}-${activo}` : undefined}
        aria-invalid={invalido ? true : undefined}
        aria-label={ariaLabel}
        onClick={() => (abierto ? cerrar() : abrir())}
        onKeyDown={alPulsar}
      >
        <span className={seleccionada ? 'selector-valor' : 'selector-valor selector-valor--vacio'}>
          {seleccionada ? seleccionada.etiqueta : placeholder}
        </span>
        <span className="selector-flecha" aria-hidden="true">
          <Icono nombre="down" tamano={variante === 'mes' ? 19 : 20} />
        </span>
      </button>

      {abierto &&
        posicion &&
        createPortal(
          <ul
            ref={lista}
            id={idLista}
            className="selector-lista"
            role="listbox"
            tabIndex={-1}
            style={posicion}
            onMouseDown={(e) => e.preventDefault()}
          >
            {opciones.map((o, i) => (
              <li
                key={String(o.valor)}
                id={`${idLista}-${i}`}
                role="option"
                aria-selected={o.valor === valor}
                className={[
                  'selector-opcion',
                  i === activo && 'selector-opcion--activa',
                  o.valor === valor && 'selector-opcion--elegida',
                ]
                  .filter(Boolean)
                  .join(' ')}
                onMouseEnter={() => setActivo(i)}
                onClick={() => elegir(i)}
              >
                <span>{o.etiqueta}</span>
                {o.valor === valor && <Icono nombre="check" tamano={16} />}
              </li>
            ))}
          </ul>,
          document.body,
        )}
    </div>
  )
}
