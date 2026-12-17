import { useSuspenseQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router'

import { buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { listingQuery, meQuery } from '@/lib/api/queries'
import { signUpPath } from '@/lib/auth/next'
import { price, standing } from '@/lib/format'
import { cn } from '@/lib/utils'

export function ListingPage() {
  const { listingId = '' } = useParams()
  const { data: listing } = useSuspenseQuery(listingQuery(listingId))
  const { data: me } = useSuspenseQuery(meQuery)

  if (!listing) {
    return (
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold">This listing is not available.</h1>
        <Link to="/" className="underline">
          Home
        </Link>
      </div>
    )
  }

  const { specialist } = listing
  return (
    <div className="grid gap-6 md:grid-cols-[1fr_16rem]">
      <div className="space-y-6">
        <header className="space-y-1">
          <h1 className="text-2xl font-semibold">{specialist.first_name}</h1>
          <p>
            {listing.category.name} · {listing.city.name}
          </p>
          <p className="text-sm text-muted-foreground">{standing(listing.recommendations, specialist.member_since)}</p>
        </header>
        <section className="space-y-2" aria-labelledby="services">
          <h2 id="services" className="text-lg font-semibold">
            Services
          </h2>
          <ul className="divide-y">
            {listing.services.map((service) => (
              <li key={service.name} className="flex justify-between py-2">
                <span>{service.name}</span>
                <span>{price(service.price_cents)}</span>
              </li>
            ))}
          </ul>
        </section>
        <section className="space-y-2" aria-labelledby="reviews">
          <h2 id="reviews" className="text-lg font-semibold">
            Reviews
          </h2>
          {listing.reviews.length ? (
            <ul className="space-y-3">
              {listing.reviews.map((review) => (
                <li key={review.id}>
                  <p className="font-medium">{review.author_name}</p>
                  <p>{review.text}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground">No reviews yet.</p>
          )}
        </section>
      </div>
      <Card className="h-fit">
        {me?.id !== specialist.id && (
          <CardContent>
            {/* A guest goes to Sign up first, then comes back to the conversation. */}
            <Link
              to={me ? `/messages/${specialist.id}` : signUpPath(`/messages/${specialist.id}`)}
              state={{ name: `${specialist.first_name} ${specialist.last_name}`, listingId: listing.id }}
              className={cn(buttonVariants(), 'w-full')}
            >
              Write a message
            </Link>
          </CardContent>
        )}
        <CardHeader>
          <CardTitle>
            <h2>Contacts</h2>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <a href={`tel:${specialist.phone.replaceAll(' ', '')}`} className="underline">
            {specialist.phone}
          </a>
        </CardContent>
      </Card>
    </div>
  )
}
