'use client'

import { useMemo, useState, useEffect } from 'react'
import { Car, Truck, Bike, CarFront, Search } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useDashboardRefresh } from '@/lib/use-dashboard-refresh'

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8080'

type Vehicle = {
  id: string
  plate: string
  type: 'Car' | 'SUV' | 'Bike' | 'Truck'
  slot: string
  entry: string
  status: 'Parked' | 'Exited'
  amount: number
}

const typeIcon: Record<string, typeof Car> = {
  Car: Car,
  SUV: CarFront,
  Bike: Bike,
  Truck: Truck,
}

const filters = ['All', 'Parked', 'Exited'] as const
type Filter = (typeof filters)[number]

export function VehiclesTable() {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('All')
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const refreshKey = useDashboardRefresh()

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`${API_BASE}/api/parking/all-vehicles`, { cache: 'no-store' })
        const json = await res.json()
        setVehicles(json.vehicles ?? [])
      } catch {
        setVehicles([])
      }
    }
    load()
  }, [refreshKey])

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase().replace(/\s/g, '')
    return vehicles.filter((v) => {
      const matchesQuery = q
        ? v.plate.toLowerCase().replace(/\s/g, '').includes(q)
        : true
      const matchesFilter = filter === 'All' ? true : v.status === filter
      return matchesQuery && matchesFilter
    })
  }, [query, filter, vehicles])

  return (
    <div className="glass rounded-2xl p-5">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="font-display text-base font-bold">All Vehicles</h2>
          <p className="text-xs text-muted-foreground">
            {rows.length} of {vehicles.length} vehicles shown
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search plate..."
              className="h-10 w-full rounded-xl border border-input bg-secondary/50 pl-9 pr-3 text-sm uppercase tracking-wide outline-none transition-colors placeholder:normal-case placeholder:tracking-normal placeholder:text-muted-foreground focus:border-primary/60 focus:bg-secondary sm:w-56"
            />
          </div>
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-secondary/50 p-1">
            {filters.map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={cn(
                  'rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
                  filter === f
                    ? 'bg-primary text-primary-foreground shadow'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {f}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[560px] border-collapse text-sm">
          <thead>
            <tr className="text-left text-xs text-muted-foreground">
              <th className="pb-3 font-medium">Vehicle</th>
              <th className="pb-3 font-medium">Slot</th>
              <th className="pb-3 font-medium">Entry</th>
              <th className="pb-3 font-medium">Status</th>
              <th className="pb-3 text-right font-medium">Amount</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((v) => {
              const Icon = typeIcon[v.type] ?? Car
              return (
                <tr
                  key={v.id}
                  className="border-t border-border/70 transition-colors hover:bg-secondary/40"
                >
                  <td className="py-3">
                    <div className="flex items-center gap-3">
                      <div className="flex size-9 items-center justify-center rounded-lg bg-secondary/70 text-primary">
                        <Icon className="size-4.5" />
                      </div>
                      <div>
                        <p className="font-mono text-xs font-semibold tracking-wide">
                          {v.plate}
                        </p>
                        <p className="text-xs text-muted-foreground">{v.type}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 text-muted-foreground">{v.slot}</td>
                  <td className="py-3 text-muted-foreground">{v.entry}</td>
                  <td className="py-3">
                    <span
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium',
                        v.status === 'Parked'
                          ? 'bg-accent/15 text-accent'
                          : 'bg-muted text-muted-foreground',
                      )}
                    >
                      <span
                        className={cn(
                          'size-1.5 rounded-full',
                          v.status === 'Parked' ? 'bg-accent' : 'bg-muted-foreground',
                        )}
                      />
                      {v.status}
                    </span>
                  </td>
                  <td className="py-3 text-right font-semibold">${v.amount}</td>
                </tr>
              )
            })}
            {rows.length === 0 && (
              <tr>
                <td colSpan={5} className="py-10 text-center text-sm text-muted-foreground">
                  No vehicles match your search.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
