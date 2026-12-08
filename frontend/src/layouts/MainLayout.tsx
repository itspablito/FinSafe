import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import Icono, { type NombreIcono } from '../components/Icono'
import { useAuth } from '../context/AuthContext'
import './MainLayout.css'

const ITEMS: { to: string; icono: NombreIcono; web: string; movil: string; cabecera?: string }[] = [
  { to: '/', icono: 'home', web: 'Panel principal', movil: 'Inicio' },
  { to: '/transacciones', icono: 'list', web: 'Finanzas personales', movil: 'Movimientos' },
  { to: '/presupuestos', icono: 'users', web: 'Presupuestos compartidos', movil: 'Grupos' },
  { to: '/perfil', icono: 'user', web: 'Perfil', movil: 'Perfil', cabecera: 'Mi cuenta' },
]

const claseNav = ({ isActive }: { isActive: boolean }) => (isActive ? 'nav-item activo' : 'nav-item')

export default function MainLayout() {
  const { usuario, cerrarSesion } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()

  const actual = ITEMS.find((i) => (i.to === '/' ? pathname === '/' : pathname.startsWith(i.to)))
  const titulo = actual?.cabecera ?? actual?.web ?? 'FinSafe'

  const salir = () => {
    cerrarSesion()
    navigate('/login')
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="sidebar-marca">
          <span className="logo">FinSafe</span>
          <span className="lema">TU DINERO, EN CALMA</span>
        </div>

        <nav className="sidebar-nav">
          {ITEMS.map((i) => (
            <NavLink key={i.to} to={i.to} end={i.to === '/'} className={claseNav}>
              <Icono nombre={i.icono} />
              <span>{i.web}</span>
            </NavLink>
          ))}
        </nav>

        <div className="privacidad">
          <Icono nombre="lock" tamano={18} />
          <p>
            Tus finanzas,
            <br />
            siempre a salvo.
          </p>
        </div>

        <div className="sidebar-cuenta">
          <strong>{usuario?.nombre}</strong>
          <span>{usuario?.correoElectronico}</span>
          <button className="enlace" onClick={salir}>
            Cerrar sesión
          </button>
        </div>
      </aside>

      <div className="app-area">
        <header className="app-cabecera">
          <span className="app-titulo">{titulo}</span>
          <span className="app-migas">FinSafe / {titulo}</span>
          <button className="campana" aria-label="Notificaciones">
            <Icono nombre="bell" />
          </button>
        </header>
        <main className="app-main">
          <Outlet />
        </main>
      </div>

      <nav className="nav-inferior">
        {ITEMS.map((i) => (
          <NavLink key={i.to} to={i.to} end={i.to === '/'} className={claseNav}>
            <Icono nombre={i.icono} tamano={23} />
            <span>{i.movil}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}