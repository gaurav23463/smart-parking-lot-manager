'use client'

import { useState, type ReactNode } from 'react'
import { Sidebar } from '@/components/dashboard/sidebar'
import { TopNav } from '@/components/dashboard/top-nav'

export function Shell({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle: string
  children: ReactNode
}) {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <div className="flex min-h-screen">
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopNav title={title} subtitle={subtitle} onMenu={() => setMenuOpen(true)} />

        <main className="flex-1 space-y-4 p-4 md:space-y-5 md:p-6">{children}</main>
      </div>
    </div>
  )
}
