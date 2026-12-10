import { describe, expect, it } from 'vitest'
import type { GastoCompartido, Grupo, Usuario } from '../types'
import {
  codigoLegible,
  conSigno,
  esPago,
  gastosDelMes,
  iconoGasto,
  iconoGrupo,
  listaIntegrantes,
  nombreCorto,
  primerNombre,
  textoIntegrantes,
} from './grupos'

const usuario = (id: number, nombre: string): Usuario => ({ id, nombre, correoElectronico: `${id}@correo.com` })
const ana = usuario(1, 'Ana García')
const luis = usuario(2, 'Luis Pérez')
const marta = usuario(3, 'Marta Ruiz')

const gasto = (descripcion: string, fecha: string, extra: Partial<GastoCompartido> = {}): GastoCompartido => ({
  id: 1,
  descripcion,
  montoTotal: 90,
  fecha,
  tipoDistribucion: 'PARTES_IGUALES',
  pagador: ana,
  distribucion: [],
  ...extra,
})

describe('iconos deducidos del nombre', () => {
  it('reconoce grupos de viaje y de casa (sin importar tildes)', () => {
    expect(iconoGrupo('Viaje a Lisboa')).toBe('plane')
    expect(iconoGrupo('Vacaciones')).toBe('plane')
    expect(iconoGrupo('Casa compartida')).toBe('home')
    expect(iconoGrupo('Amigos')).toBe('users')
  })

  it('elige el icono del gasto por su descripción', () => {
    expect(iconoGasto('Pago: Luis → Ana')).toBe('arrow')
    expect(iconoGasto('Supermercado')).toBe('cart')
    expect(iconoGasto('Cena en Alfama')).toBe('food')
    expect(iconoGasto('Luz e internet')).toBe('bill')
    expect(iconoGasto('Taxi al aeropuerto')).toBe('car')
    expect(iconoGasto('Limpieza del piso')).toBe('home')
    expect(iconoGasto('Café y cine')).toBe('coffee')
    expect(iconoGasto('Regalo')).toBe('wallet')
  })
})

describe('nombres de integrantes', () => {
  it('usa el primer nombre y marca al usuario en sesión', () => {
    expect(primerNombre('  Ana   García ')).toBe('Ana')
    expect(nombreCorto(ana, 1)).toBe('Ana (tú)')
    expect(nombreCorto(luis, 1)).toBe('Luis')
  })

  it('lista primero al usuario y une el último con "y"', () => {
    const grupo = { integrantes: [marta, luis, ana] } as Grupo
    expect(listaIntegrantes(grupo, 1)).toBe('Ana (tú), Luis y Marta')
    expect(listaIntegrantes({ integrantes: [ana] } as Grupo, 1)).toBe('Ana (tú)')
    expect(listaIntegrantes({ integrantes: [ana, marta, luis] } as Grupo, 1)).toBe('Ana (tú), Luis y Marta')
    expect(listaIntegrantes({ integrantes: [] } as unknown as Grupo, 1)).toBe('')
  })

  it('pluraliza el número de integrantes', () => {
    expect(textoIntegrantes(1)).toBe('1 integrante')
    expect(textoIntegrantes(3)).toBe('3 integrantes')
  })
})

describe('pagos entre integrantes', () => {
  it('reconoce los pagos por el campo esPago o por la descripción antigua', () => {
    expect(esPago(gasto('Transferencia', '2026-12-01', { esPago: true }))).toBe(true)
    expect(esPago(gasto('Pago: Luis → Ana', '2026-12-01'))).toBe(true)
    expect(esPago(gasto('Supermercado', '2026-12-01'))).toBe(false)
  })

  it('excluye los pagos y los otros meses de los gastos del mes', () => {
    const gastos = [
      gasto('Supermercado', '2026-12-07'),
      gasto('Pago: Luis → Ana', '2026-12-08'),
      gasto('Hotel', '2026-11-30'),
    ]
    expect(gastosDelMes(gastos, '2026-12').map((g) => g.descripcion)).toEqual(['Supermercado'])
  })
})

describe('formato', () => {
  it('parte el código de invitación para leerlo mejor', () => {
    expect(codigoLegible('7K2PA9QX')).toBe('7K2P-A9QX')
    expect(codigoLegible('7K2P')).toBe('7K2P')
  })

  it('antepone el signo del saldo', () => {
    expect(conSigno(90)).toMatch(/^\+90,00\s€$/)
    expect(conSigno(-30)).toMatch(/^−30,00\s€$/)
    expect(conSigno(0)).toMatch(/^0,00\s€$/)
  })
})
