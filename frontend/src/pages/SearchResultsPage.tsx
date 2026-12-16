import { useSuspenseInfiniteQuery, useSuspenseQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'

import { SearchForm } from '@/components/search/SearchForm'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { categoriesQuery, citiesQuery, searchQuery } from '@/lib/api/queries'
import { price, standing } from '@/lib/format'

export function SearchResultsPage() {
  const [params] = useSearchParams()
  const category = params.get('category') ?? ''
  const city = params.get('city') ?? ''
  // A new search starts with fresh pickers and results.
  return <Results key={`${category}/${city}`} category={category} city={city} />
}

function Results({ category, city }: { category: string; city: string }) {
  const { data: categories } = useSuspenseQuery(categoriesQuery)
  const { data: cities } = useSuspenseQuery(citiesQuery)
  const { data, hasNextPage, fetchNextPage, isFetchingNextPage } = useSuspenseInfiniteQuery(searchQuery(category, city))
  const [newCategory, setNewCategory] = useState<string | null>(category || null)
  const [newCity, setNewCity] = useState<string | null>(city || null)

  const cards = data.pages.flatMap((page) => page.items)
  const total = data.pages[0].total
  const name = (options: { slug: string; name: string }[], slug: string) =>
    options.find((option) => option.slug === slug)?.name ?? slug

  return (
    <div className="space-y-6">
      <SearchForm category={newCategory} city={newCity} onCategoryChange={setNewCategory} onCityChange={setNewCity} />
      <h1 className="text-xl font-semibold">
        {name(categories, category)} · {name(cities, city)} · {total} {total === 1 ? 'specialist' : 'specialists'}
      </h1>
      {cards.length ? (
        <ul className="space-y-4">
          {cards.map((card) => (
            <li key={card.id}>
              <Link to={`/listings/${card.id}`} className="block">
                <Card className="hover:bg-muted/50">
                  <CardHeader>
                    <CardTitle>{card.specialist_name}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-1">
                    <p className="text-sm text-muted-foreground">{standing(card.recommendations, card.member_since)}</p>
                    <p>
                      {card.services.map((service) => `${service.name}: ${price(service.price_cents)}`).join(' · ')}
                    </p>
                  </CardContent>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted-foreground">No specialists in this city yet.</p>
      )}
      {hasNextPage && (
        <Button variant="outline" className="w-full" disabled={isFetchingNextPage} onClick={() => fetchNextPage()}>
          Show more
        </Button>
      )}
    </div>
  )
}
