'use client'

import { useEffect, useState } from 'react'
import { ArrowUpRight, ArrowDownRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useDashboardRefresh } from '@/lib/use-dashboard-refresh'

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8080'

type Metric = { label: string; value: string; delta: string; up: boolean }

export function ReportMetrics() {
  const [metrics, setMetrics] = useState<Metric[]>([])
  const refreshKey = useDashboardRefresh()

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`${API_BASE}/api/parking/report-metrics`, { cache: 'no-store' })
        const json = await res.json()
        setMetrics(json.metrics ?? [])
      } catch {
        setMetrics([])
      }
    }
    load()
  }, [refreshKey])

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {metrics.map((m) => (
        <div key={m.label} className="glass rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">{m.label}</p>
            <span
              className={cn(
                'flex items-center gap-1 rounded-full px-2 py-1 text-xs font-semibold',
                m.up ? 'bg-accent/15 text-accent' : 'bg-destructive/15 text-destructive',
              )}
            >
              {m.up ? (
                <ArrowUpRight className="size-3.5" />
              ) : (
                <ArrowDownRight className="size-3.5" />
              )}
              {m.delta}
            </span>
          </div>
          <p className="mt-3 font-display text-3xl font-bold tracking-tight">{m.value}</p>
        </div>
      ))}
    </div>
  )
}
