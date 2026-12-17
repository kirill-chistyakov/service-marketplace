import { useMutation, useQueryClient } from '@tanstack/react-query'

import { Button } from '@/components/ui/button'
import { api } from '@/lib/api/client'
import { listingQuery } from '@/lib/api/queries'

export function Recommend({
  listingId,
  specialistName,
  recommended,
}: {
  listingId: string
  specialistName: string
  recommended: boolean
}) {
  const queryClient = useQueryClient()

  const recommend = useMutation({
    mutationFn: async () => {
      const { response } = await api.PUT('/v1/listings/{listingId}/recommendation', {
        params: { path: { listingId } },
      })
      return response.status
    },
    onSuccess: (status) => {
      if (status !== 204) return
      queryClient.setQueryData(listingQuery(listingId).queryKey, (old) =>
        old ? { ...old, recommendations: old.recommendations + 1, recommended_by_me: true } : old,
      )
    },
  })

  return (
    <div className="space-y-1">
      {/* A second recommendation does not count, so the button stops working. */}
      <Button
        variant="outline"
        className="w-full"
        disabled={recommended || recommend.isPending}
        onClick={() => recommend.mutate()}
      >
        {recommended ? 'Recommended' : 'Recommend'}
      </Button>
      {recommend.data === 403 && (
        <p role="alert" className="text-sm text-destructive">
          Write to {specialistName} first.
        </p>
      )}
    </div>
  )
}
