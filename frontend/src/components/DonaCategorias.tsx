export interface SegmentoDona {
  etiqueta: string
  valor: number
  color: string
}

interface Props {
  segmentos: SegmentoDona[]
  centroTitulo: string
  centroSubtitulo: string
}

const RADIO = 52
const GROSOR = 16
const CIRCUNFERENCIA = 2 * Math.PI * RADIO
const HUECO = 2

export default function DonaCategorias({ segmentos, centroTitulo, centroSubtitulo }: Props) {
  const total = segmentos.reduce((suma, s) => suma + s.valor, 0)

  return (
    <div className="dona">
      <svg viewBox="0 0 120 120" role="img" aria-label="Distribución de gastos por categoría">
        <circle cx="60" cy="60" r={RADIO} fill="none" stroke="#f6f8fb" strokeWidth={GROSOR} />
        {segmentos.map((s, i) => {
          const antes = segmentos.slice(0, i).reduce((suma, x) => suma + x.valor, 0)
          const largo = (s.valor / total) * CIRCUNFERENCIA
          const trazo = Math.max(largo - HUECO, 0)
          return (
            <circle
              key={s.etiqueta}
              cx="60"
              cy="60"
              r={RADIO}
              fill="none"
              stroke={s.color}
              strokeWidth={GROSOR}
              strokeDasharray={`${trazo} ${CIRCUNFERENCIA - trazo}`}
              strokeDashoffset={-(antes / total) * CIRCUNFERENCIA}
              transform="rotate(-90 60 60)"
            />
          )
        })}
      </svg>
      <div className="dona-centro">
        <strong>{centroTitulo}</strong>
        <span>{centroSubtitulo}</span>
      </div>
    </div>
  )
}