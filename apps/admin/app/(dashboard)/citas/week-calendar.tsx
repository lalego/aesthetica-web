'use client'

import { useEffect, useMemo, useRef, useState, useTransition } from 'react'
import { Check, ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { BillingTreatment } from '@/lib/invoices'
import type { AppointmentRow } from './appointments-table'
import { updateAppointmentSlot } from './actions'
import { AppointmentPanel } from './appointment-panel'
import type { AppointmentDraft } from './new-appointment-dialog'

const SLOT_MIN = 15
const PX_PER_MIN = 16 / 15 // 64 px por hora
const OPEN_MIN = 10 * 60
const CLOSE_MIN = 20 * 60 // Lun–Vie; Sábado cierra a las 18:00
const SAT_CLOSE_MIN = 18 * 60
const GRID_HEIGHT = (CLOSE_MIN - OPEN_MIN) * PX_PER_MIN
const HEADER_HEIGHT = 48

const DAY_LABELS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']

// Color por categoría del tratamiento; el estado se distingue por el estilo del borde y el texto.
const CATEGORY_STYLES: Record<string, string> = {
  facial: 'border-l-rose-500 bg-rose-50 text-rose-950 dark:bg-rose-500/15 dark:text-rose-100',
  corporal: 'border-l-sky-500 bg-sky-50 text-sky-950 dark:bg-sky-500/15 dark:text-sky-100',
  laser: 'border-l-violet-500 bg-violet-50 text-violet-950 dark:bg-violet-500/15 dark:text-violet-100',
  capilar: 'border-l-teal-500 bg-teal-50 text-teal-950 dark:bg-teal-500/15 dark:text-teal-100',
  bienestar: 'border-l-amber-500 bg-amber-50 text-amber-950 dark:bg-amber-500/15 dark:text-amber-100',
}
const DEFAULT_STYLE = 'border-l-neutral-400 bg-neutral-100 text-neutral-900'

const pad = (n: number) => String(n).padStart(2, '0')
const toDateStr = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const toHHMM = (min: number) => `${pad(Math.floor(min / 60))}:${pad(min % 60)}`
const minutesOf = (d: Date) => d.getHours() * 60 + d.getMinutes()
const closeMinFor = (day: Date) => (day.getDay() === 6 ? SAT_CLOSE_MIN : CLOSE_MIN)
const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)
const snap = (minutes: number) => Math.round(minutes / SLOT_MIN) * SLOT_MIN

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

// El estudio no abre los domingos: la navegación los salta.
function skipSunday(date: Date, direction: 1 | -1 = 1) {
  const d = startOfDay(date)
  if (d.getDay() === 0) d.setDate(d.getDate() + direction)
  return d
}

function startOfWeek(date: Date) {
  const d = startOfDay(date)
  const day = d.getDay() // 0 = domingo
  d.setDate(d.getDate() + (day === 0 ? -6 : 1 - day))
  return d
}

function daysBetween(a: Date, b: Date) {
  const utcA = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())
  const utcB = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate())
  return Math.round((utcB - utcA) / 86_400_000)
}

const timeFormatter = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit' })

interface Placed {
  appointment: AppointmentRow
  startMin: number
  endMin: number
}

interface Laid extends Placed {
  lane: number
  lanes: number
}

// Las citas que se solapan (p. ej. una cancelada encima de otra) se reparten en columnas.
function layoutLanes(items: Placed[]): Laid[] {
  const sorted = [...items].sort((a, b) => a.startMin - b.startMin || b.endMin - a.endMin)
  const out: Laid[] = []
  let cluster: (Placed & { lane: number })[] = []
  let laneEnds: number[] = []
  let clusterEnd = -1

  const flush = () => {
    for (const item of cluster) out.push({ ...item, lanes: laneEnds.length })
    cluster = []
    laneEnds = []
    clusterEnd = -1
  }

  for (const item of sorted) {
    if (cluster.length > 0 && item.startMin >= clusterEnd) flush()
    let lane = laneEnds.findIndex((end) => end <= item.startMin)
    if (lane === -1) {
      lane = laneEnds.length
      laneEnds.push(0)
    }
    laneEnds[lane] = item.endMin
    cluster.push({ ...item, lane })
    clusterEnd = Math.max(clusterEnd, item.endMin)
  }
  flush()
  return out
}

