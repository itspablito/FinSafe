import { useId, useState, type FormEvent } from 'react'
import { grupoService } from '../../api/grupoService'
import CampoFormulario from '../../components/CampoFormulario'
import Dialogo from '../../components/Dialogo'
import Icono from '../../components/Icono'
import { useAuth } from '../../context/AuthContext'
import type { DeudaSimplificada, Grupo } from '../../types'
import { formatearMoneda, hoyIso } from '../../utils/formato'
import { nombreCorto, primerNombre } from '../../utils/grupos'
import { leerMonto } from '../../utils/validacion'

interface Props {
  grupo: Grupo
  deudas: DeudaSimplificada[]
  onCerrar: () => void
  onGuardado: () => void
}

/**
 * El backend no tiene un endpoint de pagos: un pago de A a B se registra como un
 * gasto que paga A y que se asigna entero a B (montos exactos). Así el saldo de A
 * sube y el de B baja exactamente ese importe, y la liquidación se recalcula sola.
 */
export default function DialogoPago({ grupo, deudas, onCerrar, onGuardado }: Props) {
  const { usuario } = useAuth()
  const yo = usuario!.id
  const idDeuda = useId()
  // Primero las deudas en las que participa el usuario
  const opciones = [...deudas].sort(
    (a, b) => Number(b.deudorId === yo || b.acreedorId === yo) - Number(a.deudorId === yo || a.acreedorId === yo),
  )
  const [indice, setIndice] = useState(0)
  const [importe, setImporte] = useState(() => (opciones[0] ? formatearMoneda(opciones[0].monto) : ''))
  const [error, setError] = useState<string>()
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  const deuda = opciones[indice]
  const etiqueta = (d: DeudaSimplificada) =>
    `${nombreCorto({ id: d.deudorId, nombre: d.nombreDeudor }, yo)} → ${nombreCorto(
      { id: d.acreedorId, nombre: d.nombreAcreedor },
      yo,
    )} · ${formatearMoneda(d.monto)}`

  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    const monto = leerMonto(importe)
    if (monto === null || monto <= 0) return setError('Escribe un importe mayor que cero.')
    if (monto > deuda.monto + 0.004) return setError(`No puede superar ${formatearMoneda(deuda.monto)}.`)
    setError(undefined)
    setEnviando(true)
    try {
      const m = Math.round(monto * 100) / 100
      await grupoService.registrarGasto(grupo.id, yo, {
        descripcion: `Pago: ${primerNombre(deuda.nombreDeudor)} → ${primerNombre(deuda.nombreAcreedor)}`,
        montoTotal: m,
        fecha: hoyIso(),
        pagadorId: deuda.deudorId,
        tipoDistribucion: 'MONTOS_EXACTOS',
        detalles: [{ usuarioId: deuda.acreedorId, monto: m }],
      })
      onGuardado()
    } catch (err) {
      setErrorGeneral(err instanceof Error ? err.message : 'No se pudo registrar el pago.')
      setEnviando(false)
    }
  }

  return (
    <Dialogo
      titulo="Registrar un pago"
      descripcion="Anota lo que un integrante ya le devolvió a otro."
      onCerrar={onCerrar}
    >
      <form className="dialogo-form" onSubmit={enviar} noValidate>
        {errorGeneral && (
          <p className="alerta-error" role="alert">
            {errorGeneral}
          </p>
        )}
        <div className="campo">
          <label htmlFor={idDeuda}>Pago pendiente</label>
          <div className="campo-caja campo-control">
            <select
              id={idDeuda}
              value={indice}
              onChange={(e) => {
                const i = Number(e.target.value)
                setIndice(i)
                setImporte(formatearMoneda(opciones[i].monto))
              }}
            >
              {opciones.map((d, i) => (
                <option key={`${d.deudorId}-${d.acreedorId}`} value={i}>
                  {etiqueta(d)}
                </option>
              ))}
            </select>
            <span className="campo-control-icono">
              <Icono nombre="down" tamano={20} />
            </span>
          </div>
        </div>
        <CampoFormulario
          etiqueta="Importe pagado"
          inputMode="decimal"
          value={importe}
          onChange={(e) => setImporte(e.target.value)}
          error={error}
          ayuda="Puede ser un pago parcial."
        />
        <div className="dialogo-acciones">
          <button type="button" className="boton-secundario" onClick={onCerrar}>
            Cancelar
          </button>
          <button type="submit" className="boton-primario" disabled={enviando}>
            {enviando ? 'Guardando…' : 'Registrar pago'}
          </button>
        </div>
      </form>
    </Dialogo>
  )
}
