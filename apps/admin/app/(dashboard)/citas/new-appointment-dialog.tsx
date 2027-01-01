'use client'

import { useMemo, useState, useTransition } from 'react'
import { Check, Loader2, Search, UserPlus, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { cn } from '@/lib/utils'
import { formatEuro, type BillingTreatment } from '@/lib/invoices'
import { createAppointment, type AppointmentStatus } from './actions'

export interface PatientOption {
  id: string
  full_name: string
  phone: string | null
}

export type BookableTreatment = BillingTreatment & { duration_min: number }

export interface VariantOption {
  id: string
  treatment_id: string
  name: string
  duration_min: number
  price_eur: number
}

/** Fecha y hora con las que se abre el panel (al pulsar un hueco del calendario). */
export interface AppointmentDraft {
  date: string // YYYY-MM-DD
  time: string // HH:MM
}

const STATUS_LABELS: Record<AppointmentStatus, string> = {
  pending: 'Pendiente',
  confirmed: 'Confirmada',
  cancelled: 'Cancelada',
  completed: 'Completada',
}

const timeFormatter = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit' })

const normalize = (text: string) =>
  text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

interface NewAppointmentPanelProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  draft: AppointmentDraft | null
  patients: PatientOption[]
  treatments: BookableTreatment[]
  variants: VariantOption[]
}

export function NewAppointmentPanel({ open, onOpenChange, ...rest }: NewAppointmentPanelProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="top-0 right-0 left-auto flex h-full max-w-md translate-x-0 translate-y-0 flex-col gap-0 rounded-none rounded-l-xl p-0 sm:max-w-md"
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        {/* Se monta al abrir, así el formulario siempre empieza limpio. */}
        {open && <PanelForm onDone={() => onOpenChange(false)} {...rest} />}
      </DialogContent>
    </Dialog>
  )
}

interface PanelFormProps extends Omit<NewAppointmentPanelProps, 'open' | 'onOpenChange'> {
  onDone: () => void
}

