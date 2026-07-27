'use client'

import { useEffect, useState } from 'react'
import { Shell } from '@/components/dashboard/shell'
import { RevenueSummary } from '@/components/dashboard/revenue-summary'
import { RevenueChart } from '@/components/dashboard/revenue-chart'
import { BreakdownList } from '@/components/dashboard/breakdown-list'
import { AuthGate } from '@/components/dashboard/auth-gate'

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8080'

export default function RevenuePage() {
  const [revenueByType, setRevenueByType] = useState<{ type: string; value: number; share: number }[]>([])
  const [paymentMethods, setPaymentMethods] = useState<{ method: string; value: number; share: number }[]>([])

  useEffect(() => {
    async function load() {
      try {
        const [typeRes, payRes] = await Promise.all([
          fetch(`${API_BASE}/api/parking/revenue-by-type`, { cache: 'no-store' }),
          fetch(`${API_BASE}/api/parking/payment-methods`, { cache: 'no-store' }),
        ])
        const typeJson = await typeRes.json()
        const payJson = await payRes.json()
        setRevenueByType(typeJson.revenueByType ?? [])
        setPaymentMethods(payJson.paymentMethods ?? [])
      } catch {
        // fallback empty
      }
    }
    load()
  }, [])

  return (
    <AuthGate>
      <Shell title="Revenue" subtitle="Earnings, breakdowns and payment insights">
        <RevenueSummary />

        <RevenueChart />

        <div className="grid grid-cols-1 gap-4 md:gap-5 xl:grid-cols-2">
          <BreakdownList
            title="Revenue by Vehicle Type"
            subtitle="This week · share of earnings"
            items={revenueByType.map((r) => ({
              label: r.type,
              value: r.value,
              share: r.share,
            }))}
          />
          <BreakdownList
            title="Payment Methods"
            subtitle="This week · by channel"
            items={paymentMethods.map((p) => ({
              label: p.method,
              value: p.value,
              share: p.share,
            }))}
          />
        </div>
      </Shell>
    </AuthGate>
  )
}
