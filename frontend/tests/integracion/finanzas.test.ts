import { beforeAll, describe, expect, it } from 'vitest'
import { ApiError, CLAVE_TOKEN, http } from '../../src/api/http'
import { presupuestoService } from '../../src/api/presupuestoService'
import { transaccionService } from '../../src/api/transaccionService'
import type { TransaccionDTO } from '../../src/types'
import { crearUsuarioConSesion, guardarSesion, hoy, type UsuarioDePrueba } from './ayudas'

// Respuesta de GET /api/dashboard/usuario/{id} (DashboardResumenDTO)
interface ResumenDashboard {
  usuarioId: number
  totalIngresos: number
  totalGastos: number
  balanceGeneral: number
  cantidadMovimientos: number
  distribucionGastosPorCategoria: unknown[]
}

describe('Finanzas personales: movimientos, presupuesto, panel y exportación (FIN-4 a FIN-6, FIN-11, FIN-12, FIN-27)', () => {
  let u: UsuarioDePrueba
  const fecha = hoy()
  const [anio, mes] = fecha.split('-').map(Number)
  const ingreso: TransaccionDTO = { valor: 2500000, descripcion: 'Sueldo', fecha, tipo: 'INGRESO', categoria: 'SUELDO' }
  const gasto: TransaccionDTO = { valor: 180000, descripcion: 'Mercado', fecha, tipo: 'GASTO', categoria: 'ALIMENTACION' }

  beforeAll(async () => {
    u = await crearUsuarioConSesion('Sofia Finanzas')
  })

  it('registra un ingreso y un gasto, y el listado los devuelve con la forma de Transaccion', async () => {
    const creadoIngreso = await transaccionService.registrar(u.id, ingreso)
    const creadoGasto = await transaccionService.registrar(u.id, gasto)
    expect(creadoIngreso).toMatchObject({ ...ingreso, id: expect.any(Number) })
    expect(creadoGasto).toMatchObject({ ...gasto, id: expect.any(Number) })

    const lista = await transaccionService.listar(u.id)
    expect(lista.map((t) => t.id)).toEqual(expect.arrayContaining([creadoIngreso.id, creadoGasto.id]))
    for (const t of lista) expect(Object.keys(t).sort()).toEqual(['categoria', 'descripcion', 'fecha', 'id', 'tipo', 'valor'])
  })

  // DEFECTO CONOCIDO: el backend acepta un gasto con categoría de ingreso (SUELDO). El formulario
  // del frontend filtra las categorías por tipo, pero el backend no lo valida. Se usa otro usuario
  // para no alterar los totales de este. Quitar el .fails cuando el backend lo valide.
  it.fails('rechaza una categoría que no corresponde al tipo (gasto con categoría de ingreso)', async () => {
    const otro = await crearUsuarioConSesion('Pedro Categoria')
    const error = await transaccionService
      .registrar(otro.id, { ...gasto, categoria: 'SUELDO' })
      .catch((e) => e)
    guardarSesion(u)
    expect(error).toBeInstanceOf(ApiError)
    expect(error.status).toBe(400)
  })

  it('rechaza un valor negativo con un mensaje legible (400)', async () => {
    const error = await transaccionService.registrar(u.id, { ...gasto, valor: -5 }).catch((e) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect(error.status).toBe(400)
    expect(error.message).not.toMatch(/^\{/)
  })

  it('configura el presupuesto del mes y el saldo descuenta los gastos registrados', async () => {
    await presupuestoService.configurar(u.id, { mes, anio, limite: 1000000 })
    const p = await presupuestoService.consultar(u.id, mes, anio)
    expect(p).toMatchObject({ mes, anio, limite: 1000000, gastoAcumulado: gasto.valor })
    expect(p.saldoDisponible).toBe(1000000 - gasto.valor)
  })

  it('el panel principal resume ingresos, gastos y balance del usuario', async () => {
    const r = await http<ResumenDashboard>(`/dashboard/usuario/${u.id}`)
    expect(r.usuarioId).toBe(u.id)
    expect(r.totalIngresos).toBe(ingreso.valor)
    expect(r.totalGastos).toBe(gasto.valor)
    expect(r.balanceGeneral).toBe(ingreso.valor - gasto.valor)
    expect(r.cantidadMovimientos).toBe(2)
    expect(r.distribucionGastosPorCategoria.length).toBeGreaterThan(0)
  })

  it('exporta el historial en CSV y en PDF con el token de la sesión', async () => {
    guardarSesion(u)
    const cabeceras = { Authorization: `Bearer ${localStorage.getItem(CLAVE_TOKEN)}` }
    const csv = await fetch(`/api/exportar/csv/usuario/${u.id}`, { headers: cabeceras })
    expect(csv.status).toBe(200)
    expect(await csv.text()).toContain('Mercado')

    const pdf = await fetch(`/api/exportar/pdf/usuario/${u.id}`, { headers: cabeceras })
    expect(pdf.status).toBe(200)
    const bytes = new Uint8Array(await pdf.arrayBuffer())
    expect(new TextDecoder().decode(bytes.slice(0, 4))).toBe('%PDF')
  })
})
