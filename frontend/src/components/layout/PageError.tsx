import { useRouteError } from 'react-router'

import { ServerError } from '@/lib/api/client'

// The message about a server error is already in the corner, so the page stays empty.
export function PageError() {
  const error = useRouteError()
  if (error instanceof ServerError) return null
  throw error
}
