'use client'

import { useEffect, useState } from 'react'
import { Car, Truck, Bike, CarFront } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useDashboardRefresh } from '@/lib/use-dashboard-refresh'

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8080'

type VehicleRow = {
  id: string
  plate: string
  vehicleType: string
  slot: string
  entryTime: string
  status: string
  amount: number
}

const typeIcon: Record<string, typeof Car> = {
  CAR: Car,
  SUV: CarFront,
  BIKE: Bike,
  TRUCK: Truck,
}

export function RecentVehicles() {
  const [vehicles, setVehicles] = useState<VehicleRow[]>([])
  const refreshKey = useDashboardRefresh()

  useEffect(() => {
    async function load() {
      try {
        const response = await fetch(`${API_BASE}/api/parking/recent`, { cache: 'no-store' })
        const data = await response.json()
        setVehicles((data.vehicles ?? []).map((item: any) => ({
          id: item.id,
          plate: item.plate,
          vehicleType: item.vehicleType ?? 'CAR',
          slot: item.slot,
          entryTime: item.entryTime,
          status: item.status === 'ACTIVE' ? 'Parked' : 'Exited',
          amount: Number(item.amount ?? 0),
        })))
      } catch {
        setVehicles([])
      }
    }
    load()
  }, [refreshKey])

  return (
    <div className="glass rounded-2xl p-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-base font-bold">Recent Vehicles</h2>
          <p className="text-xs text-muted-foreground">Latest entries & exits</p>
        </div>
        <button className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-primary transition-colors hover:bg-primary/10">
          View all
        </button>
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[520px] border-collapse text-sm">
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
            {vehicles.map((v) => {
              const Icon = typeIcon[v.vehicleType.toUpperCase()] ?? Car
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
                        <p className="text-xs text-muted-foreground">{v.vehicleType}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 text-muted-foreground">{v.slot}</td>
                  <td className="py-3 text-muted-foreground">{new Date(v.entryTime).toLocaleString()}</td>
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
                  <td className="py-3 text-right font-semibold">${v.amount.toFixed(2)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
