'use server'

import { revalidatePath } from 'next/cache'
import { supabaseAdmin } from '@/lib/supabase-admin'
import { verifySession } from '@/lib/dal'

export type AppointmentStatus = 'pending' | 'confirmed' | 'cancelled' | 'completed'

const STATUSES: AppointmentStatus[] = ['pending', 'confirmed', 'cancelled', 'completed']

export async function setAppointmentStatus(id: string, status: AppointmentStatus) {
  await verifySession()

  const { error } = await supabaseAdmin.from('appointments').update({ status }).eq('id', id)
  if (error) throw new Error(error.message)
  revalidatePath('/citas')
}

// Trae las citas activas de un margen amplio alrededor del hueco (ningún
// tratamiento dura más de unas horas) y comprueba el solape en JS.
async function assertSlotFree(start: Date, durationMin: number, excludeId?: string) {
  const end = new Date(start.getTime() + durationMin * 60_000)
  const windowStart = new Date(start.getTime() - 4 * 60 * 60_000).toISOString()
  const windowEnd = new Date(start.getTime() + 4 * 60 * 60_000).toISOString()

  let query = supabaseAdmin
    .from('appointments')
    .select('id, scheduled_at, duration_min')
    .in('status', ['pending', 'confirmed'])
    .gte('scheduled_at', windowStart)
    .lte('scheduled_at', windowEnd)
  if (excludeId) query = query.neq('id', excludeId)

  const { data: nearby, error } = await query
  if (error) throw new Error(error.message)

  const overlaps = (nearby ?? []).some((appointment) => {
    const otherStart = new Date(appointment.scheduled_at)
    const otherEnd = new Date(otherStart.getTime() + appointment.duration_min * 60_000)
    return otherStart < end && otherEnd > start
  })
  if (overlaps) throw new Error('Ese hueco se solapa con otra cita.')
}

export async function rescheduleAppointment(id: string, newScheduledAt: string) {
  await verifySession()

  const { data: current, error: fetchError } = await supabaseAdmin
    .from('appointments')
    .select('duration_min')
    .eq('id', id)
    .single()
  if (fetchError) throw new Error(fetchError.message)

  const newStart = new Date(newScheduledAt)
  await assertSlotFree(newStart, current.duration_min, id)

  const { error } = await supabaseAdmin
    .from('appointments')
    .update({ scheduled_at: newStart.toISOString() })
    .eq('id', id)
  if (error) throw new Error(error.message)

  revalidatePath('/citas')
}

/** Mover (arrastrar) o cambiar la duración (redimensionar) desde el calendario. */
export async function updateAppointmentSlot(
  id: string,
  newScheduledAt: string,
  newDurationMin: number
) {
  await verifySession()

  const start = new Date(newScheduledAt)
  if (Number.isNaN(start.getTime())) throw new Error('Fecha u hora no válidas.')
  if (!Number.isInteger(newDurationMin) || newDurationMin < 5 || newDurationMin > 600) {
    throw new Error('Duración no válida.')
  }

  const { data: current, error: fetchError } = await supabaseAdmin
    .from('appointments')
    .select('status')
    .eq('id', id)
    .single()
  if (fetchError) throw new Error(fetchError.message)

  if (current.status === 'pending' || current.status === 'confirmed') {
    await assertSlotFree(start, newDurationMin, id)
  }

  const { error } = await supabaseAdmin
    .from('appointments')
    .update({ scheduled_at: start.toISOString(), duration_min: newDurationMin })
    .eq('id', id)
  if (error) throw new Error(error.message)

  revalidatePath('/citas')
}

export async function updateAppointmentNotes(id: string, notes: string) {
  await verifySession()

  const { error } = await supabaseAdmin
    .from('appointments')
    .update({ notes: notes.trim() || null })
    .eq('id', id)
  if (error) throw new Error(error.message)
  revalidatePath('/citas')
}

