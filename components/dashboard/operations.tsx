'use client'

import { useState } from 'react'
import {
  LogIn,
  LogOut,
  Ticket,
  QrCode,
  Printer,
  CircleParking,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { checkoutTicket, createParkingEntry } from '@/lib/api'
import { triggerRefresh } from '@/lib/use-dashboard-refresh'

type TicketData = {
  id: string
  plate: string
  type: string
  slot: string
  time: string
  rate: number
}

const vehicleTypes = ['Car', 'SUV', 'Bike', 'Truck']

export function Operations() {
  const [tab, setTab] = useState<'entry' | 'exit'>('entry')
  const [plate, setPlate] = useState('')
  const [type, setType] = useState('Car')
  const [ticket, setTicket] = useState<TicketData | null>(null)
  const [checkoutId, setCheckoutId] = useState('')
  const [fee, setFee] = useState<number | null>(null)
  const [statusMessage, setStatusMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleEntry(e: React.FormEvent) {
    e.preventDefault()
    if (!plate.trim()) return

    setIsSubmitting(true)
    try {
      const created = await createParkingEntry({
        plate: plate.trim(),
        vehicleType: type.toUpperCase(),
        slot: `A-${Math.floor(1 + Math.random() * 24)}`,
      })

      setTicket({
        id: created.id,
        plate: created.plate,
        type: created.vehicleType,
        slot: created.slot,
        time: new Date(created.entryTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        rate: created.hourlyRate,
      })
      setStatusMessage(`Ticket ${created.id} issued successfully.`)
      triggerRefresh()
      setPlate('')
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : 'Entry failed')
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault()
    if (!checkoutId.trim()) return

    setIsSubmitting(true)
    try {
      const receipt = await checkoutTicket(checkoutId.trim())
      setFee(receipt.fee)
      setStatusMessage(`Checkout complete. Fee due: $${receipt.fee.toFixed(2)}`)
      triggerRefresh()
    } catch (error) {
      setFee(null)
      setStatusMessage(error instanceof Error ? error.message : 'Checkout failed')
    } finally {
      setIsSubmitting(false)
    }
  }

  function handlePrintTicket() {
    if (!ticket) return
    const printWindow = window.open('', '_blank')
    if (!printWindow) {
      alert('Please allow pop-ups to print the ticket.')
      return
    }
    printWindow.document.write(`
      <html>
      <head>
        <title>Parking Ticket - ${ticket.id}</title>
        <style>
          body { font-family: 'Courier New', monospace; margin: 0; padding: 20px; }
          .ticket { max-width: 320px; margin: 0 auto; border: 2px dashed #333; padding: 20px; }
          h1 { text-align: center; font-size: 20px; margin: 0 0 4px; }
          .sub { text-align: center; font-size: 11px; color: #666; margin-bottom: 16px; letter-spacing: 2px; }
          .row { display: flex; justify-content: space-between; padding: 6px 0; border-bottom: 1px dotted #ccc; font-size: 13px; }
          .row:last-child { border-bottom: none; }
          .label { color: #666; }
          .value { font-weight: bold; }
          .divider { text-align: center; margin: 12px 0; color: #999; letter-spacing: 4px; }
          .footer { text-align: center; font-size: 10px; color: #999; margin-top: 16px; }
        </style>
      </head>
      <body>
        <div class="ticket">
          <h1>PARKOS</h1>
          <div class="sub">Parking Ticket</div>
          <div class="divider">- - - - - - - - - -</div>
          <div class="row"><span class="label">Ticket ID</span><span class="value">${ticket.id}</span></div>
          <div class="row"><span class="label">Plate</span><span class="value">${ticket.plate}</span></div>
          <div class="row"><span class="label">Vehicle</span><span class="value">${ticket.type}</span></div>
          <div class="row"><span class="label">Slot</span><span class="value">${ticket.slot}</span></div>
          <div class="row"><span class="label">Entry Time</span><span class="value">${ticket.time}</span></div>
          <div class="row"><span class="label">Rate</span><span class="value">$${ticket.rate}/hr</span></div>
          <div class="divider">- - - - - - - - - -</div>
          <div class="footer">Thank you for parking with us!</div>
        </div>
        <script>window.onload = function() { window.print(); window.close(); }</script>
      </body>
      </html>
    `)
    printWindow.document.close()
  }

  return (
    <div className="glass rounded-2xl p-5">
      <h2 className="font-display text-base font-bold">Vehicle Operations</h2>
      <p className="text-xs text-muted-foreground">Register entry & process exit</p>

      <div className="mt-4 grid grid-cols-2 gap-1 rounded-xl bg-secondary/50 p-1">
        <button
          onClick={() => setTab('entry')}
          className={cn(
            'flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-medium transition-colors',
            tab === 'entry'
              ? 'bg-primary text-primary-foreground shadow'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          <LogIn className="size-4" />
          Entry
        </button>
        <button
          onClick={() => setTab('exit')}
          className={cn(
            'flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-medium transition-colors',
            tab === 'exit'
              ? 'bg-primary text-primary-foreground shadow'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          <LogOut className="size-4" />
          Exit
        </button>
      </div>

      {tab === 'entry' ? (
        <form onSubmit={handleEntry} className="mt-4 flex flex-col gap-4">
          <Field label="License Plate">
            <input
              value={plate}
              onChange={(e) => setPlate(e.target.value)}
              placeholder="MH12 DK4291"
              className="h-11 w-full rounded-xl border border-input bg-secondary/50 px-3 text-sm uppercase tracking-wide outline-none transition-colors placeholder:normal-case placeholder:text-muted-foreground focus:border-primary/60 focus:bg-secondary"
            />
          </Field>
          <Field label="Vehicle Type">
            <div className="grid grid-cols-4 gap-2">
              {vehicleTypes.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setType(t)}
                  className={cn(
                    'rounded-xl border py-2 text-xs font-medium transition-colors',
                    type === t
                      ? 'border-primary/60 bg-primary/10 text-primary'
                      : 'border-border bg-secondary/40 text-muted-foreground hover:text-foreground',
                  )}
                >
                  {t}
                </button>
              ))}
            </div>
          </Field>
          <button
            type="submit"
            disabled={isSubmitting}
            className="mt-1 flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-primary to-accent py-3 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 transition-transform hover:-translate-y-0.5 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-70"
          >
            <Ticket className="size-4" />
            {isSubmitting ? 'Working...' : 'Generate Ticket'}
          </button>
        </form>
      ) : (
        <form onSubmit={handleCheckout} className="mt-4 flex flex-col gap-4">
          <Field label="Ticket ID">
            <input
              value={checkoutId}
              onChange={(e) => setCheckoutId(e.target.value)}
              placeholder="PK-1024"
              className="h-11 w-full rounded-xl border border-input bg-secondary/50 px-3 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-primary/60 focus:bg-secondary"
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-border bg-secondary/40 p-3">
              <p className="text-xs text-muted-foreground">Duration</p>
              <p className="mt-1 font-display text-lg font-bold">Live</p>
            </div>
            <div className="rounded-xl border border-accent/30 bg-accent/5 p-3">
              <p className="text-xs text-muted-foreground">Amount Due</p>
              <p className="mt-1 font-display text-lg font-bold text-accent">{fee === null ? '$0.00' : `$${fee.toFixed(2)}`}</p>
            </div>
          </div>
          <button
            type="submit"
            disabled={isSubmitting}
            className="mt-1 flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-accent to-primary py-3 text-sm font-semibold text-primary-foreground shadow-lg shadow-accent/20 transition-transform hover:-translate-y-0.5 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-70"
          >
            <LogOut className="size-4" />
            {isSubmitting ? 'Processing...' : 'Checkout & Open Gate'}
          </button>
        </form>
      )}

      {statusMessage && (
        <p className="mt-4 rounded-xl border border-primary/20 bg-primary/10 px-3 py-2 text-sm text-primary">
          {statusMessage}
        </p>
      )}

      {/* Ticket Generator preview */}
      <div className="mt-5 border-t border-dashed border-border pt-5">
        <div className="mb-3 flex items-center gap-2 text-xs font-medium text-muted-foreground">
          <Ticket className="size-4 text-primary" />
          Ticket Generator
        </div>
        {ticket ? (
          <TicketCard ticket={ticket} onPrint={handlePrintTicket} />
        ) : (
          <p className="rounded-xl border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">
            Register a vehicle entry to generate a parking ticket.
          </p>
        )}
      </div>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      {children}
    </label>
  )
}

function TicketCard({ ticket, onPrint }: { ticket: TicketData; onPrint: () => void }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-primary/30 bg-gradient-to-br from-primary/10 via-card to-accent/10 p-5">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2">
          <div className="flex size-9 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-accent text-primary-foreground">
            <CircleParking className="size-5" strokeWidth={2.5} />
          </div>
          <div>
            <p className="font-display text-sm font-bold leading-none">ParkOS</p>
            <p className="mt-1 text-[10px] uppercase tracking-widest text-muted-foreground">
              Parking Ticket
            </p>
          </div>
        </div>
        <QrCode className="size-10 text-foreground/80" />
      </div>

      <div className="mt-4 grid grid-cols-2 gap-y-3 text-sm">
        <Detail label="Ticket ID" value={ticket.id} mono />
        <Detail label="Plate" value={ticket.plate} mono />
        <Detail label="Slot" value={ticket.slot} mono />
        <Detail label="Type" value={ticket.type} />
        <Detail label="Entry Time" value={ticket.time} />
        <Detail label="Rate / hr" value={`$${ticket.rate}`} />
      </div>

      <button
        onClick={onPrint}
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-background/40 py-2.5 text-sm font-medium transition-colors hover:bg-background/70"
      >
        <Printer className="size-4" />
        Print Ticket
      </button>
    </div>
  )
}

function Detail({
  label,
  value,
  mono,
}: {
  label: string
  value: string
  mono?: boolean
}) {
  return (
    <div>
      <p className="text-[11px] text-muted-foreground">{label}</p>
      <p className={cn('font-semibold', mono && 'font-mono tracking-wide')}>{value}</p>
    </div>
  )
}