interface SlotOverride {
  scheduled_at: string
  duration_min: number
}

interface DragPreview {
  id: string
  dayIndex: number
  startMin: number
  duration: number
}

interface DragState {
  id: string
  mode: 'move' | 'resize'
  startX: number
  startY: number
  origStartMin: number
  origDuration: number
  origDayIndex: number
  moved: boolean
  last: DragPreview
}

interface WeekCalendarProps {
  appointments: AppointmentRow[]
  treatments: BillingTreatment[]
  /** Se llama al pulsar un hueco libre: abre el panel de nueva cita con esa fecha y hora. */
  onSlotClick?: (draft: AppointmentDraft) => void
}

export function WeekCalendar({ appointments, treatments, onSlotClick }: WeekCalendarProps) {
  const [date, setDate] = useState(() => skipSunday(new Date()))
  const [view, setView] = useState<'day' | 'week'>('week')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [now, setNow] = useState<Date | null>(null)
  const [hover, setHover] = useState<{ dayIndex: number; min: number } | null>(null)
  const [drag, setDrag] = useState<DragPreview | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isSaving, startSaving] = useTransition()
  // Cambios optimistas de arrastre. Solo valen mientras `appointments` sea el mismo
  // array: cuando el servidor devuelve datos nuevos, dejan de aplicarse solos.
  const [overrides, setOverrides] = useState<{
    base: AppointmentRow[]
    map: Record<string, SlotOverride>
  }>({ base: appointments, map: {} })

  const columnRefs = useRef<(HTMLDivElement | null)[]>([])
  const dragRef = useRef<DragState | null>(null)
  const justDraggedRef = useRef(false)

  // La hora actual se calcula en el cliente para que el primer render coincida con el del servidor.
  useEffect(() => {
    const first = setTimeout(() => setNow(new Date()), 0)
    const timer = setInterval(() => setNow(new Date()), 60_000)
    return () => {
      clearTimeout(first)
      clearInterval(timer)
    }
  }, [])

  const days = useMemo(() => {
    if (view === 'day') return [date]
    const monday = startOfWeek(date)
    return Array.from({ length: 6 }, (_, i) => {
      const d = new Date(monday)
      d.setDate(monday.getDate() + i)
      return d
    })
  }, [date, view])

  const categoryByTreatment = useMemo(
    () => new Map(treatments.map((t) => [t.id, t.category as string])),
    [treatments]
  )

  const blocksByDay = useMemo(() => {
    const activeOverrides = overrides.base === appointments ? overrides.map : {}
    const byDay: Placed[][] = days.map(() => [])

    for (const appointment of appointments) {
      let start = new Date(appointment.scheduled_at)
      let duration = appointment.duration_min
      let dayIndex: number

      if (drag?.id === appointment.id) {
        const base = days[drag.dayIndex]
        start = new Date(base.getFullYear(), base.getMonth(), base.getDate(), 0, drag.startMin)
        duration = drag.duration
        dayIndex = drag.dayIndex
      } else {
        const override = activeOverrides[appointment.id]
        if (override) {
          start = new Date(override.scheduled_at)
          duration = override.duration_min
        }
        dayIndex = daysBetween(days[0], start)
      }

      if (dayIndex < 0 || dayIndex >= days.length) continue
      const startMin = minutesOf(start)
      if (startMin < OPEN_MIN || startMin >= CLOSE_MIN) continue

      byDay[dayIndex].push({ appointment, startMin, endMin: startMin + duration })
    }

    return byDay.map(layoutLanes)
  }, [appointments, days, drag, overrides])

  const step = (direction: 1 | -1) => {
    setDate((prev) => {
      const next = new Date(prev)
      next.setDate(prev.getDate() + (view === 'week' ? 7 * direction : direction))
      return skipSunday(next, direction)
    })
  }

  const label =
    view === 'day'
      ? date.toLocaleDateString('es-ES', {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        })
      : `${days[0].toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })} – ${days[
          days.length - 1
        ].toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })}`

  // ── Arrastrar (mover) y redimensionar ────────────────────────────────────

  const commit = (state: DragState) => {
    const { last } = state
    if (
      last.dayIndex === state.origDayIndex &&
      last.startMin === state.origStartMin &&
      last.duration === state.origDuration
    ) {
      return
    }

    const base = days[last.dayIndex]
    const scheduledAt = new Date(
      base.getFullYear(),
      base.getMonth(),
      base.getDate(),
      0,
      last.startMin
    ).toISOString()

    setOverrides((prev) => ({
      base: appointments,
      map: {
        ...(prev.base === appointments ? prev.map : {}),
        [state.id]: { scheduled_at: scheduledAt, duration_min: last.duration },
      },
    }))

    startSaving(async () => {
      try {
        await updateAppointmentSlot(state.id, scheduledAt, last.duration)
      } catch (err) {
        setOverrides((prev) => {
          const map = { ...prev.map }
          delete map[state.id]
          return { ...prev, map }
        })
        setError(err instanceof Error ? err.message : 'No se pudo mover la cita')
      }
    })
  }

  const handleBlockPointerDown = (
    event: React.PointerEvent,
    placed: Placed,
    dayIndex: number,
    mode: 'move' | 'resize'
  ) => {
    if (event.button !== 0) return
    event.stopPropagation()
    event.preventDefault()
    setError(null)

    const duration = placed.endMin - placed.startMin
    const state: DragState = {
      id: placed.appointment.id,
      mode,
      startX: event.clientX,
      startY: event.clientY,
      origStartMin: placed.startMin,
      origDuration: duration,
      origDayIndex: dayIndex,
      moved: false,
      last: { id: placed.appointment.id, dayIndex, startMin: placed.startMin, duration },
    }
    dragRef.current = state

    const columnAt = (clientX: number) => {
      const rects = columnRefs.current
        .slice(0, days.length)
        .map((el) => el?.getBoundingClientRect())
      const found = rects.findIndex((r) => r && clientX >= r.left && clientX < r.right)
      if (found !== -1) return found
      const first = rects[0]
      return first && clientX < first.left ? 0 : days.length - 1
    }

    const onMove = (ev: PointerEvent) => {
      const dx = ev.clientX - state.startX
      const dy = ev.clientY - state.startY
      if (!state.moved && Math.hypot(dx, dy) < 5) return
      state.moved = true

      const deltaMin = snap(dy / PX_PER_MIN)
      if (state.mode === 'move') {
        const target = mode === 'move' ? columnAt(ev.clientX) : state.origDayIndex
        const startMin = clamp(
          state.origStartMin + deltaMin,
          OPEN_MIN,
          closeMinFor(days[target]) - SLOT_MIN
        )
        state.last = { id: state.id, dayIndex: target, startMin, duration: state.origDuration }
      } else {
        const maxDuration = Math.max(
          SLOT_MIN,
          closeMinFor(days[state.origDayIndex]) - state.origStartMin
        )
        const duration = clamp(state.origDuration + deltaMin, SLOT_MIN, maxDuration)
        state.last = {
          id: state.id,
          dayIndex: state.origDayIndex,
          startMin: state.origStartMin,
          duration,
        }
      }
      setDrag(state.last)
    }

    const finish = (cancelled: boolean) => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onCancel)
      dragRef.current = null
      setDrag(null)
      if (cancelled) return
      if (!state.moved) {
        if (state.mode === 'move') setSelectedId(state.id)
        return
      }
      // Tras arrastrar, el navegador dispara un click sobre la columna: se descarta
      // para que no abra «Nueva cita».
      justDraggedRef.current = true
      setTimeout(() => {
        justDraggedRef.current = false
      }, 100)
      commit(state)
    }
    const onUp = () => finish(false)
    const onCancel = () => finish(true)

    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onCancel)
  }

  const slotAt = (event: React.PointerEvent | React.MouseEvent, day: Date) => {
    const rect = event.currentTarget.getBoundingClientRect()
    const min = OPEN_MIN + Math.floor((event.clientY - rect.top) / PX_PER_MIN / SLOT_MIN) * SLOT_MIN
    return min >= OPEN_MIN && min < closeMinFor(day) ? min : null
  }

  const selected = selectedId ? (appointments.find((a) => a.id === selectedId) ?? null) : null
  const todayStr = now ? toDateStr(now) : null
  const hourMarks = Array.from({ length: (CLOSE_MIN - OPEN_MIN) / 60 }, (_, i) => OPEN_MIN + i * 60)

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Button variant="outline" size="icon-sm" onClick={() => step(-1)} aria-label="Anterior">
          <ChevronLeft />
        </Button>
        <Button variant="outline" size="sm" onClick={() => setDate(skipSunday(new Date()))}>
          Hoy
        </Button>
        <Button variant="outline" size="icon-sm" onClick={() => step(1)} aria-label="Siguiente">
          <ChevronRight />
        </Button>
        <span className="ml-2 text-sm font-medium first-letter:uppercase">{label}</span>
        <input
          type="date"
          aria-label="Ir a la fecha"
          value={toDateStr(date)}
          onChange={(e) => {
            if (!e.target.value) return
            const [y, m, d] = e.target.value.split('-').map(Number)
            setDate(skipSunday(new Date(y, m - 1, d)))
          }}
          className="h-7 rounded-lg border bg-background px-2 text-xs"
        />
        {isSaving && <span className="text-xs text-muted-foreground">Guardando…</span>}

        <div className="ml-auto flex gap-1">
          <Button
            variant={view === 'day' ? 'secondary' : 'ghost'}
            size="sm"
            onClick={() => setView('day')}
          >
            Día
          </Button>
          <Button
            variant={view === 'week' ? 'secondary' : 'ghost'}
            size="sm"
            onClick={() => setView('week')}
          >
            Semana
          </Button>
        </div>
      </div>

      {error && <p className="mb-3 text-sm text-destructive">{error}</p>}

      <div className="flex overflow-x-auto rounded-lg border bg-background">
        {/* Columna de horas */}
        <div className="w-14 shrink-0 border-r">
          <div style={{ height: HEADER_HEIGHT }} className="border-b" />
          <div className="relative" style={{ height: GRID_HEIGHT }}>
            {hourMarks.map((min) => (
              <span
                key={min}
                className="absolute right-1.5 -translate-y-1/2 text-xs text-muted-foreground first:translate-y-0"
                style={{ top: (min - OPEN_MIN) * PX_PER_MIN }}
              >
                {toHHMM(min)}
              </span>
            ))}
          </div>
        </div>

        {/* Columnas de días */}
        {days.map((day, dayIndex) => {
          const closeMin = closeMinFor(day)
          const isToday = toDateStr(day) === todayStr
          const nowMin = now && isToday ? minutesOf(now) : null

          return (
            <div
              key={toDateStr(day)}
              className={cn(
                'flex-1 border-r last:border-r-0',
                view === 'week' ? 'min-w-32' : 'min-w-64'
              )}
            >
              <div
                className="flex flex-col items-center justify-center border-b"
                style={{ height: HEADER_HEIGHT }}
              >
                <span className="text-xs text-muted-foreground">{DAY_LABELS[day.getDay()]}</span>
                <span
                  className={cn(
                    'flex size-6 items-center justify-center rounded-full text-sm font-medium',
                    isToday && 'bg-primary text-primary-foreground'
                  )}
                >
                  {day.getDate()}
                </span>
              </div>

              <div
                ref={(el) => {
                  columnRefs.current[dayIndex] = el
                }}
                className="relative cursor-pointer"
                style={{ height: GRID_HEIGHT }}
                onClick={(e) => {
                  if (e.target !== e.currentTarget || justDraggedRef.current) return
                  const min = slotAt(e, day)
                  if (min !== null) onSlotClick?.({ date: toDateStr(day), time: toHHMM(min) })
                }}
                onPointerMove={(e) => {
                  if (drag || e.target !== e.currentTarget) return setHover(null)
                  const min = slotAt(e, day)
                  setHover(min === null ? null : { dayIndex, min })
                }}
                onPointerLeave={() => setHover(null)}
              >
                {/* Líneas de hora y media hora */}
                {Array.from({ length: (CLOSE_MIN - OPEN_MIN) / 30 }, (_, i) => (
                  <div
                    key={i}
                    className={cn(
                      'pointer-events-none absolute inset-x-0 border-t',
                      i % 2 === 0 ? 'border-border' : 'border-border/40'
                    )}
                    style={{ top: i * 30 * PX_PER_MIN }}
                  />
                ))}

                {closeMin < CLOSE_MIN && (
                  <div
                    className="pointer-events-none absolute inset-x-0 bg-muted/60"
                    style={{
                      top: (closeMin - OPEN_MIN) * PX_PER_MIN,
                      height: (CLOSE_MIN - closeMin) * PX_PER_MIN,
                    }}
                  />
                )}

                {hover?.dayIndex === dayIndex && (
                  <div
                    className="pointer-events-none absolute inset-x-0.5 rounded-md bg-primary/10 px-1.5 text-xs leading-none text-primary"
                    style={{
                      top: (hover.min - OPEN_MIN) * PX_PER_MIN,
                      height: SLOT_MIN * PX_PER_MIN,
                    }}
                  >
                    {toHHMM(hover.min)}
                  </div>
                )}

                {blocksByDay[dayIndex].map((placed) => {
                  const { appointment, startMin, endMin, lane, lanes } = placed
                  const height = (endMin - startMin) * PX_PER_MIN - 2
                  const category = categoryByTreatment.get(appointment.treatment_id)
                  const isDragging = drag?.id === appointment.id
                  const status = appointment.status
                  const startDate = new Date(2000, 0, 1, 0, startMin)
                  const endDate = new Date(2000, 0, 1, 0, endMin)

                  return (
                    <div
                      key={appointment.id}
                      role="button"
                      tabIndex={0}
                      onPointerDown={(e) => handleBlockPointerDown(e, placed, dayIndex, 'move')}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') setSelectedId(appointment.id)
                      }}
                      className={cn(
                        'absolute cursor-grab touch-none overflow-hidden rounded-md border border-l-4 px-1.5 py-0.5 text-left text-xs leading-tight select-none',
                        (category && CATEGORY_STYLES[category]) || DEFAULT_STYLE,
                        status === 'pending' && 'border-dashed',
                        status === 'cancelled' && 'opacity-50',
                        status === 'completed' && 'opacity-80',
                        selectedId === appointment.id && 'ring-2 ring-primary',
                        isDragging && 'z-20 cursor-grabbing shadow-lg ring-2 ring-primary'
                      )}
                      style={{
                        top: (startMin - OPEN_MIN) * PX_PER_MIN + 1,
                        height,
                        left: `calc(${(lane / lanes) * 100}% + 2px)`,
                        width: `calc(${100 / lanes}% - 4px)`,
                      }}
                    >
                      <div
                        className={cn(
                          'flex items-center gap-1 truncate font-medium',
                          status === 'cancelled' && 'line-through'
                        )}
                      >
                        {status === 'completed' && <Check className="size-3 shrink-0" />}
                        {timeFormatter.format(startDate)} – {timeFormatter.format(endDate)}
                      </div>
                      <div className="truncate">{appointment.patients?.full_name ?? '—'}</div>
                      {height >= 48 && (
                        <div className="truncate opacity-75">
                          {appointment.treatments?.name ?? '—'}
                          {appointment.treatment_variants
                            ? ` · ${appointment.treatment_variants.name}`
                            : ''}
                        </div>
                      )}
                      <div
                        aria-hidden
                        className="absolute inset-x-0 bottom-0 h-2 cursor-ns-resize"
                        onPointerDown={(e) =>
                          handleBlockPointerDown(e, placed, dayIndex, 'resize')
                        }
                      />
                    </div>
                  )
                })}

                {nowMin !== null && nowMin >= OPEN_MIN && nowMin < CLOSE_MIN && (
                  <div
                    className="pointer-events-none absolute inset-x-0 z-10 h-px bg-red-500"
                    style={{ top: (nowMin - OPEN_MIN) * PX_PER_MIN }}
                  >
                    <span className="absolute -top-[3px] -left-1 size-2 rounded-full bg-red-500" />
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {appointments.length === 0 && (
        <p className="mt-4 text-muted-foreground">Todavía no hay citas.</p>
      )}

      <AppointmentPanel
        appointment={selected}
        treatments={treatments}
        onClose={() => setSelectedId(null)}
      />
    </div>
  )
}
