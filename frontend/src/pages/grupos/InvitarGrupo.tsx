import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Icono from '../../components/Icono'
import { useAuth } from '../../context/AuthContext'
import { useGrupo } from '../../hooks/useGrupos'
import { claveMes } from '../../utils/formato'
import { codigoLegible, gastosDelMes } from '../../utils/grupos'
import PanelLiquidacion from './PanelLiquidacion'
import './Grupos.css'

async function copiar(texto: string) {
  try {
    await navigator.clipboard.writeText(texto)
    return true
  } catch {
    return false
  }
}

export default function InvitarGrupo() {
  const { usuario } = useAuth()
  const yo = usuario!.id
  const grupoId = Number(useParams().grupoId)
  const { datos, error } = useGrupo(grupoId, yo)
  const [aviso, setAviso] = useState<string | null>(null)
  const [hoy] = useState(() => new Date())

  if (!datos) {
    return (
      <div className="grupos grupos--cargando">
        <Link to={`/presupuestos/${grupoId}`} className="grupos-volver" aria-label="Volver al grupo">
          <Icono nombre="left" tamano={22} />
        </Link>
        {error ? (
          <p className="alerta-error" role="alert">
            {error}
          </p>
        ) : (
          <p className="grupos-cargando-texto">Cargando grupo…</p>
        )}
      </div>
    )
  }

  const { grupo, gastos } = datos
  const codigo = grupo.codigoInvitacion
  const enlace = `${window.location.origin}/presupuestos/unirse/${codigo}`
  const enlaceVisible = enlace.replace(/^https?:\/\//, '')
  const totalMes = gastosDelMes(gastos, claveMes(hoy.getFullYear(), hoy.getMonth() + 1)).reduce(
    (s, g) => s + g.montoTotal,
    0,
  )

  const avisar = (texto: string) => {
    setAviso(texto)
    window.setTimeout(() => setAviso(null), 2500)
  }

  const copiarCodigo = async () =>
    avisar((await copiar(codigo)) ? 'Código copiado.' : `Tu código es ${codigo}.`)
  const copiarEnlace = async () =>
    avisar((await copiar(enlace)) ? 'Enlace copiado.' : 'No se pudo copiar el enlace.')

  const compartir = async () => {
    const texto = `Únete a "${grupo.nombre}" en FinSafe con el código ${codigo}`
    if (navigator.share) {
      try {
        await navigator.share({ title: 'FinSafe', text: texto, url: enlace })
      } catch {
        // el usuario cerró el menú de compartir
      }
    } else {
      avisar((await copiar(`${texto}: ${enlace}`)) ? 'Invitación copiada.' : 'No se pudo copiar la invitación.')
    }
  }

  return (
    <div className="grupos invitar">
      <Link to={`/presupuestos/${grupo.id}`} className="grupos-volver" aria-label="Volver al grupo">
        <Icono nombre="left" tamano={22} />
      </Link>

      <header className="grupos-cabecera">
        <div>
          <h1>Mejor en compañía</h1>
          <p>Invita a tu grupo {grupo.nombre}.</p>
        </div>
        <div className="grupos-acciones solo-web">
          <Link to={`/presupuestos/${grupo.id}`} className="boton-secundario">
            <Icono nombre="left" tamano={19} />
            Volver al grupo
          </Link>
        </div>
      </header>

      <div className="detalle-cuerpo">
        <article className="detalle-tarjeta invitar-tarjeta">
          <div className="invitar-codigo">
            <span className="invitar-icono">
              <Icono nombre="users" tamano={24} />
            </span>
            <p>Tu código de invitación</p>
            <strong>{codigoLegible(codigo)}</strong>
            <button type="button" className="invitar-copiar" onClick={copiarCodigo}>
              <Icono nombre="copy" tamano={19} />
              Copiar código
            </button>
          </div>

          <h2 className="invitar-subtitulo">O comparte el enlace</h2>
          <div className="invitar-enlace">
            <span>{enlaceVisible}</span>
            <button type="button" onClick={copiarEnlace} aria-label="Copiar enlace">
              <Icono nombre="copy" />
            </button>
          </div>

          <div className="invitar-compartir">
            <p className="invitar-aviso" role="status">
              {aviso}
            </p>
            <button type="button" className="boton-primario" onClick={compartir}>
              <Icono nombre="link" tamano={19} />
              Compartir invitación
            </button>
          </div>

          <div className="invitar-privacidad">
            <Icono nombre="lock" tamano={20} />
            <div>
              <p className="invitar-privacidad-titulo">Solo entra quien tenga el código.</p>
              <p>Tus finanzas personales nunca se comparten con los integrantes del grupo.</p>
            </div>
          </div>
        </article>

        <PanelLiquidacion datos={datos} yoId={yo} totalMes={totalMes} />
      </div>
    </div>
  )
}
