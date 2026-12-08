import { useMemo, useState } from 'react'
import type { Transaccion } from '../types'
import { claveMes, nombreMes } from '../utils/formato'
import { exportarCsv, ultimosMeses, type Periodo } from '../utils/resumen'
import Icono from './Icono'
import Selector from './Selector'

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
      <div className="selector-mes">
        <Selector
          variante="mes"
          aria-label="Mes a consultar"
          valor={`${periodo.anio}-${periodo.mes}`}
          opciones={opciones.map((o) => ({
            valor: `${o.anio}-${o.mes}`,
            etiqueta: `${nombreMes(o.mes)} ${o.anio}`,
          }))}
          onCambiar={(v) => {
            const [anio, mes] = v.split('-').map(Number)
            onCambiar({ anio, mes })
          }}
        />
      </div>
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
