'use client'

import { useEffect, useState } from 'react'
import { useDashboardRefresh } from '@/lib/use-dashboard-refresh'

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8080'

type HourlyData = { hour: string; value: number }

export function OccupancyChart() {
  const [mounted, setMounted] = useState(false)
  const [data, setData] = useState<HourlyData[]>([])
  const [rate, setRate] = useState(0)
  const refreshKey = useDashboardRefresh()

  useEffect(() => setMounted(true), [])
  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`${API_BASE}/api/parking/occupancy`, { cache: 'no-store' })
        const json = await res.json()
        setData(json.occupancyByHour ?? [])
        setRate(json.occupancyRate ?? 0)
      } catch {
        setData([])
        setRate(0)
      }
    }
    load()
  }, [refreshKey])

  const max = data.length > 0 ? Math.max(...data.map((d) => d.value)) : 1
  const circ = 2 * Math.PI * 52
  const dash = mounted ? (rate / 100) * circ : 0

  return (
    <div className="glass rounded-2xl p-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-base font-bold">Parking Occupancy</h2>
          <p className="text-xs text-muted-foreground">Hourly usage · today</p>
        </div>
        <div className="flex items-center gap-3 text-xs">
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <span className="size-2.5 rounded-full bg-primary" />
            Occupied
          </span>
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <span className="size-2.5 rounded-full bg-secondary" />
            Free
          </span>
        </div>
      </div>

      <div className="mt-6 flex flex-col items-center gap-8 lg:flex-row lg:items-stretch">
        {/* Donut */}
        <div className="relative flex shrink-0 items-center justify-center">
          <svg width="140" height="140" viewBox="0 0 140 140" className="-rotate-90">
            <circle
              cx="70"
              cy="70"
              r="52"
              fill="none"
              stroke="var(--secondary)"
              strokeWidth="14"
            />
            <circle
              cx="70"
              cy="70"
              r="52"
              fill="none"
              stroke="var(--primary)"
              strokeWidth="14"
              strokeLinecap="round"
              strokeDasharray={circ}
              strokeDashoffset={circ - dash}
              style={{ transition: 'stroke-dashoffset 1.2s cubic-bezier(0.22,1,0.36,1)' }}
            />
          </svg>
          <div className="absolute flex flex-col items-center">
            <span className="font-display text-3xl font-bold tracking-tight">
              {rate}%
            </span>
            <span className="text-xs text-muted-foreground">Occupancy</span>
          </div>
        </div>

        {/* Bars */}
        <div className="flex flex-1 items-end justify-between gap-2 sm:gap-3">
          {data.map((d, i) => (
            <div key={d.hour} className="group flex flex-1 flex-col items-center gap-2">
              <div className="relative flex h-40 w-full items-end justify-center">
                <div
                  className="w-full max-w-9 rounded-lg bg-gradient-to-t from-primary/40 to-primary transition-[height] duration-1000 ease-out group-hover:from-accent/50 group-hover:to-accent"
                  style={{
                    height: mounted ? `${(d.value / max) * 100}%` : '0%',
                    transitionDelay: `${i * 60}ms`,
                  }}
                >
                  <span className="pointer-events-none absolute -top-6 left-1/2 -translate-x-1/2 rounded-md bg-popover px-1.5 py-0.5 text-[10px] font-semibold opacity-0 shadow transition-opacity group-hover:opacity-100">
                    {d.value}%
                  </span>
                </div>
              </div>
              <span className="text-[11px] text-muted-foreground">{d.hour}h</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
