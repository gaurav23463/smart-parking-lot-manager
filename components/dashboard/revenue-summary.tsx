'use client'

import { useEffect, useState } from 'react'
import { Wallet, TrendingUp, Receipt, CircleDollarSign } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useDashboardRefresh } from '@/lib/use-dashboard-refresh'

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8080'

export function RevenueSummary() {
  const [revenueToday, setRevenueToday] = useState(0)
  const [weekTotal, setWeekTotal] = useState(0)
  const [avgTicket, setAvgTicket] = useState(0)
  const [outstanding, setOutstanding] = useState(0)
  const refreshKey = useDashboardRefresh()

  useEffect(() => {
    async function load() {
      try {
        const [dashRes, revRes] = await Promise.all([
          fetch(`${API_BASE}/api/parking/dashboard`, { cache: 'no-store' }),
          fetch(`${API_BASE}/api/parking/revenue-weekly`, { cache: 'no-store' }),
        ])
        const dash = await dashRes.json()
        const rev = await revRes.json()
        setRevenueToday(Number(dash.revenueToday ?? 0))
        setAvgTicket(Number(dash.avgTicket ?? 0))
        setOutstanding(Number(dash.outstanding ?? 0))
        setWeekTotal((rev.revenueByDay ?? []).reduce((s: number, d: any) => s + (d.value ?? 0), 0))
      } catch {
        // fallback
      }
    }
    load()
  }, [refreshKey])

  const cards = [
    {
      label: 'Revenue Today',
      value: `$${revenueToday.toLocaleString()}`,
      hint: '+9.4% vs yesterday',
      icon: Wallet,
      accent: 'text-primary',
    },
    {
      label: 'This Week',
      value: `$${weekTotal.toLocaleString()}`,
      hint: '+11.8% vs last week',
      icon: TrendingUp,
      accent: 'text-accent',
    },
    {
      label: 'Avg. Ticket',
      value: `$${avgTicket.toLocaleString()}`,
      hint: 'Per parking session',
      icon: Receipt,
      accent: 'text-warning',
    },
    {
      label: 'Outstanding',
      value: `$${outstanding.toLocaleString()}`,
      hint: 'Unpaid sessions',
      icon: CircleDollarSign,
      accent: 'text-primary',
    },
  ]

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((c) => (
        <div key={c.label} className="glass rounded-2xl p-5">
          <div
            className={cn(
              'flex size-11 items-center justify-center rounded-xl bg-secondary/70',
              c.accent,
            )}
          >
            <c.icon className="size-6" />
          </div>
          <p className="mt-4 text-sm text-muted-foreground">{c.label}</p>
          <p className="mt-1 font-display text-3xl font-bold tracking-tight">{c.value}</p>
          <p className="mt-1 text-xs text-muted-foreground">{c.hint}</p>
        </div>
      ))}
    </div>
  )
}
