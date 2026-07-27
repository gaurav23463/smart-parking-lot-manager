const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8080'

export type ParkingTicket = {
  id: string
  plate: string
  vehicleType: string
  slot: string
  entryTime: string
  hourlyRate: number
}

export type TicketReceipt = {
  ticketId: string
  plate: string
  fee: number
  exitTime: string
}

export async function healthCheck() {
  try {
    const response = await fetch(`${API_BASE}/health`, { cache: 'no-store' })
    if (!response.ok) throw new Error('Backend unavailable')
    return response.json()
  } catch {
    return { status: 'offline' }
  }
}

export async function createParkingEntry(payload: {
  plate: string
  vehicleType: string
  slot: string
}) {
  const response = await fetch(`${API_BASE}/api/parking/entry`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })

  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error((data as { error?: string }).error || 'Entry failed')
  return (data as { ticket?: ParkingTicket }).ticket as ParkingTicket
}

export async function checkoutTicket(ticketId: string) {
  const response = await fetch(`${API_BASE}/api/parking/exit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ticketId }),
  })

  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error((data as { error?: string }).error || 'Checkout failed')
  return (data as { receipt?: TicketReceipt }).receipt as TicketReceipt
}

export async function searchParkingTicket(plate: string) {
  const response = await fetch(`${API_BASE}/api/parking/search?plate=${encodeURIComponent(plate)}`, {
    cache: 'no-store',
  })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error((data as { error?: string }).error || 'Search failed')
  return data as { found: boolean; ticket?: ParkingTicket }
}

export async function getActiveTickets() {
  const response = await fetch(`${API_BASE}/api/parking/active`, { cache: 'no-store' })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error((data as { error?: string }).error || 'Unable to load active tickets')
  return (data as { tickets?: ParkingTicket[] }).tickets || []
}
