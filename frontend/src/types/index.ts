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
  /** Gastos personales + parte propia de los gastos de grupo del mes */
  gastoAcumulado: number
  gastoPersonal?: number
  gastoGrupos?: number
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
// ---------- Presupuestos compartidos (grupos) ----------
export type TipoDistribucion = 'PARTES_IGUALES' | 'MONTOS_EXACTOS'

export interface Grupo {
  id: number
  nombre: string
  codigoInvitacion: string
  creador: Usuario
  integrantes: Usuario[]
}

export interface DetalleGasto {
  id: number
  usuario: Usuario
  montoAsignado: number
}

export interface GastoCompartido {
  id: number
  descripcion: string
  montoTotal: number
  fecha: string // yyyy-MM-dd
  tipoDistribucion: TipoDistribucion
  pagador: Usuario
  distribucion: DetalleGasto[]
  /** Pago entre integrantes para saldar una deuda (no es un consumo) */
  esPago?: boolean
}

export interface CrearGastoCompartido {
  descripcion: string
  montoTotal: number
  fecha: string
  pagadorId: number
  tipoDistribucion: TipoDistribucion
  detalles?: { usuarioId: number; monto: number }[]
  esPago?: boolean
}

export interface SaldoParticipante {
  usuarioId: number
  nombre: string
  totalPagado: number
  totalConsumido: number
  balanceNeto: number // positivo: le deben · negativo: debe
}

export interface DeudaSimplificada {
  deudorId: number
  nombreDeudor: string
  acreedorId: number
  nombreAcreedor: string
  monto: number
}

export interface BalanceGrupo {
  grupoId: number
  nombreGrupo: string
  gastoTotalGrupo: number
  saldosIndividuales: SaldoParticipante[]
  liquidacionSugerida: DeudaSimplificada[]
}
