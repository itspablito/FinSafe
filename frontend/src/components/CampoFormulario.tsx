import { useId, useState, type InputHTMLAttributes } from 'react'
import Icono from './Icono'
import './CampoFormulario.css'

interface Props extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> {
  etiqueta: string
  error?: string
  ayuda?: string
}

/** Etiqueta + caja de texto del diseño. Si es contraseña, añade el ojo para mostrarla. */
export default function CampoFormulario({ etiqueta, error, ayuda, type = 'text', ...input }: Props) {
  const id = useId()
  const [visible, setVisible] = useState(false)
  const esContrasena = type === 'password'
  const idDescripcion = error || ayuda ? `${id}-desc` : undefined

  return (
    <div className={error ? 'campo campo--error' : 'campo'}>
      <label htmlFor={id}>{etiqueta}</label>
      <div className="campo-caja">
        <input
          id={id}
          type={esContrasena && visible ? 'text' : type}
          aria-invalid={error ? true : undefined}
          aria-describedby={idDescripcion}
          {...input}
        />
        {esContrasena && (
          <button
            type="button"
            className="campo-ojo"
            onClick={() => setVisible((v) => !v)}
            aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            aria-pressed={visible}
          >
            <Icono nombre={visible ? 'eye-off' : 'eye'} />
          </button>
        )}
      </div>
      {(error || ayuda) && (
        <p id={idDescripcion} className="campo-nota">
          {error ?? ayuda}
        </p>
      )}
    </div>
  )
}
