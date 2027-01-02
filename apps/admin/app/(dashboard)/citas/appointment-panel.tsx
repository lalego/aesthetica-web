'use client'

import { useState, useTransition } from 'react'
import { Loader2, Mail, Phone } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { cn } from '@/lib/utils'
import { formatEuro, type BillingTreatment } from '@/lib/invoices'
import { InvoiceFormDialog } from '../facturas/invoice-form-dialog'
import type { AppointmentRow } from './appointments-table'
import {
  rescheduleAppointment,
  setAppointmentStatus,
  updateAppointmentNotes,
  updateAppointmentService,
  type AppointmentStatus,
} from './actions'
import { SidePanel } from './side-panel'
import type { VariantOption } from './new-appointment-dialog'

const STATUS_OPTIONS: { value: AppointmentStatus; label: string; active: string }[] = [
  { value: 'pending', label: 'Pendiente', active: 'border-amber-400 bg-amber-50 text-amber-900' },
  {
    value: 'confirmed',
    label: 'Confirmada',
    active: 'border-emerald-400 bg-emerald-50 text-emerald-900',
  },
  { value: 'completed', label: 'Completada', active: 'border-foreground/40 bg-secondary' },
  {
    value: 'cancelled',
    label: 'Cancelada',
    active: 'border-destructive/50 bg-destructive/10 text-destructive',
  },
]

const madridDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' })
const longDate = new Intl.DateTimeFormat('es-ES', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
})
const timeFormatter = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit' })

