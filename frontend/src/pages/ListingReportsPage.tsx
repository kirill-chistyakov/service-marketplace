import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { Link, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'

import { OnlyModerator } from '@/components/layout/OnlyModerator'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { api } from '@/lib/api/client'
import { listingQuery, reportedListingsQuery, reportsQuery } from '@/lib/api/queries'
import { price, reportTime, standing } from '@/lib/format'

export function ListingReportsPage() {
  return (
    <OnlyModerator>
      <ListingReports />
    </OnlyModerator>
  )
}

function ListingReports() {
  const { listingId = '' } = useParams()
  const { data: listing } = useSuspenseQuery(listingQuery(listingId))
  const { data: reports } = useSuspenseQuery(reportsQuery(listingId))
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  const block = useMutation({
    mutationFn: async () => {
      const { response } = await api.POST('/v1/listings/{listingId}/block', { params: { path: { listingId } } })
      if (!response.ok) throw new Error(response.statusText)
    },
    onSuccess: async () => {
      queryClient.removeQueries({ queryKey: listingQuery(listingId).queryKey })
      await queryClient.invalidateQueries({ queryKey: reportedListingsQuery.queryKey, exact: true })
      navigate('/reports')
      toast.success('The specialist is blocked.')
    },
  })

  const back = (
    <Link to="/reports" className="underline">
      ← Reports
    </Link>
  )
  if (!listing)
    return (
      <div className="space-y-2">
        {back}
        <h1 className="text-2xl font-semibold">This listing is not available.</h1>
      </div>
    )

  const name = listing.specialist.first_name
  return (
    <div className="space-y-6">
      {back}
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold">{name}</h1>
          <p>
            {listing.category.name} · {listing.city.name} ·{' '}
            {standing(listing.recommendations, listing.specialist.member_since)}
          </p>
          <p className="text-sm text-muted-foreground">
            {listing.services.map((service) => `${service.name}: ${price(service.price_cents)}`).join(' · ')}
          </p>
        </div>
        <Dialog>
          <DialogTrigger render={<Button variant="destructive" />}>Block {name}</DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Block {name}?</DialogTitle>
              <DialogDescription>
                {name} will not be able to sign in, and people will stop seeing the listing.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
              <Button variant="destructive" disabled={block.isPending} onClick={() => block.mutate()}>
                Block
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </header>
      <section className="space-y-3" aria-labelledby="reports">
        <h2 id="reports" className="text-lg font-semibold">
          Reports ({reports.length})
        </h2>
        <ul className="space-y-3">
          {reports.map((report) => (
            <li key={report.id}>
              <p className="text-sm text-muted-foreground">
                {report.author_name} · {reportTime(report.created_at)}
              </p>
              <p>"{report.text}"</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
