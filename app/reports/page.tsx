'use client'

import { useEffect, useState } from 'react'
import { Shell } from '@/components/dashboard/shell'
import { ReportMetrics } from '@/components/dashboard/report-metrics'
import { OccupancyChart } from '@/components/dashboard/occupancy-chart'
import { RevenueChart } from '@/components/dashboard/revenue-chart'
import { BreakdownList } from '@/components/dashboard/breakdown-list'
import { AuthGate } from '@/components/dashboard/auth-gate'

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8080'

export default function ReportsPage() {
  const [revenueByType, setRevenueByType] = useState<{ type: string; value: number; share: number }[]>([])

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`${API_BASE}/api/parking/revenue-by-type`, { cache: 'no-store' })
        const json = await res.json()
        setRevenueByType(json.revenueByType ?? [])
      } catch {
        setRevenueByType([])
      }
    }
    load()
  }, [])

  return (
    <AuthGate>
      <Shell title="Reports" subtitle="Performance analytics and usage trends">
        <ReportMetrics />

        <div className="grid grid-cols-1 gap-4 md:gap-5 xl:grid-cols-3">
          <div className="xl:col-span-2">
            <OccupancyChart />
          </div>
          <div>
            <BreakdownList
              title="Revenue by Vehicle"
              subtitle="This week · by type"
              items={revenueByType.map((r) => ({
                label: r.type,
                value: r.value,
                share: r.share,
              }))}
            />
          </div>
        </div>

        <RevenueChart />
      </Shell>
    </AuthGate>
  )
}