/** Cambia el servicio (y la variante) de una cita; la duración pasa a ser la del nuevo servicio. */
export async function updateAppointmentService(
  id: string,
  treatmentId: string,
  variantId: string | null
) {
  await verifySession()

  const { data: treatment, error: treatmentError } = await supabaseAdmin
    .from('treatments')
    .select('id, duration_min')
    .eq('id', treatmentId)
    .single()
  if (treatmentError || !treatment) throw new Error('Tratamiento no válido.')

  let durationMin: number = treatment.duration_min
  if (variantId) {
    const { data: variant, error: variantError } = await supabaseAdmin
      .from('treatment_variants')
      .select('duration_min')
      .eq('id', variantId)
      .eq('treatment_id', treatmentId)
      .single()
    if (variantError || !variant) throw new Error('Variante no válida.')
    durationMin = variant.duration_min
  }

  const { data: current, error: fetchError } = await supabaseAdmin
    .from('appointments')
    .select('status, scheduled_at')
    .eq('id', id)
    .single()
  if (fetchError) throw new Error(fetchError.message)

  if (current.status === 'pending' || current.status === 'confirmed') {
    await assertSlotFree(new Date(current.scheduled_at), durationMin, id)
  }

  const { error } = await supabaseAdmin
    .from('appointments')
    .update({ treatment_id: treatmentId, variant_id: variantId, duration_min: durationMin })
    .eq('id', id)
  if (error) throw new Error(error.message)

  revalidatePath('/citas')
}

export interface CreateAppointmentInput {
  /** Paciente existente; si es null, se crea uno con `newPatient`. */
  patient_id: string | null
  newPatient?: { full_name: string; phone: string; email: string }
  treatment_id: string
  variant_id: string | null
  scheduled_at: string
  status: AppointmentStatus
  notes: string
}

export async function createAppointment(input: CreateAppointmentInput) {
  await verifySession()

  const start = new Date(input.scheduled_at)
  if (Number.isNaN(start.getTime())) throw new Error('Fecha u hora no válidas.')
  if (!STATUSES.includes(input.status)) throw new Error('Estado no válido.')

  // La duración sale del tratamiento o de la variante, nunca del cliente.
  const { data: treatment, error: treatmentError } = await supabaseAdmin
    .from('treatments')
    .select('id, duration_min')
    .eq('id', input.treatment_id)
    .single()
  if (treatmentError || !treatment) throw new Error('Tratamiento no válido.')

  let durationMin: number = treatment.duration_min
  if (input.variant_id) {
    const { data: variant, error: variantError } = await supabaseAdmin
      .from('treatment_variants')
      .select('duration_min')
      .eq('id', input.variant_id)
      .eq('treatment_id', input.treatment_id)
      .single()
    if (variantError || !variant) throw new Error('Variante no válida.')
    durationMin = variant.duration_min
  }

  if (input.status === 'pending' || input.status === 'confirmed') {
    await assertSlotFree(start, durationMin)
  }

  let patientId = input.patient_id
  if (!patientId) {
    const name = input.newPatient?.full_name.trim()
    if (!name) throw new Error('Indica el nombre del paciente.')
    const { data: patient, error: patientError } = await supabaseAdmin
      .from('patients')
      .insert({
        full_name: name,
        phone: input.newPatient?.phone.trim() || null,
        email: input.newPatient?.email.trim().toLowerCase() || null,
      })
      .select('id')
      .single()
    if (patientError) {
      throw new Error(
        patientError.code === '23505' ? 'Ya existe un paciente con ese email.' : patientError.message
      )
    }
    patientId = patient.id
  }

  const { error } = await supabaseAdmin.from('appointments').insert({
    patient_id: patientId,
    treatment_id: input.treatment_id,
    variant_id: input.variant_id,
    scheduled_at: start.toISOString(),
    duration_min: durationMin,
    status: input.status,
    notes: input.notes.trim() || null,
  })
  if (error) throw new Error(error.message)

  revalidatePath('/citas')
  revalidatePath('/pacientes')
}
