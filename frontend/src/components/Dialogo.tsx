import { useEffect, useId, type ReactNode } from 'react'
import './Dialogo.css'

interface Props {
  titulo: string
  descripcion?: string
  onCerrar: () => void
  children: ReactNode
}

/** Ventana modal con el estilo de las tarjetas del diseño (borde, radio 18) */
export default function Dialogo({ titulo, descripcion, onCerrar, children }: Props) {
  const id = useId()

  useEffect(() => {
    const alPulsar = (e: KeyboardEvent) => e.key === 'Escape' && onCerrar()
    document.addEventListener('keydown', alPulsar)
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', alPulsar)
      document.body.style.overflow = overflow
    }
  }, [onCerrar])

  return (
    <div className="dialogo-fondo">
      {/* Pulsar fuera del diálogo lo cierra (con teclado se cierra con Escape) */}
      <button type="button" className="dialogo-velo" tabIndex={-1} aria-label="Cerrar" onClick={onCerrar} />
      <section className="dialogo" role="dialog" aria-modal="true" aria-labelledby={id}>
        <header className="dialogo-cabecera">
          <h2 id={id}>{titulo}</h2>
          {descripcion && <p>{descripcion}</p>}
        </header>
        {children}
      </section>
    </div>
  )
}
