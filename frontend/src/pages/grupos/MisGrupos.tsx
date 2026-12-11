import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { grupoService } from '../../api/grupoService'
import CampoFormulario from '../../components/CampoFormulario'
import Dialogo from '../../components/Dialogo'
import EstadoVacio from '../../components/EstadoVacio'
import Icono from '../../components/Icono'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { useMisGrupos, type DatosGrupo } from '../../hooks/useGrupos'
import { claveMes, formatearMoneda, nombreMes } from '../../utils/formato'
import { gastosDelMes, iconoGrupo, textoIntegrantes } from '../../utils/grupos'
import './Grupos.css'

/** Saldo del usuario en un grupo: positivo = le deben, negativo = debe */
const miSaldo = (d: DatosGrupo, yoId: number) =>
  d.balance.saldosIndividuales.find((s) => s.usuarioId === yoId)?.balanceNeto ?? 0

function TextoSaldo({ saldo }: { saldo: number }) {
  if (saldo > 0.004) return <>Te deben {formatearMoneda(saldo)}</>
  if (saldo < -0.004) return <>Debes {formatearMoneda(-saldo)}</>
  return <>Estás al día</>
}

export default function MisGrupos() {
  const { usuario } = useAuth()
  const yo = usuario!.id
  const navigate = useNavigate()
  // /presupuestos/unirse/:codigo abre directamente el diálogo con el código del enlace
  const { codigo: codigoEnlace } = useParams()
  const { cargando, grupos, error, recargar } = useMisGrupos(yo)
  const [dialogo, setDialogo] = useState<'crear' | 'unirse' | null>(codigoEnlace ? 'unirse' : null)

  const [hoy] = useState(() => new Date())
  const clave = claveMes(hoy.getFullYear(), hoy.getMonth() + 1)
  const etiquetaMes = `${nombreMes(hoy.getMonth() + 1)} ${hoy.getFullYear()}`

  const saldos = grupos.map((d) => miSaldo(d, yo))
  const teDeben = saldos.filter((s) => s > 0).reduce((a, b) => a + b, 0)
  const debes = Math.abs(saldos.filter((s) => s < 0).reduce((a, b) => a + b, 0))

  const cerrar = () => {
    setDialogo(null)
    if (codigoEnlace) navigate('/presupuestos', { replace: true })
  }

  return (
    <div className={`grupos${cargando ? ' grupos--cargando' : ''}`}>
      <header className="grupos-cabecera">
        <div>
          <h1>Mis grupos</h1>
          <p>Compartir gastos, sin complicaciones.</p>
        </div>
        <div className="grupos-acciones">
          <button type="button" className="boton-secundario solo-web" onClick={() => setDialogo('unirse')}>
            <Icono nombre="link" tamano={19} />
            Unirme con un código
          </button>
          <button type="button" className="boton-primario solo-web" onClick={() => setDialogo('crear')}>
            <Icono nombre="plus" tamano={19} />
            Crear grupo
          </button>
          <button
            type="button"
            className="grupos-mas solo-movil"
            onClick={() => setDialogo('crear')}
            aria-label="Crear grupo"
          >
            <Icono nombre="plus" tamano={22} />
          </button>
        </div>
      </header>

      {error && (
        <p className="alerta-error" role="alert">
          {error}
        </p>
      )}

      <section className="grupos-saldos">
        <div className="grupos-saldo">
          <p>Te deben</p>
          <strong>{formatearMoneda(teDeben)}</strong>
        </div>
        <div className="grupos-saldo">
          <p>Debes</p>
          <strong>{formatearMoneda(debes)}</strong>
        </div>
      </section>

      <section>
        <div className="grupos-titulo-lista">
          <h2>Tus grupos</h2>
          <span>
            {grupos.length} activo{grupos.length === 1 ? '' : 's'}
          </span>
        </div>

        {!cargando && grupos.length === 0 && !error ? (
          <EstadoVacio
            icono={<Icono nombre="users" tamano={24} />}
            titulo="Aún no tienes grupos"
            descripcion="Crea uno para tu casa, un viaje o cualquier plan, o únete con el código que te compartan."
            textoAccion="+ Crear grupo"
            onAccion={() => setDialogo('crear')}
          />
        ) : (
          <div className="grupos-lista">
            {grupos.map((d, i) => {
              const icono = iconoGrupo(d.grupo.nombre)
              const total = gastosDelMes(d.gastos, clave).reduce((s, g) => s + g.montoTotal, 0)
              return (
                <Link key={d.grupo.id} to={`/presupuestos/${d.grupo.id}`} className="grupo-tarjeta">
                  <div className="grupo-tarjeta-cabecera">
                    <span className="grupo-tipo">
                      <Icono nombre={icono} tamano={24} />
                    </span>
                    <div className="grupo-tarjeta-nombre">
                      <h3>{d.grupo.nombre}</h3>
                      <p>
                        {textoIntegrantes(d.grupo.integrantes.length)} · {etiquetaMes}
                      </p>
                    </div>
                    <Icono nombre="chev" />
                  </div>
                  <div className="grupo-tarjeta-cuerpo">
                    <p className="grupo-tarjeta-etiqueta">
                      {icono === 'plane' ? 'Gastos del viaje' : 'Gastos del mes'}
                      <span className="solo-movil"> · {formatearMoneda(total)}</span>
                    </p>
                    <p className="grupo-tarjeta-total solo-web">{formatearMoneda(total)}</p>
                    <div className="grupo-tarjeta-pie">
                      <strong>
                        <TextoSaldo saldo={saldos[i]} />
                      </strong>
                      <span>
                        Ver grupo<span className="solo-web"> →</span>
                      </span>
                    </div>
                  </div>
                </Link>
              )
            })}
          </div>
        )}
      </section>

      <button type="button" className="boton-secundario grupos-unirse-movil" onClick={() => setDialogo('unirse')}>
        <Icono nombre="link" tamano={19} />
        Unirme con un código
      </button>

      {dialogo === 'crear' && (
        <DialogoCrear
          onCerrar={cerrar}
          onCreado={(id) => {
            recargar()
            navigate(`/presupuestos/${id}/invitar`)
          }}
        />
      )}
      {dialogo === 'unirse' && (
        <DialogoUnirse
          codigoInicial={codigoEnlace ?? ''}
          onCerrar={cerrar}
          onUnido={(id) => {
            recargar()
            navigate(`/presupuestos/${id}`, { replace: true })
          }}
        />
      )}
    </div>
  )
}

