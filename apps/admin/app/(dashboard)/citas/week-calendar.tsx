'use client'

import { useEffect, useMemo, useRef, useState, useSyncExternalStore, useTransition } from 'react'
import { Check, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, MoreVertical } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { cn } from '@/lib/utils'
import type { BillingTreatment } from '@/lib/invoices'
import type { AppointmentRow } from './appointments-table'
import { updateAppointmentSlot } from './actions'
import { AppointmentPanel } from './appointment-panel'
import type { VariantOption } from './new-appointment-dialog'
import { MonthPicker } from './month-picker'
import type { AppointmentDraft } from './new-appointment-dialog'

const SLOT_MIN = 15
const OPEN_MIN = 10 * 60
const CLOSE_MIN = 20 * 60 // Lun–Vie; Sábado cierra a las 18:00; domingo cerrado
const SAT_CLOSE_MIN = 18 * 60
const HEADER_HEIGHT = 48
const MONTH_CHIPS = 4 // citas visibles por día en la vista Mes
const LONG_PRESS_MS = 350 // en el móvil, mantener pulsada una cita para moverla

// Escritorio: 10–20 h a 64 px/hora. Móvil (estilo Booksy): 9–21 h, 75 px/hora y con
// las horas fuera de horario rayadas.
const DESKTOP = { pxPerMin: 64 / 60, gridStart: OPEN_MIN, gridEnd: CLOSE_MIN }
const MOBILE = { pxPerMin: 1.25, gridStart: 9 * 60, gridEnd: 21 * 60 }

const DAY_LABELS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']
const STRIP_LABELS = ['LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB', 'DOM']

// Color por categoría del tratamiento; el estado se distingue por el estilo del borde y el texto.
const CATEGORY_STYLES: Record<string, string> = {
  facial: 'border-l-rose-500 bg-rose-50 text-rose-950 dark:bg-rose-500/15 dark:text-rose-100',
  corporal: 'border-l-sky-500 bg-sky-50 text-sky-950 dark:bg-sky-500/15 dark:text-sky-100',
  laser: 'border-l-violet-500 bg-violet-50 text-violet-950 dark:bg-violet-500/15 dark:text-violet-100',
  capilar: 'border-l-teal-500 bg-teal-50 text-teal-950 dark:bg-teal-500/15 dark:text-teal-100',
  bienestar: 'border-l-amber-500 bg-amber-50 text-amber-950 dark:bg-amber-500/15 dark:text-amber-100',
}
const DEFAULT_STYLE = 'border-l-neutral-400 bg-neutral-100 text-neutral-900'

// Móvil: bloques de color sólido, como en Booksy.
const MOBILE_CATEGORY_STYLES: Record<string, string> = {
  facial: 'bg-rose-300',
  corporal: 'bg-sky-300',
  laser: 'bg-violet-300',
  capilar: 'bg-teal-300',
  bienestar: 'bg-lime-400',
}
// Puntos de color bajo cada día en el móvil.
const DOT_STYLES: Record<string, string> = {
  facial: 'bg-rose-500',
  corporal: 'bg-sky-500',
  laser: 'bg-violet-500',
  capilar: 'bg-teal-500',
  bienestar: 'bg-lime-500',
}

const MOBILE_DEFAULT_STYLE = 'bg-neutral-300'

const HATCH_STYLE: React.CSSProperties = {
  backgroundColor: 'rgb(0 0 0 / 0.02)',
  backgroundImage:
    'repeating-linear-gradient(135deg, transparent 0, transparent 4px, rgb(0 0 0 / 0.07) 4px, rgb(0 0 0 / 0.07) 5px)',
}

const pad = (n: number) => String(n).padStart(2, '0')
const toDateStr = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const toHHMM = (min: number) => `${pad(Math.floor(min / 60))}:${pad(min % 60)}`
const minutesOf = (d: Date) => d.getHours() * 60 + d.getMinutes()
const closeMinFor = (day: Date) =>
  day.getDay() === 0 ? OPEN_MIN : day.getDay() === 6 ? SAT_CLOSE_MIN : CLOSE_MIN // domingo: nada abierto
const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)
const snap = (minutes: number) => Math.round(minutes / SLOT_MIN) * SLOT_MIN
const sameDay = (a: Date, b: Date) => toDateStr(a) === toDateStr(b)

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

// En escritorio el estudio no abre los domingos y la navegación los salta.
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

const MONTHS_SHORT = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']
const MONTHS_LONG = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']
const shortDate = (d: Date) => `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}.`

const timeFormatter = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit' })

