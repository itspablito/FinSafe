export type TipoTransaccion = 'INGRESO' | 'GASTO'

export type CategoriaFinanciera =
  | 'SUELDO'
  | 'HONORARIOS'
  | 'RENDIMIENTOS'
  | 'OTROS_INGRESOS'
  | 'ALIMENTACION'
  | 'VIVIENDA'
  | 'TRANSPORTE'
  | 'ENTRETENIMIENTO'
  | 'SALUD'
  | 'EDUCACION'
  | 'OTROS_GASTOS'

// ---------- Usuarios ----------
export interface RegistroUsuario {
  nombre: string
  correoElectronico: string
  password: string
}

export interface LoginUsuario {
  correoElectronico: string
  password: string
}

export interface ActualizarPerfil {
  nombre: string
  correoElectronico: string
}

// Lo que devuelve el backend hoy (incluye passwordHash por un fallo del backend)
export interface UsuarioApi {
  id: number
  nombre: string
  correoElectronico: string
  passwordHash?: string
}

// Respuesta de POST /api/usuarios/login (autenticación JWT)
export interface LoginRespuesta {
  mensaje: string
  token: string
  usuarioId: number
  nombre: string
}

// Lo que el frontend guarda y usa (sin el hash)
export interface Usuario {
  id: number
  nombre: string
  correoElectronico: string
}

// ---------- Presupuestos ----------
export interface PresupuestoDTO {
  mes: number
  anio: number
  limite: number
}

export interface PresupuestoRespuesta extends PresupuestoDTO {
  gastoAcumulado: number
  saldoDisponible: number
}

// ---------- Transacciones ----------
export interface TransaccionDTO {
  valor: number
  descripcion: string
  fecha: string // formato yyyy-MM-dd
  tipo: TipoTransaccion
  categoria: CategoriaFinanciera
}

// Coincide con Transaccion.java (el usuario no se serializa: @JsonIgnore)
export interface Transaccion extends TransaccionDTO {
  id: number
}