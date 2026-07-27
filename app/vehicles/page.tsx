import { Shell } from '@/components/dashboard/shell'
import { StatCards } from '@/components/dashboard/stat-cards'
import { VehiclesTable } from '@/components/dashboard/vehicles-table'
import { Operations } from '@/components/dashboard/operations'
import { AuthGate } from '@/components/dashboard/auth-gate'

export default function VehiclesPage() {
  return (
    <AuthGate>
      <Shell title="Vehicles" subtitle="Manage active and past parking sessions">
        <StatCards />

        <div className="grid grid-cols-1 gap-4 md:gap-5 xl:grid-cols-3">
          <div className="xl:col-span-2">
            <VehiclesTable />
          </div>
          <div>
            <Operations />
          </div>
        </div>
      </Shell>
    </AuthGate>
  )
}
