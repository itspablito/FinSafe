import { useState, type FormEvent } from 'react'
import { transaccionService } from '../api/transaccionService'
import { useToast } from '../context/ToastContext'
import type { CategoriaFinanciera, TipoTransaccion } from '../types'
import { CATEGORIAS } from '../utils/categorias'
import Dialogo from './Dialogo'
import './DialogoMovimientoRapido.css'

interface Props {
  readonly usuarioId: number
  readonly onCerrar: () => void
  readonly onGuardado: () => void
}

const CATEGORIAS_GASTO: CategoriaFinanciera[] = [
  'ALIMENTACION',
  'TRANSPORTE',
  'VIVIENDA',
  'ENTRETENIMIENTO',
  'SALUD',
  'EDUCACION',
  'OTROS_GASTOS',
]

const CATEGORIAS_INGRESO: CategoriaFinanciera[] = [
  'SUELDO',
  'HONORARIOS',
  'RENDIMIENTOS',
  'OTROS_INGRESOS',
]

function fechaHoyLocal(): string {
  const hoy = new Date()
  const anio = hoy.getFullYear()
  const mes = String(hoy.getMonth() + 1).padStart(2, '0')
  const dia = String(hoy.getDate()).padStart(2, '0')
  return `${anio}-${mes}-${dia}`
}

export default function DialogoMovimientoRapido({ usuarioId, onCerrar, onGuardado }: Props) {
  const { mostrarToast } = useToast()
  const [tipo, setTipo] = useState<TipoTransaccion>('GASTO')
  const [valor, setValor] = useState('')
  const [descripcion, setDescripcion] = useState('')
  const [categoria, setCategoria] = useState<CategoriaFinanciera>('ALIMENTACION')
  const [fecha, setFecha] = useState(fechaHoyLocal)
  const [enviando, setEnviando] = useState(false)

  const opcionesCategoria = tipo === 'GASTO' ? CATEGORIAS_GASTO : CATEGORIAS_INGRESO

  const cambiarTipo = (nuevoTipo: TipoTransaccion) => {
    setTipo(nuevoTipo)
    setCategoria(nuevoTipo === 'GASTO' ? 'ALIMENTACION' : 'SUELDO')
  }

  const alEnviar = async (e: FormEvent) => {
    e.preventDefault()
    const monto = Number(valor)

    if (!Number.isFinite(monto) || monto <= 0) {
      mostrarToast('Ingresa un valor mayor a cero.', 'error')
      return
    }

    if (!descripcion.trim()) {
      mostrarToast('Escribe una descripción para el movimiento.', 'error')
      return
    }

    setEnviando(true)
    try {
      await transaccionService.registrar(usuarioId, {
        valor: monto,
        descripcion: descripcion.trim(),
        fecha,
        tipo,
        categoria,
      })
      mostrarToast(
        tipo === 'GASTO' ? 'Gasto registrado correctamente.' : 'Ingreso registrado correctamente.',
        'exito',
      )
      onGuardado()
      onCerrar()
    } catch (err: unknown) {
      const mensaje = err instanceof Error ? err.message : 'No se pudo registrar el movimiento.'
      mostrarToast(mensaje, 'error')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <Dialogo
      titulo="Registrar movimiento rápido"
      descripcion="Anota un gasto o ingreso sin salir del resumen."
      onCerrar={onCerrar}
    >
      <form className="form-rapido" onSubmit={alEnviar}>
        <div className="tipo-switch" role="group" aria-label="Tipo de movimiento">
          <button
            type="button"
            className={tipo === 'GASTO' ? 'activo' : ''}
            onClick={() => cambiarTipo('GASTO')}
          >
            Gasto
          </button>
          <button
            type="button"
            className={tipo === 'INGRESO' ? 'activo' : ''}
            onClick={() => cambiarTipo('INGRESO')}
          >
            Ingreso
          </button>
        </div>

        <div className="form-rapido-fila">
          <div className="form-rapido-campo">
            <label htmlFor="rapido-valor">Valor</label>
            <input
              id="rapido-valor"
              type="number"
              step="0.01"
              min="0.01"
              placeholder="Ej. 25000"
              value={valor}
              onChange={(e) => setValor(e.target.value)}
              autoFocus
              required
            />
          </div>

          <div className="form-rapido-campo">
            <label htmlFor="rapido-fecha">Fecha</label>
            <input
              id="rapido-fecha"
              type="date"
              value={fecha}
              onChange={(e) => setFecha(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="form-rapido-campo">
          <label htmlFor="rapido-descripcion">Descripción</label>
          <input
            id="rapido-descripcion"
            type="text"
            placeholder={tipo === 'GASTO' ? 'Ej. Almuerzo, pasaje...' : 'Ej. Quincena, freelance...'}
            value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)}
            required
          />
        </div>

        <div className="form-rapido-campo">
          <label htmlFor="rapido-categoria">Categoría</label>
          <select
            id="rapido-categoria"
            value={categoria}
            onChange={(e) => setCategoria(e.target.value as CategoriaFinanciera)}
          >
            {opcionesCategoria.map((cat) => (
              <option key={cat} value={cat}>
                {CATEGORIAS[cat].etiqueta}
              </option>
            ))}
          </select>
        </div>

        <div className="form-rapido-acciones">
          <button type="button" className="btn-secundario" onClick={onCerrar} disabled={enviando}>
            Cancelar
          </button>
          <button type="submit" className="btn-primario-rapido" disabled={enviando}>
            {enviando ? 'Guardando...' : 'Guardar movimiento'}
          </button>
        </div>
      </form>
    </Dialogo>
  )
}