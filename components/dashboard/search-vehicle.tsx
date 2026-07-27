'use client'

import { useEffect, useState } from 'react'
import { Search, MapPin, Clock, CircleCheck } from 'lucide-react'
import { searchParkingTicket } from '@/lib/api'

export function SearchVehicle() {
  const [query, setQuery] = useState('')
  const [result, setResult] = useState<{ plate: string; slot: string; entryTime: string; hourlyRate: number } | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const trimmed = query.trim().toLowerCase()

  useEffect(() => {
    if (!trimmed) {
      setResult(null)
      setError('')
      return
    }

    const timer = window.setTimeout(async () => {
      setLoading(true)
      try {
        const data = await searchParkingTicket(query.trim())
        if (data.found && data.ticket) {
          setResult({
            plate: data.ticket.plate,
            slot: data.ticket.slot,
            entryTime: data.ticket.entryTime,
            hourlyRate: data.ticket.hourlyRate,
          })
          setError('')
        } else {
          setResult(null)
          setError(`No active ticket found for ${query}.`)
        }
      } catch (err) {
        setResult(null)
        setError(err instanceof Error ? err.message : 'Search failed')
      } finally {
        setLoading(false)
      }
    }, 400)

    return () => window.clearTimeout(timer)
  }, [trimmed, query])

  return (
    <div className="glass rounded-2xl p-5">
      <h2 className="font-display text-base font-bold">Search Vehicle</h2>
      <p className="text-xs text-muted-foreground">Find a vehicle by plate number</p>

      <div className="relative mt-4">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="e.g. MH12 DK4291"
          className="h-11 w-full rounded-xl border border-input bg-secondary/50 pl-9 pr-3 text-sm uppercase tracking-wide outline-none transition-colors placeholder:normal-case placeholder:tracking-normal placeholder:text-muted-foreground focus:border-primary/60 focus:bg-secondary"
        />
      </div>

      <div className="mt-4">
        {!trimmed && (
          <p className="rounded-xl border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">
            Enter a plate number to locate the vehicle.
          </p>
        )}
        {trimmed && loading && (
          <p className="rounded-xl border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">
            Searching live parking records...
          </p>
        )}
        {trimmed && !loading && !result && error && (
          <p className="rounded-xl border border-dashed border-destructive/40 bg-destructive/5 px-4 py-6 text-center text-sm text-destructive">
            {error}
          </p>
        )}
        {result && (
          <div className="rounded-xl border border-primary/30 bg-primary/5 p-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-sm font-bold tracking-wider">
                {result.plate}
              </span>
              <span className="flex items-center gap-1 rounded-full bg-accent/15 px-2 py-1 text-xs font-semibold text-accent">
                <CircleCheck className="size-3.5" />
                Active
              </span>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
              <div className="flex items-center gap-1.5 text-muted-foreground">
                <MapPin className="size-3.5 text-primary" />
                Slot {result.slot}
              </div>
              <div className="flex items-center gap-1.5 text-muted-foreground">
                <Clock className="size-3.5 text-primary" />
                {new Date(result.entryTime).toLocaleString()}
              </div>
              <div className="text-right font-semibold text-foreground">
                ${result.hourlyRate}/hr
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
