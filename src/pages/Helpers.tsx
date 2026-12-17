import { Leaderboard } from '@/components/Leaderboard'
import { PageHeader } from '@/components/ui'

export default function Helpers() {
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title="Top Helpers"
        subtitle="Caregivers who reply the most, and those readers thank with tips. Tip totals come straight from public onchain records."
      />
      <Leaderboard />
    </div>
  )
}
