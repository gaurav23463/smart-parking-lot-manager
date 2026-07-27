'use client'

import { useEffect, useMemo, useState } from 'react'
import { Car } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useDashboardRefresh } from '@/lib/use-dashboard-refresh'

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8080'

type SlotStatus = 'available' | 'occupied' | 'reserved' | 'disabled'
type Slot = { id: string; status: SlotStatus }

const legend: { status: SlotStatus; label: string; dot: string }[] = [
  { status: 'available', label: 'Available', dot: 'bg-accent' },
  { status: 'occupied', label: 'Occupied', dot: 'bg-primary' },
  { status: 'reserved', label: 'Reserved', dot: 'bg-warning' },
  { status: 'disabled', label: 'Accessible', dot: 'bg-muted-foreground' },
]

const slotStyles: Record<SlotStatus, string> = {
  available:
    'border-accent/40 bg-accent/10 text-accent hover:bg-accent/20',
  occupied:
    'border-primary/40 bg-primary/15 text-primary hover:bg-primary/25',
  reserved:
    'border-warning/40 bg-warning/10 text-warning hover:bg-warning/20',
  disabled:
    'border-border bg-secondary/50 text-muted-foreground hover:bg-secondary',
}

export function ParkingMap() {
  const [slots, setSlots] = useState<Slot[]>([])
  const [selected, setSelected] = useState<string | null>(null)
  const refreshKey = useDashboardRefresh()

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`${API_BASE}/api/parking/slots-status`, { cache: 'no-store' })
        const json = await res.json()
        setSlots(json.slots ?? [])
      } catch {
        setSlots([])
      }
    }
    load()
  }, [refreshKey])

  const selectedSlot = useMemo(() => slots.find((s) => s.id === selected), [slots, selected])

  return (
    <div className="glass rounded-2xl p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-bold">Parking Map</h2>
          <p className="text-xs text-muted-foreground">Zone A · Ground Level</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {legend.map((l) => (
            <span key={l.status} className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <span className={cn('size-2.5 rounded-full', l.dot)} />
              {l.label}
            </span>
          ))}
        </div>
      </div>

      <div className="mt-5 grid grid-cols-5 gap-2.5 sm:grid-cols-8 md:grid-cols-10">
        {slots.map((s) => (
          <button
            key={s.id}
            onClick={() => setSelected(s.id === selected ? null : s.id)}
            className={cn(
              'group relative flex aspect-[3/4] flex-col items-center justify-center gap-1 rounded-lg border text-[10px] font-semibold transition-all',
              slotStyles[s.status],
              selected === s.id && 'ring-2 ring-foreground/70',
            )}
            aria-label={`Slot ${s.id}, ${s.status}`}
          >
            {s.status === 'occupied' ? (
              <Car className="size-4" />
            ) : (
              <span className="opacity-70">{s.id}</span>
            )}
          </button>
        ))}
      </div>

      {selectedSlot && (
        <p className="mt-4 rounded-xl border border-border bg-secondary/40 px-4 py-3 text-sm">
          Slot <span className="font-mono font-bold">{selectedSlot.id}</span> selected —{' '}
          <span className="text-muted-foreground">{selectedSlot.status}</span>
        </p>
      )}
    </div>
  )
}
