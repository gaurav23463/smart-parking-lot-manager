'use client'

import { useEffect, useState } from 'react'
import { SquareParking } from 'lucide-react'
import { useDashboardRefresh } from '@/lib/use-dashboard-refresh'

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8080'

type Zone = {
  id: string
  name: string
  level: string
  capacity: number
  occupied: number
}

export function ZonesOverview() {
  const [zones, setZones] = useState<Zone[]>([])
  const refreshKey = useDashboardRefresh()

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`${API_BASE}/api/parking/zones`, { cache: 'no-store' })
        const json = await res.json()
        setZones(json.zones ?? [])
      } catch {
        setZones([])
      }
    }
    load()
  }, [refreshKey])

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {zones.map((z) => {
        const available = z.capacity - z.occupied
        const rate = z.capacity > 0 ? Math.round((z.occupied / z.capacity) * 100) : 0
        return (
          <div key={z.id} className="glass rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex size-11 items-center justify-center rounded-xl bg-secondary/70 text-primary">
                  <SquareParking className="size-6" />
                </div>
                <div>
                  <p className="font-display text-base font-bold">{z.name}</p>
                  <p className="text-xs text-muted-foreground">{z.level}</p>
                </div>
              </div>
              <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
                {rate}%
              </span>
            </div>

            <div className="mt-4 h-2 overflow-hidden rounded-full bg-secondary">
              <div
                className="h-full rounded-full bg-gradient-to-r from-primary to-accent"
                style={{ width: `${rate}%` }}
              />
            </div>

            <div className="mt-4 flex items-center justify-between text-sm">
              <div>
                <p className="font-display text-lg font-bold">{z.occupied}</p>
                <p className="text-xs text-muted-foreground">Occupied</p>
              </div>
              <div className="text-right">
                <p className="font-display text-lg font-bold text-accent">{available}</p>
                <p className="text-xs text-muted-foreground">Available</p>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
