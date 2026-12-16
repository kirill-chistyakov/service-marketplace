import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

import { ServerError, UnauthorizedError } from '@/lib/api/client'
import { signUpPath } from '@/lib/auth/next'
import { router } from '@/router'

function onError(error: Error) {
  if (error instanceof ServerError) {
    toast.error('Something went wrong. Try again.', { id: 'server-error' })
  }
  // An action that needs an account opens Sign up, and after it the user comes back here.
  if (error instanceof UnauthorizedError && window.location.pathname !== '/sign-up') {
    void router.navigate(signUpPath(window.location.pathname + window.location.search))
  }
}

export const queryClient = new QueryClient({
  queryCache: new QueryCache({ onError }),
  mutationCache: new MutationCache({ onError }),
  defaultOptions: { queries: { retry: false } },
})