// Igual que el breakpoint `md` de Tailwind. En el servidor (y en la hidratación) es falso:
// el HTML inicial es el de escritorio y el móvil cambia justo después.
const MOBILE_QUERY = '(max-width: 767.98px)'
function useIsMobile() {
  return useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia(MOBILE_QUERY)
      query.addEventListener('change', onChange)
      return () => query.removeEventListener('change', onChange)
    },
    () => window.matchMedia(MOBILE_QUERY).matches,
    () => false
  )
}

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
  /** Con ratón, desde el primer momento; con el dedo, tras mantener pulsado. */
  armed: boolean
  moved: boolean
  last: DragPreview
}

interface WeekCalendarProps {
  appointments: AppointmentRow[]
  treatments: BillingTreatment[]
  variants: VariantOption[]
  /** Se llama al pulsar un hueco libre: abre el panel de nueva cita con esa fecha y hora. */
  onSlotClick?: (draft: AppointmentDraft) => void
  /** Móvil: el menú de la cabecera ofrece pasar a la lista de citas. */
  onShowList?: () => void
}

export function WeekCalendar({
  appointments,
  treatments,
  variants,
  onSlotClick,
  onShowList,
}: WeekCalendarProps) {
  const isMobile = useIsMobile()
  const { pxPerMin, gridStart, gridEnd } = isMobile ? MOBILE : DESKTOP
  const gridHeight = (gridEnd - gridStart) * pxPerMin

  const [date, setDate] = useState(() => skipSunday(new Date()))
  const [view, setView] = useState<'day' | 'week' | 'month'>('week')
  const [mobileView, setMobileView] = useState<'day' | 'week' | 'month'>('day')
  const [monthOpen, setMonthOpen] = useState(false)
  const [pickerOpen, setPickerOpen] = useState(false)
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
  const swipeStartX = useRef<number | null>(null)

  // La hora actual se calcula en el cliente para que el primer render coincida con el del servidor.
  useEffect(() => {
    const first = setTimeout(() => setNow(new Date()), 0)
    const timer = setInterval(() => setNow(new Date()), 60_000)
    return () => {
      clearTimeout(first)
      clearInterval(timer)
    }
  }, [])

  // Con el dedo, una vez mantenida la pulsación hay que impedir que la página haga scroll
  // mientras se arrastra la cita. Tiene que ser un listener no pasivo.
  useEffect(() => {
    const blockScroll = (event: TouchEvent) => {
      if (dragRef.current?.armed) event.preventDefault()
    }
    window.addEventListener('touchmove', blockScroll, { passive: false })
    return () => window.removeEventListener('touchmove', blockScroll)
  }, [])

  const effectiveView = isMobile ? mobileView : view
  // Cabecera con el día de cada columna: siempre en escritorio; en el móvil, solo en la semana.
  const showColHeader = !isMobile || effectiveView === 'week'
  const headerHeight = showColHeader ? HEADER_HEIGHT : 0

  const days = useMemo(() => {
    if (effectiveView === 'day') return [date]
    const monday = startOfWeek(date)
    return Array.from({ length: 6 }, (_, i) => {
      const d = new Date(monday)
      d.setDate(monday.getDate() + i)
      return d
    })
  }, [date, effectiveView])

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
      if (startMin < gridStart || startMin >= gridEnd) continue

      byDay[dayIndex].push({ appointment, startMin, endMin: startMin + duration })
    }

    return byDay.map(layoutLanes)
  }, [appointments, days, drag, overrides, gridStart, gridEnd])

  const step = (direction: 1 | -1) => {
    setDate((prev) => {
      if (effectiveView === 'month') {
        const lastDay = new Date(prev.getFullYear(), prev.getMonth() + direction + 1, 0).getDate()
        return new Date(prev.getFullYear(), prev.getMonth() + direction, Math.min(prev.getDate(), lastDay))
      }
      const next = new Date(prev)
      next.setDate(prev.getDate() + (effectiveView === 'week' ? 7 * direction : direction))
      return skipSunday(next, direction)
    })
  }

  const monthPrefix = `${date.getFullYear()}-${pad(date.getMonth() + 1)}`
  const monthCount = appointments.filter((a) => toDateStr(new Date(a.scheduled_at)).startsWith(monthPrefix)).length
  const desktopTitle =
    effectiveView === 'month'
      ? `${MONTHS_LONG[date.getMonth()]} ${date.getFullYear()}`
      : effectiveView === 'day'
        ? `${DAY_LABELS[date.getDay()]}., ${shortDate(date)}`
        : `${shortDate(days[0])} – ${shortDate(days[days.length - 1])}`
  // Citas del periodo que se ve (día, semana o mes), contando todas igual que en el mes.
  const rangeKeys = new Set(days.map(toDateStr))
  const rangeCount =
    effectiveView === 'month'
      ? monthCount
      : appointments.filter((a) => rangeKeys.has(toDateStr(new Date(a.scheduled_at)))).length
  const desktopHours =
    effectiveView === 'day' && date.getDay() === 0 && rangeCount === 0
      ? 'Cerrado'
      : `${rangeCount} ${rangeCount === 1 ? 'cita' : 'citas'}`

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
    const isTouch = event.pointerType === 'touch'
    if (!isTouch) event.preventDefault()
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
      armed: !isTouch,
      moved: false,
      last: { id: placed.appointment.id, dayIndex, startMin: placed.startMin, duration },
    }
    dragRef.current = state

    // Con el dedo, el arrastre solo empieza tras mantener pulsado: antes de eso, un
    // movimiento es un scroll de la página.
    let holdTimer: ReturnType<typeof setTimeout> | undefined
    if (isTouch) {
      holdTimer = setTimeout(() => {
        state.armed = true
        navigator.vibrate?.(10)
        setDrag(state.last)
      }, LONG_PRESS_MS)
    }

    const columnAt = (clientX: number) => {
      const rects = columnRefs.current
        .slice(0, days.length)
        .map((el) => el?.getBoundingClientRect())
      const found = rects.findIndex((r) => r && clientX >= r.left && clientX < r.right)
      if (found !== -1) return found
      const first = rects[0]
      return first && clientX < first.left ? 0 : days.length - 1
    }

    const teardown = () => {
      clearTimeout(holdTimer)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onCancel)
      dragRef.current = null
    }

    const onMove = (ev: PointerEvent) => {
      const dx = ev.clientX - state.startX
      const dy = ev.clientY - state.startY
      if (!state.armed) {
        // Se movió antes de tiempo: es un scroll, no un arrastre.
        if (Math.hypot(dx, dy) > 8) {
          teardown()
          setDrag(null)
        }
        return
      }
      if (!state.moved && Math.hypot(dx, dy) < 5) return
      state.moved = true

      const deltaMin = snap(dy / pxPerMin)
      if (state.mode === 'move') {
        const target = columnAt(ev.clientX)
        const startMin = clamp(
          state.origStartMin + deltaMin,
          OPEN_MIN,
          Math.max(OPEN_MIN, closeMinFor(days[target]) - SLOT_MIN)
        )
        state.last = { id: state.id, dayIndex: target, startMin, duration: state.origDuration }
      } else {
        const maxDuration = Math.max(
          SLOT_MIN,
          closeMinFor(days[state.origDayIndex]) - state.origStartMin
        )
        const next = clamp(state.origDuration + deltaMin, SLOT_MIN, maxDuration)
        state.last = {
          id: state.id,
          dayIndex: state.origDayIndex,
          startMin: state.origStartMin,
          duration: next,
        }
      }
      setDrag(state.last)
    }

    const onUp = () => {
      teardown()
      setDrag(null)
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
    const onCancel = () => {
      teardown()
      setDrag(null)
    }

    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onCancel)
  }

  const slotAt = (event: React.PointerEvent | React.MouseEvent, day: Date) => {
    const rect = event.currentTarget.getBoundingClientRect()
    const min = gridStart + Math.floor((event.clientY - rect.top) / pxPerMin / SLOT_MIN) * SLOT_MIN
    return min >= OPEN_MIN && min < closeMinFor(day) ? min : null
  }

  const selected = selectedId ? (appointments.find((a) => a.id === selectedId) ?? null) : null
  const todayStr = now ? toDateStr(now) : null
  const labelStep = isMobile ? SLOT_MIN : 60
  const labelMarks = Array.from(
    { length: Math.ceil((gridEnd - gridStart) / labelStep) },
    (_, i) => gridStart + i * labelStep
  )
  const lineStep = isMobile ? SLOT_MIN : 30
  const lineCount = Math.ceil((gridEnd - gridStart) / lineStep)

  // ── Cabecera móvil (estilo Booksy) ───────────────────────────────────────

  const monday = startOfWeek(date)
  const stripDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday)
    d.setDate(monday.getDate() + i)
    return d
  })
  const byDate = useMemo(() => {
    const active = overrides.base === appointments ? overrides.map : {}
    const map = new Map<string, { appointment: AppointmentRow; start: Date }[]>()
    for (const appointment of appointments) {
      const start = new Date(active[appointment.id]?.scheduled_at ?? appointment.scheduled_at)
      const key = toDateStr(start)
      const list = map.get(key) ?? []
      list.push({ appointment, start })
      map.set(key, list)
    }
    for (const list of map.values()) list.sort((a, b) => a.start.getTime() - b.start.getTime())
    return map
  }, [appointments, overrides])
  const monthWeeks = useMemo(() => {
    const first = new Date(date.getFullYear(), date.getMonth(), 1)
    const last = new Date(date.getFullYear(), date.getMonth() + 1, 0)
    const weeks: Date[][] = []
    const cursor = startOfWeek(first)
    while (cursor <= last) {
      const week: Date[] = []
      for (let i = 0; i < 7; i++) {
        week.push(new Date(cursor))
        cursor.setDate(cursor.getDate() + 1)
      }
      weeks.push(week)
    }
    return weeks
  }, [date])

  const moveMonth = (direction: 1 | -1) => {
    setDate((prev) => {
      const lastDay = new Date(prev.getFullYear(), prev.getMonth() + direction + 1, 0).getDate()
      return new Date(
        prev.getFullYear(),
        prev.getMonth() + direction,
        Math.min(prev.getDate(), lastDay)
      )
    })
  }

  const pickDay = (day: Date) => {
    setDate(day)
    setMonthOpen(false)
  }

  // Hasta tres puntos del color de la categoría de las citas activas del día.
  const dotsOf = (key: string) => (
    <span className="flex h-1.5 gap-0.5" aria-hidden>
      {(byDate.get(key) ?? [])
        .filter((item) => item.appointment.status !== 'cancelled')
        .slice(0, 3)
        .map(({ appointment }) => (
          <span
            key={appointment.id}
            className={cn(
              'size-1.5 rounded-full',
              DOT_STYLES[categoryByTreatment.get(appointment.treatment_id) ?? ''] ?? 'bg-neutral-500'
            )}
          />
        ))}
    </span>
  )

  const dayCell = (day: Date, dimmed = false) => {
    const isSelected = sameDay(day, date)
    const isToday = toDateStr(day) === todayStr
    return (
      <button
        key={toDateStr(day)}
        type="button"
        onClick={() => pickDay(day)}
        aria-label={day.toLocaleDateString('es-ES', {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
        })}
        aria-pressed={isSelected}
        className="flex h-14 flex-col items-center justify-center gap-0.5"
      >
        <span
          className={cn(
            'flex size-10 items-center justify-center rounded-full text-lg',
            isSelected && 'bg-foreground font-medium text-background',
            !isSelected && isToday && 'bg-rose-100 font-medium text-rose-700',
            !isSelected && !isToday && dimmed && 'text-muted-foreground/40'
          )}
        >
          {day.getDate()}
        </span>
        {dotsOf(toDateStr(day))}
      </button>
    )
  }

  const mobileTitle = todayStr && toDateStr(date) === todayStr
    ? 'Hoy'
    : date.toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' })
  const dayCount = byDate.get(toDateStr(date))?.length ?? 0
  const mobileHours = [
    date.getDay() === 0 ? 'Cerrado' : `${toHHMM(OPEN_MIN)} - ${toHHMM(closeMinFor(date))}`,
    `${effectiveView === 'week' ? rangeCount : dayCount} ${(effectiveView === 'week' ? rangeCount : dayCount) === 1 ? 'cita' : 'citas'}`,
  ].join(' · ')

  const mobileMenu = (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="secondary" size="icon-lg" className="size-11" aria-label="Más opciones">
          <MoreVertical className="size-5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={() => setDate(startOfDay(new Date()))}>Ir a hoy</DropdownMenuItem>
        {(['day', 'week', 'month'] as const)
          .filter((option) => option !== effectiveView)
          .map((option) => (
            <DropdownMenuItem
              key={option}
              onSelect={() => {
                setMonthOpen(false)
                setMobileView(option)
              }}
            >
              {option === 'day' ? 'Ver día' : option === 'week' ? 'Ver semana' : 'Ver mes'}
            </DropdownMenuItem>
          ))}
        <DropdownMenuItem onSelect={() => onShowList?.()}>Ver como lista</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )

  const mobileMonthHeader = (
    <div className="sticky -top-4 z-30 -mx-4 -mt-4 border-b bg-background px-4 pt-3 pb-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon-lg" aria-label="Mes anterior" onClick={() => moveMonth(-1)}>
            <ChevronLeft />
          </Button>
          <div className="flex flex-col items-center leading-tight">
            <span className="text-xl font-semibold">
              {MONTHS_LONG[date.getMonth()]} {date.getFullYear()}
            </span>
            <span className="text-sm text-foreground/80">
              {monthCount} {monthCount === 1 ? 'cita' : 'citas'}
            </span>
          </div>
          <Button variant="ghost" size="icon-lg" aria-label="Mes siguiente" onClick={() => moveMonth(1)}>
            <ChevronRight />
          </Button>
        </div>
        {mobileMenu}
      </div>
      <div className="mt-2 grid grid-cols-7 text-center text-xs text-muted-foreground">
        {STRIP_LABELS.map((name) => (
          <span key={name}>{name}</span>
        ))}
      </div>
    </div>
  )

  const mobileHeader = (
    <div className="sticky -top-4 z-30 -mx-4 -mt-4 border-b bg-background px-4 pt-3 pb-1">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => setMonthOpen((open) => !open)}
          aria-expanded={monthOpen}
          className="flex flex-col items-start text-left"
        >
          <span className="flex items-center gap-1.5 text-xl font-semibold">
            {mobileTitle}
            {monthOpen ? <ChevronUp className="size-5" /> : <ChevronDown className="size-5" />}
          </span>
          <span className="text-sm text-foreground/80">{mobileHours}</span>
        </button>

        {mobileMenu}
      </div>

      {monthOpen && (
        <div className="mt-2 flex items-center justify-between">
          <Button variant="ghost" size="icon-lg" aria-label="Mes anterior" onClick={() => moveMonth(-1)}>
            <ChevronLeft />
          </Button>
          <span className="text-sm font-medium first-letter:uppercase">
            {date.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })}
          </span>
          <Button variant="ghost" size="icon-lg" aria-label="Mes siguiente" onClick={() => moveMonth(1)}>
            <ChevronRight />
          </Button>
        </div>
      )}

      <div className="mt-3 grid grid-cols-7 text-center text-xs text-muted-foreground">
        {STRIP_LABELS.map((name) => (
          <span key={name}>{name}</span>
        ))}
      </div>

      {/* Tira de la semana; deslizar a los lados cambia de semana. */}
      <div
        className="grid grid-cols-7 text-center"
        onTouchStart={(e) => {
          swipeStartX.current = e.touches[0].clientX
        }}
        onTouchEnd={(e) => {
          const start = swipeStartX.current
          swipeStartX.current = null
          if (start === null) return
          const dx = e.changedTouches[0].clientX - start
          if (Math.abs(dx) > 50) {
            setDate((prev) => {
              const next = new Date(prev)
              next.setDate(prev.getDate() + (dx < 0 ? 7 : -7))
              return next
            })
          }
        }}
      >
        {monthOpen
          ? monthWeeks.flat().map((day) => dayCell(day, day.getMonth() !== date.getMonth()))
          : stripDays.map((day) => dayCell(day))}
      </div>
    </div>
  )

  // ── Vista Mes (escritorio) ───────────────────────────────────────────────

  const goToDay = (day: Date) => {
    setDate(day)
    setView('day')
  }

  const monthCells = monthWeeks.map((week) =>
    week.map((day) => {
      const key = toDateStr(day)
      return { day, key, items: byDate.get(key) ?? [] }
    })
  )

  const monthGrid = (
    <div className="overflow-hidden rounded-lg border bg-background">
      <div className="grid grid-cols-7 border-b bg-muted/30 text-center text-xs font-medium text-muted-foreground">
        {STRIP_LABELS.map((name) => (
          <span key={name} className="py-2">
            {name}
          </span>
        ))}
      </div>
      {monthCells.map((week) => (
        <div key={week[0].key} className="grid grid-cols-7 border-b last:border-b-0">
          {week.map(({ day, key, items }) => {
            const inMonth = day.getMonth() === date.getMonth()
            const isToday = key === todayStr
            return (
              <div
                key={key}
                role="button"
                tabIndex={0}
                aria-label={day.toLocaleDateString('es-ES', {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                })}
                onClick={() => goToDay(day)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') goToDay(day)
                }}
                className={cn(
                  'min-h-32 cursor-pointer border-r p-1.5 last:border-r-0 hover:bg-muted/40',
                  !inMonth && 'bg-muted/30 text-muted-foreground'
                )}
                style={day.getDay() === 0 ? HATCH_STYLE : undefined}
              >
                <div className="mb-1 flex justify-end">
                  <span
                    className={cn(
                      'flex size-6 items-center justify-center rounded-full text-sm',
                      isToday && 'bg-primary font-medium text-primary-foreground'
                    )}
                  >
                    {day.getDate()}
                  </span>
                </div>
                <div className="space-y-0.5">
                  {items.slice(0, MONTH_CHIPS).map(({ appointment, start }) => {
                    const category = categoryByTreatment.get(appointment.treatment_id)
                    return (
                      <button
                        key={appointment.id}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          setSelectedId(appointment.id)
                        }}
                        className={cn(
                          'block w-full truncate rounded border border-l-4 px-1 py-0.5 text-left text-xs',
                          (category && CATEGORY_STYLES[category]) || DEFAULT_STYLE,
                          appointment.status === 'pending' && 'border-dashed',
                          appointment.status === 'cancelled' && 'line-through opacity-50',
                          appointment.status === 'completed' && 'opacity-80'
                        )}
                      >
                        <span className="font-medium">{timeFormatter.format(start)}</span>{' '}
                        {appointment.patients?.full_name ?? '—'}
                      </button>
                    )
                  })}
                  {items.length > MONTH_CHIPS && (
                    <div className="px-1 text-xs text-muted-foreground">
                      +{items.length - MONTH_CHIPS} más
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      ))}
    </div>
  )

  const mobileMonthGrid = (
    <div className="-mx-4 mt-1 border-t">
      {monthCells.map((week) => (
        <div key={week[0].key} className="grid grid-cols-7">
          {week.map(({ day, key, items }) => {
            const inMonth = day.getMonth() === date.getMonth()
            const isToday = key === todayStr
            return (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setDate(day)
                  setMobileView('day')
                }}
                aria-label={day.toLocaleDateString('es-ES', {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                })}
                className={cn(
                  'flex min-h-20 flex-col items-center gap-1 border-r border-b p-1 pt-2 last:border-r-0',
                  !inMonth && 'bg-muted/30 text-muted-foreground/60'
                )}
                style={day.getDay() === 0 ? HATCH_STYLE : undefined}
              >
                <span
                  className={cn(
                    'flex size-8 items-center justify-center rounded-full text-base',
                    isToday && 'bg-primary font-medium text-primary-foreground'
                  )}
                >
                  {day.getDate()}
                </span>
                {items.length > 0 && <span className="text-xs font-semibold">{items.length}</span>}
                {dotsOf(key)}
              </button>
            )
          })}
        </div>
      ))}
    </div>
  )

  return (
    <div className={cn(isMobile && 'pb-28')}>
      {isMobile ? (
        effectiveView === 'month' ? mobileMonthHeader : mobileHeader
      ) : (
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <Button variant="outline" size="icon" onClick={() => step(-1)} aria-label="Anterior">
            <ChevronLeft />
          </Button>
          <Popover open={pickerOpen} onOpenChange={setPickerOpen}>
            <PopoverTrigger asChild>
              <button
                type="button"
                className="flex h-10 min-w-44 flex-col items-center justify-center rounded-lg border bg-background px-3 leading-tight hover:bg-muted"
              >
                <span className="flex items-center gap-1 text-sm font-semibold">
                  {desktopTitle}
                  <ChevronDown className="size-4 text-muted-foreground" />
                </span>
                <span className="text-xs text-muted-foreground">{desktopHours}</span>
              </button>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-auto">
              <MonthPicker
                selected={date}
                today={now}
                onPick={(day) => {
                  setDate(skipSunday(day))
                  setPickerOpen(false)
                }}
              />
            </PopoverContent>
          </Popover>
          <Button variant="outline" size="icon" onClick={() => step(1)} aria-label="Siguiente">
            <ChevronRight />
          </Button>
          <Button variant="outline" onClick={() => setDate(skipSunday(new Date()))}>
            Hoy
          </Button>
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
            <Button
              variant={view === 'month' ? 'secondary' : 'ghost'}
              size="sm"
              onClick={() => setView('month')}
            >
              Mes
            </Button>
          </div>
        </div>
      )}

      {error && <p className={cn('mb-3 text-sm text-destructive', isMobile && 'mt-3')}>{error}</p>}
      {isMobile && isSaving && <p className="mt-2 text-xs text-muted-foreground">Guardando…</p>}

      {effectiveView === 'month' ? (
        isMobile ? mobileMonthGrid : monthGrid
      ) : (
      <div
        className={cn(
          'flex overflow-x-auto bg-background',
          isMobile ? '-mx-4 mt-2' : 'rounded-lg border'
        )}
      >
        {/* Columna de horas */}
        <div className={cn('shrink-0', isMobile ? 'w-12' : 'w-14', showColHeader && 'border-r')}>
          {showColHeader && <div style={{ height: headerHeight }} className="border-b" />}
          <div className="relative" style={{ height: gridHeight }}>
            {labelMarks.map((min) => {
              const isHour = min % 60 === 0
              return (
                <span
                  key={min}
                  className={cn(
                    'absolute right-1.5 -translate-y-1/2 text-muted-foreground',
                    isMobile ? (isHour ? 'text-xs' : 'text-[11px] opacity-80') : 'text-xs',
                    min === gridStart && 'translate-y-0'
                  )}
                  style={{ top: (min - gridStart) * pxPerMin }}
                >
                  {isMobile ? (isHour ? `${min / 60}:00` : String(min % 60)) : toHHMM(min)}
                </span>
              )
            })}
          </div>
        </div>

        {/* Columnas de días */}
        {days.map((day, dayIndex) => {
          const closeMin = closeMinFor(day)
          const isToday = toDateStr(day) === todayStr
          const nowMin = now && isToday ? minutesOf(now) : null
          const hatches: [number, number][] = []
          if (gridStart < OPEN_MIN) hatches.push([gridStart, OPEN_MIN])
          if (closeMin < gridEnd) hatches.push([closeMin, gridEnd])

          return (
            <div
              key={toDateStr(day)}
              className={cn(
                'flex-1',
                showColHeader && 'border-r last:border-r-0',
                !isMobile
                  ? effectiveView === 'week'
                    ? 'min-w-32'
                    : 'min-w-64'
                  : effectiveView === 'week' && 'min-w-28'
              )}
            >
              {showColHeader && (
                <div
                  className="flex flex-col items-center justify-center border-b"
                  style={{ height: headerHeight }}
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
              )}

              <div
                ref={(el) => {
                  columnRefs.current[dayIndex] = el
                }}
                className="relative cursor-pointer"
                style={{ height: gridHeight }}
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
                {/* Líneas: cada hora sólida y, en móvil, cada 15 min discontinuas */}
                {Array.from({ length: lineCount }, (_, i) => {
                  const min = gridStart + i * lineStep
                  const isHour = min % 60 === 0
                  return (
                    <div
                      key={i}
                      className={cn(
                        'pointer-events-none absolute inset-x-0 border-t',
                        isHour
                          ? 'border-border'
                          : isMobile
                            ? 'border-dashed border-border/70'
                            : 'border-border/40'
                      )}
                      style={{ top: i * lineStep * pxPerMin }}
                    />
                  )
                })}

                {/* Fuera de horario, rayado */}
                {hatches.map(([from, to]) => (
                  <div
                    key={from}
                    className="pointer-events-none absolute inset-x-0"
                    style={{
                      ...HATCH_STYLE,
                      top: (from - gridStart) * pxPerMin,
                      height: (to - from) * pxPerMin,
                    }}
                  />
                ))}

                {hover?.dayIndex === dayIndex && !isMobile && (
                  <div
                    className="pointer-events-none absolute inset-x-0.5 rounded-md bg-primary/10 px-1.5 text-xs leading-none text-primary"
                    style={{
                      top: (hover.min - gridStart) * pxPerMin,
                      height: SLOT_MIN * pxPerMin,
                    }}
                  >
                    {toHHMM(hover.min)}
                  </div>
                )}

                {blocksByDay[dayIndex].map((placed) => {
                  const { appointment, startMin, endMin, lane, lanes } = placed
                  const height = (endMin - startMin) * pxPerMin - 2
                  // Citas cortas (p. ej. 30 min): hora y paciente en una línea y el servicio debajo,
                  // con el texto más ajustado para que quepa todo.
                  const compact = height < (isMobile ? 60 : 50)
                  const narrow = effectiveView === 'week' // columnas estrechas: solo la hora de inicio
                  const category = categoryByTreatment.get(appointment.treatment_id)
                  const isDragging = drag?.id === appointment.id
                  const status = appointment.status
                  const startDate = new Date(2000, 0, 1, 0, startMin)
                  const endDate = new Date(2000, 0, 1, 0, endMin)
                  const service = [
                    appointment.treatments?.name,
                    appointment.treatment_variants?.name,
                  ]
                    .filter(Boolean)
                    .join(' · ')

                  return (
                    <div
                      key={appointment.id}
                      role="button"
                      tabIndex={0}
                      onPointerDown={(e) => handleBlockPointerDown(e, placed, dayIndex, 'move')}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') setSelectedId(appointment.id)
                      }}
                      onContextMenu={(e) => e.preventDefault()}
                      className={cn(
                        'absolute cursor-grab touch-manipulation overflow-hidden text-left leading-tight select-none [-webkit-touch-callout:none]',
                        isMobile
                          ? cn(
                              effectiveView === 'week' ? 'px-1.5 py-1 text-xs text-neutral-900' : 'px-3 py-1.5 text-sm text-neutral-900',
                              (category && MOBILE_CATEGORY_STYLES[category]) || MOBILE_DEFAULT_STYLE,
                              status === 'pending' &&
                                'outline-2 -outline-offset-2 outline-dashed outline-neutral-700/60'
                            )
                          : cn(
                              'rounded-md border border-l-4 px-1.5 py-0.5 text-xs',
                              (category && CATEGORY_STYLES[category]) || DEFAULT_STYLE,
                              status === 'pending' && 'border-dashed'
                            ),
                        compact &&
                          (isMobile
                            ? 'py-px text-xs leading-[14px]'
                            : 'py-px text-[11px] leading-[13px]'),
                        status === 'cancelled' && 'opacity-50',
                        status === 'completed' && 'opacity-80',
                        selectedId === appointment.id && 'ring-2 ring-primary',
                        isDragging && 'z-20 cursor-grabbing shadow-lg ring-2 ring-primary'
                      )}
                      style={{
                        top: (startMin - gridStart) * pxPerMin + 1,
                        height,
                        left: `calc(${(lane / lanes) * 100}% + ${isMobile ? 1 : 2}px)`,
                        width: `calc(${100 / lanes}% - ${isMobile ? 2 : 4}px)`,
                      }}
                    >
                      {compact ? (
                        <>
                          <div
                            className={cn(
                              'flex items-center gap-1 truncate',
                              status === 'cancelled' && 'line-through'
                            )}
                          >
                            {status === 'completed' && <Check className="size-3 shrink-0" />}
                            <span className="shrink-0 font-semibold">
                              {narrow
                                ? timeFormatter.format(startDate)
                                : `${timeFormatter.format(startDate)} – ${timeFormatter.format(endDate)}`}
                            </span>
                            <span className="truncate">· {appointment.patients?.full_name ?? '—'}</span>
                          </div>
                          {height >= 26 && <div className="truncate opacity-80">{service || '—'}</div>}
                        </>
                      ) : (
                        <>
                          <div
                            className={cn(
                              'flex items-center gap-1 truncate font-semibold',
                              !isMobile && 'font-medium',
                              status === 'cancelled' && 'line-through'
                            )}
                          >
                            {status === 'completed' && (
                              <Check className={cn('shrink-0', isMobile ? 'size-4' : 'size-3')} />
                            )}
                            {timeFormatter.format(startDate)} – {timeFormatter.format(endDate)}
                          </div>
                          {isMobile ? (
                            <div className="truncate">
                              {appointment.patients?.full_name ?? '—'}
                              {service && height >= 40 && effectiveView !== 'week' ? ` • ${service}` : ''}
                            </div>
                          ) : (
                            <>
                              <div className="truncate">{appointment.patients?.full_name ?? '—'}</div>
                              {height >= 48 && <div className="truncate opacity-75">{service || '—'}</div>}
                            </>
                          )}
                        </>
                      )}
                      <div
                        aria-hidden
                        className="absolute inset-x-0 bottom-0 h-5 cursor-ns-resize touch-none md:h-2"
                        onPointerDown={(e) =>
                          handleBlockPointerDown(e, placed, dayIndex, 'resize')
                        }
                      />
                    </div>
                  )
                })}

                {nowMin !== null && nowMin >= gridStart && nowMin < gridEnd && (
                  <div
                    className="pointer-events-none absolute inset-x-0 z-10 h-px bg-red-500"
                    style={{ top: (nowMin - gridStart) * pxPerMin }}
                  >
                    <span className="absolute -top-[3px] -left-1 size-2 rounded-full bg-red-500" />
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>
      )}

      {appointments.length === 0 && (
        <p className="mt-4 text-muted-foreground">Todavía no hay citas.</p>
      )}

      {/* Volver a hoy (móvil) */}
      {isMobile && effectiveView !== 'month' && todayStr && toDateStr(date) !== todayStr && (
        <button
          type="button"
          onClick={() => setDate(new Date())}
          className="fixed bottom-7 left-1/2 z-20 h-10 -translate-x-1/2 rounded-full border bg-background px-4 text-sm font-semibold shadow-md"
        >
          HOY
        </button>
      )}

      <AppointmentPanel
        appointment={selected}
        treatments={treatments}
        variants={variants}
        onClose={() => setSelectedId(null)}
      />
    </div>
  )
}
