import { http } from './http'
import type {
  ActualizarPerfil,
  LoginRespuesta,
  LoginUsuario,
  RegistroUsuario,
  UsuarioApi,
} from '../types'

export const usuarioService = {
  registro: (d: RegistroUsuario) =>
    http<UsuarioApi>('/usuarios/registro', { method: 'POST', body: JSON.stringify(d) }),
  login: (d: LoginUsuario) =>
    http<LoginRespuesta>('/usuarios/login', { method: 'POST', body: JSON.stringify(d) }),
  obtenerPerfil: (id: number) => http<UsuarioApi>(`/usuarios/${id}`),
  actualizarPerfil: (id: number, d: ActualizarPerfil) =>
    http<UsuarioApi>(`/usuarios/${id}`, { method: 'PUT', body: JSON.stringify(d) }),
}