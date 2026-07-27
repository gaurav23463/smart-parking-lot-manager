'use client'

import { useEffect, useState } from 'react'
import { useTheme } from 'next-themes'
import { useRouter } from 'next/navigation'
import { Menu, Search, Bell, Sun, Moon, LogOut, X, CircleCheck, CircleDollarSign, Car } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useDashboardRefresh } from '@/lib/use-dashboard-refresh'

type UserInfo = {
  username: string
  fullName: string
}

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8080'

export function TopNav({
  title,
  subtitle,
  onMenu,
}: {
  title: string
  subtitle: string
  onMenu: () => void
}) {
  const { resolvedTheme, setTheme } = useTheme()
  const router = useRouter()
  const [mounted, setMounted] = useState(false)
  const [user, setUser] = useState<UserInfo | null>(null)
  const [notifOpen, setNotifOpen] = useState(false)
  const [notifications, setNotifications] = useState<{ id: string; text: string; time: string; icon: 'entry' | 'exit' | 'revenue' }[]>([])
  const [showLogout, setShowLogout] = useState(false)
  const refreshKey = useDashboardRefresh()

  useEffect(() => setMounted(true), [])
  useEffect(() => {
    const stored = localStorage.getItem('parking-user')
    if (stored) {
      try {
        setUser(JSON.parse(stored))
      } catch {
        setUser(null)
      }
    }
  }, [])

  // Poll recent vehicles for notifications
  useEffect(() => {
    if (!user) return
    const seen = new Set<string>()
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`${API_BASE}/api/parking/recent`, { cache: 'no-store' })
        const data = await res.json()
        const vehicles = data.vehicles ?? []
        const recent = vehicles.slice(0, 3)
        const newNotifs: typeof notifications = []
        for (const v of recent) {
          if (!seen.has(v.id)) {
            seen.add(v.id)
            const isActive = v.status === 'ACTIVE'
            newNotifs.push({
              id: v.id,
              text: isActive
                ? `${v.plate || v.id} entered slot ${v.slot}`
                : `${v.plate || v.id} checked out — fee $${Number(v.amount || 0).toFixed(2)}`,
              time: new Date(v.entryTime).toLocaleTimeString(),
              icon: isActive ? 'entry' : 'exit',
            })
          }
        }
        if (newNotifs.length > 0) {
          setNotifications((prev) => [...newNotifs, ...prev].slice(0, 10))
        }
      } catch {
        // silent
      }
    }, 5000)
    return () => clearInterval(interval)
  }, [user])

  function handleLogout() {
    localStorage.removeItem('parking-user')
    router.replace('/login')
  }

  const isDark = mounted ? resolvedTheme === 'dark' : false

  return (
    <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-border bg-background/70 px-4 py-3 backdrop-blur-xl md:px-6">
      <button
        onClick={onMenu}
        className="rounded-lg p-2 text-muted-foreground hover:bg-secondary lg:hidden"
        aria-label="Open menu"
      >
        <Menu className="size-5" />
      </button>

      <div>
        <h1 className="font-display text-lg font-bold tracking-tight md:text-xl">
          {title}
        </h1>
        <p className="hidden text-xs text-muted-foreground sm:block">{subtitle}</p>
      </div>

      <div className="relative ml-auto hidden md:block">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <input
          type="text"
          placeholder="Search plate, slot, ticket..."
          className="h-10 w-64 rounded-xl border border-input bg-secondary/50 pl-9 pr-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary/60 focus:bg-secondary lg:w-72"
        />
      </div>

      <button
        onClick={() => setTheme(isDark ? 'light' : 'dark')}
        className="rounded-xl border border-border bg-secondary/50 p-2.5 text-muted-foreground transition-colors hover:text-foreground"
        aria-label={`Switch to ${isDark ? 'light' : 'dark'} mode`}
      >
        {mounted && isDark ? <Sun className="size-5" /> : <Moon className="size-5" />}
      </button>

      {/* Notifications */}
      <div className="relative">
        <button
          onClick={() => setNotifOpen(!notifOpen)}
          className="relative rounded-xl border border-border bg-secondary/50 p-2.5 text-muted-foreground transition-colors hover:text-foreground"
          aria-label="Notifications"
        >
          <Bell className="size-5" />
          {notifications.length > 0 && (
            <span className="absolute -right-1 -top-1 flex size-4 items-center justify-center rounded-full bg-destructive text-[9px] font-bold text-destructive-foreground ring-2 ring-background">
              {notifications.length > 9 ? '9+' : notifications.length}
            </span>
          )}
        </button>

        {notifOpen && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setNotifOpen(false)} />
            <div className="absolute right-0 top-full z-50 mt-2 w-80 rounded-2xl border border-border bg-popover p-3 shadow-2xl">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-sm font-bold">Notifications</p>
                <button
                  onClick={() => setNotifications([])}
                  className="text-xs text-muted-foreground hover:text-foreground"
                >
                  Clear all
                </button>
              </div>
              {notifications.length === 0 ? (
                <p className="py-4 text-center text-xs text-muted-foreground">No new notifications yet.</p>
              ) : (
                <div className="flex max-h-64 flex-col gap-1 overflow-y-auto">
                  {notifications.map((n) => (
                    <div
                      key={n.id}
                      className="flex items-start gap-3 rounded-xl p-2 transition-colors hover:bg-secondary"
                    >
                      <div
                        className={cn(
                          'mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg',
                          n.icon === 'entry'
                            ? 'bg-accent/15 text-accent'
                            : n.icon === 'exit'
                              ? 'bg-warning/15 text-warning'
                              : 'bg-primary/15 text-primary',
                        )}
                      >
                        {n.icon === 'entry' ? (
                          <Car className="size-3.5" />
                        ) : (
                          <CircleDollarSign className="size-3.5" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs leading-snug">{n.text}</p>
                        <p className="mt-0.5 text-[10px] text-muted-foreground">{n.time}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* User menu with logout */}
      <div className="relative">
        <button
          onClick={() => setShowLogout(!showLogout)}
          className="flex items-center gap-3 rounded-xl border border-border bg-secondary/50 py-1 pl-1 pr-3 transition-colors hover:bg-secondary"
        >
          <div className="flex size-8 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-accent text-sm font-bold text-primary-foreground">
            {user?.fullName?.charAt(0)?.toUpperCase() || 'A'}
          </div>
          <div className="hidden text-left sm:block">
            <p className="text-sm font-semibold leading-none">{user?.fullName || 'Lot Manager'}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">{user?.username ? `@${user.username}` : 'Signed in'}</p>
          </div>
        </button>

        {showLogout && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setShowLogout(false)} />
            <div className="absolute right-0 top-full z-50 mt-2 w-44 overflow-hidden rounded-xl border border-border bg-popover shadow-2xl">
              <div className="border-b border-border px-3 py-2">
                <p className="text-sm font-semibold">{user?.fullName || 'Lot Manager'}</p>
                <p className="text-xs text-muted-foreground">{user?.username ? `@${user.username}` : 'Signed in'}</p>
              </div>
              <button
                onClick={handleLogout}
                className="flex w-full items-center gap-2 px-3 py-2.5 text-sm text-destructive transition-colors hover:bg-destructive/10"
              >
                <LogOut className="size-4" />
                Sign out
              </button>
            </div>
          </>
        )}
      </div>
    </header>
  )
}
