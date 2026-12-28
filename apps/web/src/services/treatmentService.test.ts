import { describe, expect, it } from 'vitest'
import type { Treatment } from '@/types'

type TreatmentVariant = NonNullable<Treatment['variants']>[number]
import { orderLaser } from './treatmentService'

const variant = (name: string, price_eur: number): TreatmentVariant => ({ id: name, treatment_id: 'l1', name, duration_min: 30, price_eur, is_active: true })
const treatment = (id: string, name: string, price_eur: number, category: Treatment['category'] = 'laser', variants: TreatmentVariant[] = []): Treatment => ({
  id, name, category, description: null, duration_min: 30, price_eur, is_active: true, image_url: null, created_at: '', variants,
})

describe('orderLaser', () => {
  it('ordena las zonas de mujer a hombre y de menor a mayor precio', () => {
    const [zonas] = orderLaser([
      treatment('l1', 'Depilación láser por zona', 20, 'laser', [
        variant('Cuerpo completo hombre', 180), variant('Zona mini hombre', 30), variant('Cuerpo completo mujer', 140), variant('Zona mini mujer', 20), variant('Zona grande mujer', 80),
      ]),
    ])
    expect(zonas.variants?.map((v) => v.name)).toEqual(['Zona mini mujer', 'Zona grande mujer', 'Cuerpo completo mujer', 'Zona mini hombre', 'Cuerpo completo hombre'])
  })

  it('pone primero las zonas y después cuerpo completo mujer y hombre, sin mover otras categorías', () => {
    const result = orderLaser([
      treatment('f1', 'Facial', 89, 'facial'),
      treatment('l3', 'Cuerpo completo hombre', 1190),
      treatment('l2', 'Cuerpo completo mujer', 890),
      treatment('b1', 'Masaje', 50, 'bienestar'),
      treatment('l1', 'Por zona', 20),
    ])
    expect(result.map((t) => t.id)).toEqual(['f1', 'l1', 'l2', 'b1', 'l3'])
  })

  it('ordena de menor a mayor precio las variantes de los demás tratamientos', () => {
    const [pelvico] = orderLaser([
      treatment('b7', 'Suelo pélvico', 45, 'bienestar', [variant('Bono 10 sesiones', 359), variant('Bono 5 sesiones', 199), variant('Primera sesión promocional', 35), variant('Sesión individual', 45)]),
    ])
    expect(pelvico.variants?.map((v) => v.name)).toEqual(['Primera sesión promocional', 'Sesión individual', 'Bono 5 sesiones', 'Bono 10 sesiones'])
  })
})
