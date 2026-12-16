import { useSuspenseQuery } from '@tanstack/react-query'
import { useState } from 'react'

import { SearchForm } from '@/components/search/SearchForm'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import { categoriesQuery } from '@/lib/api/queries'
import { cn } from '@/lib/utils'

export function HomePage() {
  const { data: categories } = useSuspenseQuery(categoriesQuery)
  const [category, setCategory] = useState<string | null>(null)
  const [city, setCity] = useState<string | null>(null)

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Find a specialist</h1>
      <SearchForm category={category} city={city} onCategoryChange={setCategory} onCityChange={setCity} />
      <section className="space-y-4" aria-labelledby="categories">
        <h2 id="categories" className="text-lg font-semibold">
          Categories
        </h2>
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {categories.map((option) => (
            <li key={option.slug}>
              <button
                type="button"
                className="w-full text-left"
                aria-pressed={category === option.slug}
                onClick={() => setCategory(option.slug)}
              >
                <Card className={cn(category === option.slug && 'ring-2 ring-primary')}>
                  <CardHeader>
                    <CardTitle>{option.name}</CardTitle>
                  </CardHeader>
                </Card>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
