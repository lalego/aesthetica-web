import { supabaseAdmin } from '@/lib/supabase-admin'
import type { BookableTreatment } from './new-appointment-dialog'
import type { AppointmentRow } from './appointments-table'
import { CitasView } from './citas-view'

export const dynamic = 'force-dynamic'

export default async function CitasPage() {
  const loadAppointments = async () => {
    const withVariants = await supabaseAdmin
      .from('appointments')
      .select(
        'id, scheduled_at, duration_min, status, notes, patient_id, treatment_id, variant_id, patients(full_name, email, phone, tax_id, address, postal_code), treatments(name), treatment_variants(name, price_eur), invoices(id, number)'
      )
      .order('scheduled_at', { ascending: true })
    if (!withVariants.error) return withVariants

    // Mantiene operativas las citas con el esquema anterior hasta aplicar la migración.
    const legacy = await supabaseAdmin
      .from('appointments')
      .select(
        'id, scheduled_at, duration_min, status, notes, patient_id, treatment_id, patients(full_name, email, phone, tax_id, address, postal_code), treatments(name), invoices(id, number)'
      )
      .order('scheduled_at', { ascending: true })
    return {
      ...legacy,
      data: legacy.data?.map((appointment) => ({ ...appointment, treatment_variants: null })) ?? null,
    }
  }

  const [appointments, treatments, patients, variants] = await Promise.all([
    loadAppointments(),
    supabaseAdmin
      .from('treatments')
      .select('id, name, category, price_eur, is_active, duration_min')
      .order('category')
      .order('name'),
    supabaseAdmin.from('patients').select('id, full_name, phone').order('full_name'),
    // Si la migración de variantes aún no está aplicada, la tabla no existe: sin variantes.
    supabaseAdmin
      .from('treatment_variants')
      .select('id, treatment_id, name, duration_min, price_eur')
      .eq('is_active', true)
      .order('price_eur'),
  ])

  const error = appointments.error ?? treatments.error ?? patients.error
  if (error) throw new Error(error.message)

  return (
    <div>
      <h1 className="mb-6 text-2xl font-semibold max-md:hidden">Citas</h1>
      <CitasView
        appointments={(appointments.data ?? []) as unknown as AppointmentRow[]}
        treatments={(treatments.data ?? []) as BookableTreatment[]}
        patients={patients.data ?? []}
        variants={variants.data ?? []}
      />
    </div>
  )
}
