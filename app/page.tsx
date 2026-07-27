import { Shell } from '@/components/dashboard/shell'
import { StatCards } from '@/components/dashboard/stat-cards'
import { OccupancyChart } from '@/components/dashboard/occupancy-chart'
import { SearchVehicle } from '@/components/dashboard/search-vehicle'
import { RecentVehicles } from '@/components/dashboard/recent-vehicles'
import { ParkingMap } from '@/components/dashboard/parking-map'
import { Operations } from '@/components/dashboard/operations'
import { AuthGate } from '@/components/dashboard/auth-gate'

export default function Page() {
  return (
    <AuthGate>
      <Shell title="Dashboard" subtitle="Live parking operations · Java backend connected">
        <StatCards />

      <div className="grid grid-cols-1 gap-4 md:gap-5 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <OccupancyChart />
        </div>
        <div>
          <SearchVehicle />
        </div>
      </div>

        <div className="grid grid-cols-1 gap-4 md:gap-5 xl:grid-cols-3">
          <div className="xl:col-span-2 space-y-4 md:space-y-5">
            <RecentVehicles />
            <ParkingMap />
          </div>
          <div>
            <Operations />
          </div>
        </div>
      </Shell>
    </AuthGate>
  )
}