// input[type=date]/[type=time] trabajan en hora local del navegador.
const pad = (n: number) => String(n).padStart(2, '0')
const toDateInput = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const toTimeInput = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`

interface AppointmentPanelProps {
  appointment: AppointmentRow | null
  treatments: BillingTreatment[]
  variants: VariantOption[]
  onClose: () => void
}

export function AppointmentPanel({
  appointment,
  treatments,
  variants,
  onClose,
}: AppointmentPanelProps) {
  return (
    <SidePanel open={!!appointment} onOpenChange={(open) => !open && onClose()}>
      {appointment && (
        // La clave reinicia el formulario cuando la cita cambia (arrastrar, recargar datos…).
        <PanelBody
          key={`${appointment.id}-${appointment.scheduled_at}-${appointment.duration_min}`}
          appointment={appointment}
          treatments={treatments}
          variants={variants}
        />
      )}
    </SidePanel>
  )
}

function PanelBody({
  appointment,
  treatments,
  variants,
}: {
  appointment: AppointmentRow
  treatments: BillingTreatment[]
  variants: VariantOption[]
}) {
  const start = new Date(appointment.scheduled_at)
  const end = new Date(start.getTime() + appointment.duration_min * 60_000)

  const [date, setDate] = useState(toDateInput(start))
  const [time, setTime] = useState(toTimeInput(start))
  const [notes, setNotes] = useState(appointment.notes ?? '')
  const [treatmentId, setTreatmentId] = useState(appointment.treatment_id ?? '')
  const [variantId, setVariantId] = useState(appointment.variant_id ?? '')
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  const invoice = Array.isArray(appointment.invoices)
    ? (appointment.invoices[0] ?? null)
    : appointment.invoices
  const patient = appointment.patients
  const serviceName = [appointment.treatments?.name, appointment.treatment_variants?.name]
    .filter(Boolean)
    .join(' · ')

  const run = (action: () => Promise<void>) => {
    setError(null)
    startTransition(async () => {
      try {
        await action()
      } catch (err) {
        setError(err instanceof Error ? err.message : 'No se pudo guardar el cambio')
      }
    })
  }

  const newStart = new Date(`${date}T${time}:00`)
  const timeChanged =
    !Number.isNaN(newStart.getTime()) && newStart.toISOString() !== appointment.scheduled_at
  const notesChanged = notes.trim() !== (appointment.notes ?? '')

  // Los inactivos solo se ofrecen si son el servicio actual de la cita.
  const serviceOptions = treatments.filter((t) => t.is_active || t.id === appointment.treatment_id)
  const variantChoices = variants.filter((v) => v.treatment_id === treatmentId)
  const serviceChanged =
    !!treatmentId &&
    (treatmentId !== (appointment.treatment_id ?? '') ||
      variantId !== (appointment.variant_id ?? ''))
  const serviceReady = !!treatmentId && (variantChoices.length === 0 || !!variantId)

  return (
    <>
      <div className="border-b px-6 py-4">
        <DialogTitle>{patient?.full_name ?? '—'}</DialogTitle>
        <DialogDescription>{serviceName || '—'}</DialogDescription>
      </div>

      <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
        <section className="space-y-2">
          <Label>Estado</Label>
          <div className="grid grid-cols-2 gap-2">
            {STATUS_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                disabled={isPending}
                onClick={() => run(() => setAppointmentStatus(appointment.id, option.value))}
                className={cn(
                  'rounded-lg border px-3 py-1.5 text-sm transition-colors disabled:opacity-60',
                  appointment.status === option.value
                    ? cn('font-medium', option.active)
                    : 'hover:bg-muted'
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
        </section>

        <section className="space-y-1 text-sm">
          <div className="font-medium first-letter:uppercase">{longDate.format(start)}</div>
          <div className="text-muted-foreground">
            {timeFormatter.format(start)} – {timeFormatter.format(end)} · {appointment.duration_min}{' '}
            min
            {appointment.treatment_variants &&
              ` · ${formatEuro(appointment.treatment_variants.price_eur)}`}
          </div>
        </section>

        {(patient?.phone || patient?.email) && (
          <section className="space-y-1.5 text-sm">
            {patient.phone && (
              <a
                href={`tel:${patient.phone}`}
                className="flex items-center gap-2 hover:underline"
              >
                <Phone className="size-4 text-muted-foreground" />
                {patient.phone}
              </a>
            )}
            {patient.email && (
              <a
                href={`mailto:${patient.email}`}
                className="flex items-center gap-2 hover:underline"
              >
                <Mail className="size-4 text-muted-foreground" />
                {patient.email}
              </a>
            )}
          </section>
        )}

        <section className="space-y-2">
          <Label htmlFor="panel-service">Servicio</Label>
          <select
            id="panel-service"
            value={treatmentId}
            disabled={isPending}
            onChange={(e) => {
              setTreatmentId(e.target.value)
              setVariantId('')
            }}
            className="h-9 w-full rounded-md border bg-background px-2 text-sm"
          >
            {!treatmentId && <option value="">Sin servicio</option>}
            {serviceOptions.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
          {variantChoices.length > 0 && (
            <select
              aria-label="Sesión o bono"
              value={variantId}
              disabled={isPending}
              onChange={(e) => setVariantId(e.target.value)}
              className="h-9 w-full rounded-md border bg-background px-2 text-sm"
            >
              <option value="">Elige sesión o bono…</option>
              {variantChoices.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name} · {v.duration_min} min · {formatEuro(v.price_eur)}
                </option>
              ))}
            </select>
          )}
          {serviceChanged && (
            <div className="space-y-1">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={isPending || !serviceReady}
                onClick={() =>
                  run(() => updateAppointmentService(appointment.id, treatmentId, variantId || null))
                }
              >
                Guardar servicio
              </Button>
              <p className="text-xs text-muted-foreground">
                La duración pasa a ser la del nuevo servicio.
              </p>
            </div>
          )}
        </section>

        <section className="space-y-2">
          <Label htmlFor="panel-date">Cambiar fecha y hora</Label>
          <div className="grid grid-cols-[1fr_1fr_auto] gap-2">
            <Input
              id="panel-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
            <Input
              aria-label="Hora"
              type="time"
              step={300}
              value={time}
              onChange={(e) => setTime(e.target.value)}
            />
            <Button
              type="button"
              variant="outline"
              disabled={isPending || !timeChanged}
              onClick={() => run(() => rescheduleAppointment(appointment.id, newStart.toISOString()))}
            >
              Mover
            </Button>
          </div>
        </section>

        <section className="space-y-2">
          <Label htmlFor="panel-notes">Notas</Label>
          <Textarea
            id="panel-notes"
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
          {notesChanged && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={isPending}
              onClick={() => run(() => updateAppointmentNotes(appointment.id, notes))}
            >
              Guardar notas
            </Button>
          )}
        </section>

        {error && <p className="text-sm text-destructive">{error}</p>}
      </div>

      <div className="flex items-center justify-between gap-3 border-t px-6 py-4">
        {isPending && <Loader2 className="size-4 animate-spin text-muted-foreground" />}
        <div className="ml-auto">
          {invoice ? (
            <a
              href={`/facturas/${invoice.id}/pdf`}
              target="_blank"
              rel="noreferrer"
              className="text-sm font-medium tabular-nums underline-offset-4 hover:underline"
            >
              Factura {invoice.number}
            </a>
          ) : appointment.status === 'completed' && patient ? (
            <InvoiceFormDialog
              patients={[{ id: appointment.patient_id, ...patient }]}
              treatments={treatments}
              appointment={{
                id: appointment.id,
                patientId: appointment.patient_id,
                treatmentId: appointment.treatment_id,
                variant: appointment.treatment_variants,
                date: madridDate.format(start),
              }}
            />
          ) : (
            <span className="text-sm text-muted-foreground">
              Marca la cita como completada para facturarla.
            </span>
          )}
        </div>
      </div>
    </>
  )
}
