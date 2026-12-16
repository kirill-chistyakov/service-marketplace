import { useSuspenseQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { listingQuery } from '@/lib/api/queries'

// 11000 → "110 EUR", 15050 → "150.50 EUR".
const price = (cents: number) => `${cents % 100 ? (cents / 100).toFixed(2) : cents / 100} EUR`

export function ListingPage() {
  const { listingId = '' } = useParams()
  const { data: listing } = useSuspenseQuery(listingQuery(listingId))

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

  const { specialist, recommendations } = listing
  return (
    <div className="grid gap-6 md:grid-cols-[1fr_16rem]">
      <div className="space-y-6">
        <header className="space-y-1">
          <h1 className="text-2xl font-semibold">{specialist.first_name}</h1>
          <p>
            {listing.category.name} · {listing.city.name}
          </p>
          <p className="text-sm text-muted-foreground">
            {recommendations} {recommendations === 1 ? 'recommendation' : 'recommendations'} · Member since{' '}
            {new Date(specialist.member_since).getFullYear()}
          </p>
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
