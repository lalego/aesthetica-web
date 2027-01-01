'use client'

import { useState } from 'react'
import { Calendar, List, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { AppointmentsTable, type AppointmentRow } from './appointments-table'
import {
  NewAppointmentPanel,
  type AppointmentDraft,
  type BookableTreatment,
  type PatientOption,
  type VariantOption,
} from './new-appointment-dialog'
import { WeekCalendar } from './week-calendar'

interface CitasViewProps {
  appointments: AppointmentRow[]
  treatments: BookableTreatment[]
  patients: PatientOption[]
  variants: VariantOption[]
}

export function CitasView({ appointments, treatments, patients, variants }: CitasViewProps) {
  const [mode, setMode] = useState<'calendar' | 'list'>('calendar')
  const [panelOpen, setPanelOpen] = useState(false)
  const [draft, setDraft] = useState<AppointmentDraft | null>(null)

  const openPanel = (next: AppointmentDraft | null) => {
    setDraft(next)
    setPanelOpen(true)
  }

  return (
    <div>
      <div className="mb-4 flex justify-end gap-1">
        <Button size="sm" className="mr-2" onClick={() => openPanel(null)}>
          <Plus />
          Nueva cita
        </Button>
        <Button
          variant={mode === 'calendar' ? 'secondary' : 'ghost'}
          size="sm"
          onClick={() => setMode('calendar')}
        >
          <Calendar />
          Calendario
        </Button>
        <Button
          variant={mode === 'list' ? 'secondary' : 'ghost'}
          size="sm"
          onClick={() => setMode('list')}
        >
          <List />
          Lista
        </Button>
      </div>

      {mode === 'calendar' ? (
        <WeekCalendar appointments={appointments} treatments={treatments} onSlotClick={openPanel} />
      ) : (
        <AppointmentsTable appointments={appointments} treatments={treatments} />
      )}

      <NewAppointmentPanel
        open={panelOpen}
        onOpenChange={setPanelOpen}
        draft={draft}
        patients={patients}
        treatments={treatments}
        variants={variants}
      />
    </div>
  )
}
