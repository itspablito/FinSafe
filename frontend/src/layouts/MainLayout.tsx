import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function MainLayout() {
  const { usuario, cerrarSesion } = useAuth()
  const navigate = useNavigate()

  const salir = () => {
    cerrarSesion()
    navigate('/login')
  }

  return (
    <div>
      <nav style={{ display: 'flex', gap: '1rem', padding: '1rem', alignItems: 'center' }}>
        <strong>FinSafe</strong>
        <NavLink to="/">Inicio</NavLink>
        <NavLink to="/presupuestos">Presupuestos</NavLink>
        <NavLink to="/transacciones">Transacciones</NavLink>
        <NavLink to="/perfil">Perfil</NavLink>
        <span style={{ marginLeft: 'auto' }}>{usuario?.nombre}</span>
        <button onClick={salir}>Cerrar sesión</button>
      </nav>
      <main style={{ padding: '1rem' }}>
        <Outlet />
      </main>
    </div>
  )
}