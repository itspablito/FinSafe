import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import MainLayout from '../layouts/MainLayout'
import Login from '../pages/Login'
import Registro from '../pages/Registro'
import Dashboard from '../pages/Dashboard'
import MisGrupos from '../pages/grupos/MisGrupos'
import DetalleGrupo from '../pages/grupos/DetalleGrupo'
import InvitarGrupo from '../pages/grupos/InvitarGrupo'
import NuevoMovimiento from '../pages/NuevoMovimiento'
import Transacciones from '../pages/Transacciones'
import Perfil from '../pages/Perfil'

function RutaProtegida() {
  const { usuario } = useAuth()
  return usuario ? <Outlet /> : <Navigate to="/login" replace />
}

export default function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/registro" element={<Registro />} />
        <Route element={<RutaProtegida />}>
          <Route element={<MainLayout />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/transacciones" element={<Transacciones />} />
            <Route path="/transacciones/nuevo" element={<NuevoMovimiento />} />
            <Route path="/presupuestos" element={<MisGrupos />} />
            <Route path="/presupuestos/unirse/:codigo" element={<MisGrupos />} />
            <Route path="/presupuestos/:grupoId" element={<DetalleGrupo seccion="gastos" />} />
            <Route
              path="/presupuestos/:grupoId/liquidacion"
              element={<DetalleGrupo seccion="liquidacion" />}
            />
            <Route path="/presupuestos/:grupoId/invitar" element={<InvitarGrupo />} />
            <Route path="/perfil" element={<Perfil />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}