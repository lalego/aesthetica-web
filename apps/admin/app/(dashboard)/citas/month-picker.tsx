'use client'

import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'

const WEEKDAYS = ['Lun.', 'Mar.', 'Mié.', 'Jue.', 'Vie.', 'Sáb.', 'Dom.']

const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()

function mondayOf(date: Date) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  d.setDate(d.getDate() + (d.getDay() === 0 ? -6 : 1 - d.getDay()))
  return d
}

// Número de semana ISO (la semana 1 es la que tiene el primer jueves del año).
function isoWeek(date: Date) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))
  const day = d.getUTCDay() || 7
  d.setUTCDate(d.getUTCDate() + 4 - day)
  const yearStart = Date.UTC(d.getUTCFullYear(), 0, 1)
  return Math.ceil(((d.getTime() - yearStart) / 86_400_000 + 1) / 7)
}

interface MonthPickerProps {
  selected: Date
  /** Null hasta que se monta en el cliente, para no desajustar la hidratación. */
  today: Date | null
  onPick: (day: Date) => void
}

/** Mes desplegable del calendario de escritorio, con el número de semana a la izquierda. */
export function MonthPicker({ selected, today, onPick }: MonthPickerProps) {
  const [cursor, setCursor] = useState(() => new Date(selected.getFullYear(), selected.getMonth(), 1))

  const weeks = useMemo(() => {
    const last = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0)
    const rows: Date[][] = []
    const day = mondayOf(cursor)
    while (day <= last) {
      const row: Date[] = []
      for (let i = 0; i < 7; i++) {
        row.push(new Date(day))
        day.setDate(day.getDate() + 1)
      }
      rows.push(row)
    }
    return rows
  }, [cursor])

  const moveMonth = (direction: 1 | -1) =>
    setCursor((prev) => new Date(prev.getFullYear(), prev.getMonth() + direction, 1))

  const title = cursor.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })

  return (
    <div className="w-80 select-none">
      <div className="mb-3 flex items-center justify-between">
        <button
          type="button"
          onClick={() => moveMonth(-1)}
          aria-label="Mes anterior"
          className="flex size-8 items-center justify-center rounded-md hover:bg-muted"
        >
          <ChevronLeft className="size-4" />
        </button>
        <span className="text-sm font-semibold first-letter:uppercase">{title}</span>
        <button
          type="button"
          onClick={() => moveMonth(1)}
          aria-label="Mes siguiente"
          className="flex size-8 items-center justify-center rounded-md hover:bg-muted"
        >
          <ChevronRight className="size-4" />
        </button>
      </div>

      <div className="grid grid-cols-[3rem_repeat(7,1fr)] text-center">
        <span className="self-center border-r pb-2 text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
          Semana
        </span>
        {WEEKDAYS.map((name) => (
          <span key={name} className="pb-2 text-xs font-medium text-muted-foreground">
            {name}
          </span>
        ))}

        {weeks.map((week) => {
          const isCurrentWeek = !!today && week.some((day) => sameDay(day, today))
          return (
            <div key={week[0].toISOString()} className="contents">
              <span
                className={cn(
                  'flex items-center justify-center border-r text-xs text-muted-foreground',
                  isCurrentWeek && 'font-semibold text-rose-600'
                )}
              >
                {isoWeek(week[0])}
              </span>
              {week.map((day) => {
                const isSelected = sameDay(day, selected)
                const isToday = !!today && sameDay(day, today)
                const inMonth = day.getMonth() === cursor.getMonth()
                return (
                  <button
                    key={day.toISOString()}
                    type="button"
                    onClick={() => onPick(day)}
                    aria-pressed={isSelected}
                    aria-label={day.toLocaleDateString('es-ES', {
                      weekday: 'long',
                      day: 'numeric',
                      month: 'long',
                    })}
                    className="flex h-10 items-center justify-center"
                  >
                    <span
                      className={cn(
                        'flex size-9 items-center justify-center rounded-full text-sm transition-colors',
                        !isSelected && 'hover:bg-muted',
                        // Fuera del mes y domingos (cerrado) en gris
                        (!inMonth || day.getDay() === 0) && 'text-muted-foreground/50',
                        isToday && !isSelected && 'font-semibold text-rose-600',
                        isSelected && 'bg-foreground font-medium text-background'
                      )}
                    >
                      {day.getDate()}
                    </span>
                  </button>
                )
              })}
            </div>
          )
        })}
      </div>
    </div>
  )
}