function PanelForm({ onDone, draft, patients, treatments, variants }: PanelFormProps) {
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  // Cliente: uno existente, o uno nuevo con el nombre escrito en el buscador.
  const [patientQuery, setPatientQuery] = useState('')
  const [patient, setPatient] = useState<PatientOption | null>(null)
  const [creatingPatient, setCreatingPatient] = useState(false)
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')

  const [serviceQuery, setServiceQuery] = useState('')
  const [treatmentId, setTreatmentId] = useState<string | null>(null)
  const [variantId, setVariantId] = useState<string | null>(null)

  const [date, setDate] = useState(draft?.date ?? '')
  const [time, setTime] = useState(draft?.time ?? '')
  const [status, setStatus] = useState<AppointmentStatus>('confirmed')
  const [notes, setNotes] = useState('')

  const patientMatches = useMemo(() => {
    const q = normalize(patientQuery.trim())
    if (!q) return []
    return patients
      .filter((p) => normalize(p.full_name).includes(q) || (p.phone ?? '').includes(q))
      .slice(0, 5)
  }, [patients, patientQuery])

  const activeTreatments = useMemo(() => treatments.filter((t) => t.is_active), [treatments])
  const visibleTreatments = useMemo(() => {
    const q = normalize(serviceQuery.trim())
    return q ? activeTreatments.filter((t) => normalize(t.name).includes(q)) : activeTreatments
  }, [activeTreatments, serviceQuery])

  const treatment = activeTreatments.find((t) => t.id === treatmentId) ?? null
  const treatmentVariants = variants.filter((v) => v.treatment_id === treatmentId)
  const variant = treatmentVariants.find((v) => v.id === variantId) ?? null

  const durationMin = variant?.duration_min ?? treatment?.duration_min ?? null
  const price = variant?.price_eur ?? treatment?.price_eur ?? null

  const start = date && time ? new Date(`${date}T${time}:00`) : null
  const endLabel =
    start && !Number.isNaN(start.getTime()) && durationMin
      ? timeFormatter.format(new Date(start.getTime() + durationMin * 60_000))
      : null

  const selectTreatment = (id: string) => {
    setTreatmentId(id)
    setVariantId(null)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (!patient && !(creatingPatient && patientQuery.trim())) return setError('Elige un cliente')
    if (!treatment) return setError('Elige un servicio')
    if (treatmentVariants.length > 0 && !variant) return setError('Elige una opción del servicio')
    if (!start || Number.isNaN(start.getTime())) return setError('Fecha u hora no válidas.')

    startTransition(async () => {
      try {
        await createAppointment({
          patient_id: patient?.id ?? null,
          newPatient: patient ? undefined : { full_name: patientQuery, phone, email },
          treatment_id: treatment.id,
          variant_id: variant?.id ?? null,
          scheduled_at: start.toISOString(),
          status,
          notes,
        })
        onDone()
      } catch (err) {
        setError(err instanceof Error ? err.message : 'No se pudo crear la cita')
      }
    })
  }

  return (
    <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
      <div className="border-b px-6 py-4">
        <DialogTitle>Nueva cita</DialogTitle>
        <DialogDescription>
          No puede solaparse con otra cita pendiente o confirmada.
        </DialogDescription>
      </div>

      <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
        {/* Cliente */}
        <section className="space-y-2">
          <Label htmlFor="appointment-client">Cliente</Label>
          {patient ? (
            <div className="flex items-center justify-between rounded-lg border bg-muted/40 px-3 py-2">
              <div className="text-sm">
                <div className="font-medium">{patient.full_name}</div>
                {patient.phone && <div className="text-muted-foreground">{patient.phone}</div>}
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Cambiar cliente"
                onClick={() => {
                  setPatient(null)
                  setPatientQuery('')
                }}
              >
                <X />
              </Button>
            </div>
          ) : (
            <>
              <div className="relative">
                <Search className="pointer-events-none absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
                <Input
                  id="appointment-client"
                  className="pl-8"
                  placeholder="Buscar por nombre o teléfono"
                  value={patientQuery}
                  onChange={(e) => {
                    setPatientQuery(e.target.value)
                    setCreatingPatient(false)
                  }}
                  autoComplete="off"
                />
              </div>

              {patientQuery.trim() && !creatingPatient && (
                <ul className="overflow-hidden rounded-lg border">
                  {patientMatches.map((match) => (
                    <li key={match.id}>
                      <button
                        type="button"
                        className="flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-muted"
                        onClick={() => setPatient(match)}
                      >
                        <span className="font-medium">{match.full_name}</span>
                        <span className="text-muted-foreground">{match.phone}</span>
                      </button>
                    </li>
                  ))}
                  <li>
                    <button
                      type="button"
                      className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-primary hover:bg-muted"
                      onClick={() => setCreatingPatient(true)}
                    >
                      <UserPlus className="size-4" />
                      Crear cliente «{patientQuery.trim()}»
                    </button>
                  </li>
                </ul>
              )}

              {creatingPatient && (
                <div className="grid grid-cols-2 gap-3 rounded-lg border bg-muted/40 p-3">
                  <p className="col-span-2 text-sm font-medium">
                    Cliente nuevo: {patientQuery.trim()}
                  </p>
                  <div className="space-y-1.5">
                    <Label htmlFor="new-patient-phone">Teléfono</Label>
                    <Input
                      id="new-patient-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="new-patient-email">Email (opcional)</Label>
                    <Input
                      id="new-patient-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                </div>
              )}
            </>
          )}
        </section>

        {/* Servicio */}
        <section className="space-y-2">
          <Label htmlFor="appointment-service">Servicio</Label>
          <div className="relative">
            <Search className="pointer-events-none absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
            <Input
              id="appointment-service"
              className="pl-8"
              placeholder="Buscar servicio"
              value={serviceQuery}
              onChange={(e) => setServiceQuery(e.target.value)}
              autoComplete="off"
            />
          </div>

          <ul className="max-h-64 divide-y overflow-y-auto rounded-lg border">
            {visibleTreatments.length === 0 && (
              <li className="px-3 py-2 text-sm text-muted-foreground">Sin resultados.</li>
            )}
            {visibleTreatments.map((item) => {
              const isSelected = item.id === treatmentId
              const itemVariants = isSelected ? treatmentVariants : []
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    className={cn(
                      'flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm hover:bg-muted',
                      isSelected && 'bg-muted'
                    )}
                    onClick={() => selectTreatment(item.id)}
                  >
                    <span>
                      <span className="font-medium">{item.name}</span>
                      <span className="block text-xs text-muted-foreground">
                        {item.duration_min} min
                      </span>
                    </span>
                    <span className="flex items-center gap-2">
                      {item.price_eur != null && <span>{formatEuro(item.price_eur)}</span>}
                      {isSelected && <Check className="size-4 text-primary" />}
                    </span>
                  </button>
                  {itemVariants.length > 0 && (
                    <div className="space-y-1 bg-muted/40 px-3 pt-1 pb-2">
                      {itemVariants.map((option) => (
                        <button
                          key={option.id}
                          type="button"
                          className={cn(
                            'flex w-full items-center justify-between rounded-md border bg-background px-2.5 py-1.5 text-left text-sm',
                            option.id === variantId && 'border-primary ring-1 ring-primary'
                          )}
                          onClick={() => setVariantId(option.id)}
                        >
                          <span>
                            {option.name}
                            <span className="ml-2 text-xs text-muted-foreground">
                              {option.duration_min} min
                            </span>
                          </span>
                          <span>{formatEuro(option.price_eur)}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        </section>

        {/* Cuándo */}
        <section className="grid grid-cols-3 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="new-appointment-date">Fecha</Label>
            <Input
              id="new-appointment-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="new-appointment-time">Hora</Label>
            <Input
              id="new-appointment-time"
              type="time"
              step={300}
              value={time}
              onChange={(e) => setTime(e.target.value)}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="new-appointment-status">Estado</Label>
            <Select value={status} onValueChange={(v) => setStatus(v as AppointmentStatus)}>
              <SelectTrigger id="new-appointment-status" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(STATUS_LABELS).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </section>

        <section className="space-y-1.5">
          <Label htmlFor="new-appointment-notes">Notas</Label>
          <Textarea
            id="new-appointment-notes"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </section>
      </div>

      <div className="space-y-3 border-t px-6 py-4">
        {treatment && (
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">
              {durationMin} min{endLabel ? ` · termina a las ${endLabel}` : ''}
            </span>
            {price != null && <span className="text-base font-semibold">{formatEuro(price)}</span>}
          </div>
        )}
        {error && <p className="text-sm text-destructive">{error}</p>}
        <Button type="submit" className="w-full" disabled={isPending}>
          {isPending && <Loader2 className="animate-spin" />}
          Crear cita
        </Button>
      </div>
    </form>
  )
}
