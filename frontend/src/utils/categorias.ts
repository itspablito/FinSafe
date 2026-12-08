import type { NombreIcono } from "../components/Icono"
import type { CategoriaFinanciera } from '../types'

export const CATEGORIAS: Record<CategoriaFinanciera, { etiqueta: string; icono: NombreIcono }> = {
  SUELDO: { etiqueta: 'Sueldo', icono: 'salary' },
  HONORARIOS: { etiqueta: 'Honorarios', icono: 'salary' },
  RENDIMIENTOS: { etiqueta: 'Rendimientos', icono: 'wallet' },
  OTROS_INGRESOS: { etiqueta: 'Otros ingresos', icono: 'wallet' },
  ALIMENTACION: { etiqueta: 'Alimentación', icono: 'cart' },
  VIVIENDA: { etiqueta: 'Vivienda', icono: 'home' },
  TRANSPORTE: { etiqueta: 'Transporte', icono: 'car' },
  ENTRETENIMIENTO: { etiqueta: 'Ocio', icono: 'coffee' },
  SALUD: { etiqueta: 'Salud', icono: 'heart' },
  EDUCACION: { etiqueta: 'Educación', icono: 'book' },
  OTROS_GASTOS: { etiqueta: 'Otros gastos', icono: 'wallet' },
}

// Los 4 azules de la dona en Figma
export const COLORES_DONA = ['#1664e8', '#739de9', '#a8c2f0', '#d4e1f7']