function DialogoCrear({ onCerrar, onCreado }: { onCerrar: () => void; onCreado: (id: number) => void }) {
  const { usuario } = useAuth()
  const { mostrarToast } = useToast()
  const [nombre, setNombre] = useState('')
  const [error, setError] = useState<string>()
  const [enviando, setEnviando] = useState(false)

  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    if (nombre.trim().length < 2) return setError('Ponle un nombre a tu grupo.')
    setEnviando(true)
    try {
      const grupo = await grupoService.crear(usuario!.id, nombre.trim())
      mostrarToast(`Grupo "${grupo.nombre}" creado correctamente.`, 'exito')
      onCreado(grupo.id)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo crear el grupo.')
      setEnviando(false)
    }
  }

  return (
    <Dialogo
      titulo="Crear grupo"
      descripcion="Después podrás invitar a los demás con un código."
      onCerrar={onCerrar}
    >
      <form className="dialogo-form" onSubmit={enviar} noValidate>
        <CampoFormulario
          etiqueta="Nombre del grupo"
          placeholder="Casa compartida"
          maxLength={60}
          autoFocus
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          error={error}
        />
        <div className="dialogo-acciones">
          <button type="button" className="boton-secundario" onClick={onCerrar}>
            Cancelar
          </button>
          <button type="submit" className="boton-primario" disabled={enviando}>
            {enviando ? 'Creando…' : 'Crear grupo'}
          </button>
        </div>
      </form>
    </Dialogo>
  )
}

function DialogoUnirse({
  codigoInicial,
  onCerrar,
  onUnido,
}: {
  codigoInicial: string
  onCerrar: () => void
  onUnido: (id: number) => void
}) {
  const { usuario } = useAuth()
  const { mostrarToast } = useToast()
  const [codigo, setCodigo] = useState(codigoInicial)
  const [error, setError] = useState<string>()
  const [enviando, setEnviando] = useState(false)

  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    // Se acepta "FS-7K2P", con espacios o en minúsculas
    const limpio = codigo.replace(/[^a-z0-9]/gi, '').toUpperCase()
    if (!limpio) return setError('Escribe el código de invitación.')
    setEnviando(true)
    try {
      const grupo = await grupoService.unirse(usuario!.id, limpio)
      mostrarToast(`Te uniste al grupo "${grupo.nombre}".`, 'exito')
      onUnido(grupo.id)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo unir al grupo.')
      setEnviando(false)
    }
  }

  return (
    <Dialogo
      titulo="Unirme con un código"
      descripcion="Pide el código de invitación a quien creó el grupo."
      onCerrar={onCerrar}
    >
      <form className="dialogo-form" onSubmit={enviar} noValidate>
        <CampoFormulario
          etiqueta="Código de invitación"
          placeholder="A1B2C3D4"
          autoComplete="off"
          autoCapitalize="characters"
          autoFocus
          value={codigo}
          onChange={(e) => setCodigo(e.target.value)}
          error={error}
        />
        <div className="dialogo-acciones">
          <button type="button" className="boton-secundario" onClick={onCerrar}>
            Cancelar
          </button>
          <button type="submit" className="boton-primario" disabled={enviando}>
            {enviando ? 'Uniéndote…' : 'Unirme al grupo'}
          </button>
        </div>
      </form>
    </Dialogo>
  )
}