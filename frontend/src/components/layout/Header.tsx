import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router'

import { Button, buttonVariants } from '@/components/ui/button'
import { api } from '@/lib/api/client'
import { meQuery } from '@/lib/api/queries'

const ghost = buttonVariants({ variant: 'ghost' })

export function Header() {
  const { data: me, isPending } = useQuery(meQuery)
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  const signOut = useMutation({
    mutationFn: () => api.POST('/v1/auth/sign-out'),
    onSuccess: () => {
      queryClient.setQueryData(meQuery.queryKey, null)
      navigate('/')
    },
  })

  return (
    <header className="border-b">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-3">
        <Link to="/" className="font-semibold">
          Service Marketplace
        </Link>
        {/* Nothing until /v1/me answers, so a signed-in user never sees the guest links blink. */}
        {!isPending && (
          <nav className="flex gap-2">
            {!me && (
              <>
                <Link to="/listings/new" className={ghost}>
                  Create a listing
                </Link>
                <Link to="/sign-in" className={buttonVariants()}>
                  Sign in
                </Link>
              </>
            )}
            {me?.role === 'user' && (
              <>
                <Link to="/messages" className={ghost}>
                  Messages
                </Link>
                <Link to={me.listing_id ? `/listings/${me.listing_id}` : '/listings/new'} className={ghost}>
                  My listing
                </Link>
              </>
            )}
            {me?.role === 'moderator' && (
              <Link to="/reports" className={ghost}>
                Reports
              </Link>
            )}
            {me && (
              <Button variant="outline" onClick={() => signOut.mutate()} disabled={signOut.isPending}>
                Sign out
              </Button>
            )}
          </nav>
        )}
      </div>
    </header>
  )
}
