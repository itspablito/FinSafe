import { useMemo, useState } from 'react'
import type { Transaccion } from '../types'
import { claveMes, nombreMes } from '../utils/formato'
import { exportarCsv, ultimosMeses, type Periodo } from '../utils/resumen'
import Icono from './Icono'

interface Props {
  periodo: Periodo
  onCambiar: (p: Periodo) => void
  movimientos: Transaccion[]
}

/** Selector de mes + exportación PDF / CSV (cabecera del panel y de movimientos) */
export default function AccionesPeriodo({ periodo, onCambiar, movimientos }: Props) {
  const [hoy] = useState(() => new Date())
  const opciones = useMemo(() => ultimosMeses(hoy), [hoy])

  return (
    <div className="dash-acciones">
      <label className="boton-contorno selector-mes">
        <select
          value={`${periodo.anio}-${periodo.mes}`}
          onChange={(e) => {
            const [anio, mes] = e.target.value.split('-').map(Number)
            onCambiar({ anio, mes })
          }}
          aria-label="Mes a consultar"
        >
          {opciones.map((o) => (
            <option key={`${o.anio}-${o.mes}`} value={`${o.anio}-${o.mes}`}>
              {nombreMes(o.mes)} {o.anio}
            </option>
          ))}
        </select>
        <span className="icono-select">
          <Icono nombre="down" tamano={19} />
        </span>
      </label>
      <button className="boton-contorno" onClick={() => window.print()}>
        <Icono nombre="download" tamano={14} /> PDF
      </button>
      <button
        className="boton-contorno"
        onClick={() => exportarCsv(movimientos, `finsafe-${claveMes(periodo.anio, periodo.mes)}.csv`)}
      >
        <Icono nombre="download" tamano={14} /> CSV
      </button>
    </div>
  )
}
