import { Shell } from '@/components/dashboard/shell'
import { ZonesOverview } from '@/components/dashboard/zones-overview'
import { ParkingMap } from '@/components/dashboard/parking-map'
import { AuthGate } from '@/components/dashboard/auth-gate'

export default function SlotsPage() {
  return (
    <AuthGate>
      <Shell title="Slots" subtitle="Live slot availability across all zones">
        <ZonesOverview />
        <ParkingMap />
      </Shell>
    </AuthGate>
  )
}
