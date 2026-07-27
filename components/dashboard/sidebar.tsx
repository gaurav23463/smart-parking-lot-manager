'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  Car,
  SquareParking,
  FileBarChart,
  Wallet,
  CircleParking,
  X,
} from 'lucide-react'
import { cn } from '@/lib/utils'

const nav = [
  { label: 'Dashboard', icon: LayoutDashboard, href: '/' },
  { label: 'Vehicles', icon: Car, href: '/vehicles' },
  { label: 'Slots', icon: SquareParking, href: '/slots' },
  { label: 'Reports', icon: FileBarChart, href: '/reports' },
  { label: 'Revenue', icon: Wallet, href: '/revenue' },
]

export function Sidebar({
  open,
  onClose,
}: {
  open: boolean
  onClose: () => void
}) {
  const pathname = usePathname()

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-64 flex-col gap-6 border-r border-sidebar-border bg-sidebar/80 p-5 backdrop-blur-xl transition-transform duration-300 lg:static lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-accent text-primary-foreground shadow-lg shadow-primary/20">
              <CircleParking className="size-6" strokeWidth={2.5} />
            </div>
            <div>
              <p className="font-display text-lg font-bold leading-none tracking-tight">
                ParkOS
              </p>
              <p className="mt-1 text-xs text-muted-foreground">Control Center</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-sidebar-accent lg:hidden"
            aria-label="Close menu"
          >
            <X className="size-5" />
          </button>
        </div>

        <nav className="flex flex-1 flex-col gap-1">
          {nav.map(({ label, icon: Icon, href }) => {
            const isActive =
              href === '/' ? pathname === '/' : pathname.startsWith(href)
            return (
              <Link
                key={label}
                href={href}
                onClick={onClose}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                    : 'text-muted-foreground hover:bg-sidebar-accent/60 hover:text-foreground',
                )}
              >
                {isActive && (
                  <span className="absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-primary" />
                )}
                <Icon
                  className={cn(
                    'size-5 transition-colors',
                    isActive ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground',
                  )}
                />
                {label}
              </Link>
            )
          })}
        </nav>

        <div className="rounded-2xl border border-sidebar-border bg-gradient-to-br from-primary/15 to-accent/10 p-4">
          <p className="text-sm font-semibold">Lot A · North Wing</p>
          <p className="mt-1 text-xs text-muted-foreground">
            System healthy · Last sync 2s ago
          </p>
          <div className="mt-3 flex items-center gap-2">
            <span className="relative flex size-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-75" />
              <span className="relative inline-flex size-2 rounded-full bg-accent" />
            </span>
            <span className="text-xs font-medium text-accent">Live</span>
          </div>
        </div>
      </aside>
    </>
  )
}
