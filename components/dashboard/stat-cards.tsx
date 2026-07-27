'use client'

import { useEffect, useState } from 'react'
import { SquareParking, CarFront, CircleParking, TrendingUp, ArrowUpRight, ArrowDownRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useDashboardRefresh } from '@/lib/use-dashboard-refresh'

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8080'

type DashboardStats = {
  totalSlots: number
  occupied: number
  available: number
  revenueToday: number
  occupancyRate: number
}

const defaultStats: DashboardStats = {
  totalSlots: 240,
  occupied: 0,
  available: 240,
  revenueToday: 0,
  occupancyRate: 0,
}

export function StatCards() {
  const [stats, setStats] = useState<DashboardStats>(defaultStats)
  const refreshKey = useDashboardRefresh()

  useEffect(() => {
    async function load() {
      try {
        const response = await fetch(`${API_BASE}/api/parking/dashboard`, { cache: 'no-store' })
        const data = await response.json()
        setStats({
          totalSlots: Number(data.totalSlots ?? 240),
          occupied: Number(data.occupied ?? 0),
          available: Number(data.available ?? 0),
          revenueToday: Number(data.revenueToday ?? 0),
          occupancyRate: Number(data.occupancyRate ?? 0),
        })
      } catch {
        setStats(defaultStats)
      }
    }
    load()
  }, [refreshKey])

  const cards = [
    {
      label: 'Total Slots',
      value: stats.totalSlots.toString(),
      hint: 'Across 4 zones',
      delta: null as string | null,
      up: true,
      icon: SquareParking,
      accent: 'text-primary',
      ring: 'from-primary/20',
    },
    {
      label: 'Occupied Slots',
      value: stats.occupied.toString(),
      hint: `${stats.occupancyRate}% occupancy`,
      delta: '+12%',
      up: true,
      icon: CarFront,
      accent: 'text-warning',
      ring: 'from-warning/20',
    },
    {
      label: 'Available Slots',
      value: stats.available.toString(),
      hint: 'Ready to assign',
      delta: '-8%',
      up: false,
      icon: CircleParking,
      accent: 'text-accent',
      ring: 'from-accent/20',
    },
    {
      label: 'Revenue Today',
      value: `$${stats.revenueToday.toLocaleString()}`,
      hint: 'Live revenue',
      delta: '+9.4%',
      up: true,
      icon: TrendingUp,
      accent: 'text-primary',
      ring: 'from-primary/20',
    },
  ]

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((c) => (
        <div
          key={c.label}
          className="glass group relative overflow-hidden rounded-2xl p-5 transition-transform duration-300 hover:-translate-y-1"
        >
          <div
            className={cn(
              'pointer-events-none absolute -right-8 -top-8 size-28 rounded-full bg-gradient-to-br to-transparent opacity-70 blur-xl',
              c.ring,
            )}
          />
          <div className="relative flex items-start justify-between">
            <div
              className={cn(
                'flex size-11 items-center justify-center rounded-xl bg-secondary/70',
                c.accent,
              )}
            >
              <c.icon className="size-6" />
            </div>
            {c.delta && (
              <span
                className={cn(
                  'flex items-center gap-1 rounded-full px-2 py-1 text-xs font-semibold',
                  c.up ? 'bg-accent/15 text-accent' : 'bg-destructive/15 text-destructive',
                )}
              >
                {c.up ? (
                  <ArrowUpRight className="size-3.5" />
                ) : (
                  <ArrowDownRight className="size-3.5" />
                )}
                {c.delta}
              </span>
            )}
          </div>
          <p className="relative mt-4 text-sm text-muted-foreground">{c.label}</p>
          <p className="relative mt-1 font-display text-3xl font-bold tracking-tight">
            {c.value}
          </p>
          <p className="relative mt-1 text-xs text-muted-foreground">{c.hint}</p>
        </div>
      ))}
    </div>
  )
}
