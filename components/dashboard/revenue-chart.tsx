'use client'

import { useEffect, useState } from 'react'
import { useDashboardRefresh } from '@/lib/use-dashboard-refresh'

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8080'

type DayData = { day: string; value: number }

export function RevenueChart() {
  const [mounted, setMounted] = useState(false)
  const [data, setData] = useState<DayData[]>([])
  const refreshKey = useDashboardRefresh()

  useEffect(() => setMounted(true), [])
  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`${API_BASE}/api/parking/revenue-weekly`, { cache: 'no-store' })
        const json = await res.json()
        setData(json.revenueByDay ?? [])
      } catch {
        setData([])
      }
    }
    load()
  }, [refreshKey])

  const max = data.length > 0 ? Math.max(...data.map((d) => d.value)) : 1
  const total = data.reduce((s, d) => s + d.value, 0)

  return (
    <div className="glass rounded-2xl p-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-base font-bold">Weekly Revenue</h2>
          <p className="text-xs text-muted-foreground">Last 7 days · collected</p>
        </div>
        <div className="text-right">
          <p className="font-display text-xl font-bold">${total.toLocaleString()}</p>
          <p className="text-xs text-accent">+11.8% vs last week</p>
        </div>
      </div>

      <div className="mt-6 flex items-end justify-between gap-2 sm:gap-3">
        {data.map((d, i) => (
          <div key={d.day} className="group flex flex-1 flex-col items-center gap-2">
            <div className="relative flex h-44 w-full items-end justify-center">
              <div
                className="w-full max-w-10 rounded-lg bg-gradient-to-t from-primary/40 to-primary transition-[height] duration-1000 ease-out group-hover:from-accent/50 group-hover:to-accent"
                style={{
                  height: mounted ? `${(d.value / max) * 100}%` : '0%',
                  transitionDelay: `${i * 70}ms`,
                }}
              >
                <span className="pointer-events-none absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md bg-popover px-1.5 py-0.5 text-[10px] font-semibold opacity-0 shadow transition-opacity group-hover:opacity-100">
                  ${d.value.toLocaleString()}
                </span>
              </div>
            </div>
            <span className="text-[11px] text-muted-foreground">{d.day}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
