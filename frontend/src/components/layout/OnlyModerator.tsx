import { useSuspenseQuery } from '@tanstack/react-query'
import type { ReactNode } from 'react'

import { meQuery } from '@/lib/api/queries'

export function OnlyModerator({ children }: { children: ReactNode }) {
  const { data: me } = useSuspenseQuery(meQuery)
  if (me?.role !== 'moderator') return <p className="py-16 text-center">Only the moderator can see this page.</p>
  return children
}
