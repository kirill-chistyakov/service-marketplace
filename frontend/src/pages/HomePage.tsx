import { useSuspenseQuery } from '@tanstack/react-query'

import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import { categoriesQuery } from '@/lib/api/queries'

export function HomePage() {
  const { data: categories } = useSuspenseQuery(categoriesQuery)

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Find a specialist</h1>
      <section className="space-y-4" aria-labelledby="categories">
        <h2 id="categories" className="text-lg font-semibold">
          Categories
        </h2>
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {categories.map((category) => (
            <li key={category.slug}>
              <Card>
                <CardHeader>
                  <CardTitle>{category.name}</CardTitle>
                </CardHeader>
              </Card>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
