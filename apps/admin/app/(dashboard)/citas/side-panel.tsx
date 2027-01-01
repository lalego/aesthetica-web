'use client'

import { Dialog, DialogContent } from '@/components/ui/dialog'

interface SidePanelProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  children: React.ReactNode
}

/** Panel anclado a la derecha (como el de Booksy). El contenido se monta solo al abrir. */
export function SidePanel({ open, onOpenChange, children }: SidePanelProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="top-0 right-0 left-auto flex h-full max-w-md translate-x-0 translate-y-0 flex-col gap-0 rounded-none rounded-l-xl p-0 sm:max-w-md"
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        {open && children}
      </DialogContent>
    </Dialog>
  )
}
