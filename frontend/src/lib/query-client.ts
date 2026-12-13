import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

import { ServerError } from '@/lib/api/client'

function showServerError(error: Error) {
  if (error instanceof ServerError) {
    toast.error('Something went wrong. Try again.', { id: 'server-error' })
  }
}

export const queryClient = new QueryClient({
  queryCache: new QueryCache({ onError: showServerError }),
  mutationCache: new MutationCache({ onError: showServerError }),
  defaultOptions: { queries: { retry: false } },
})
