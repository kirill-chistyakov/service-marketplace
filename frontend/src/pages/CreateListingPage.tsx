import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { XIcon } from 'lucide-react'
import { type FormEvent, useState } from 'react'
import { Navigate, useNavigate } from 'react-router'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { api } from '@/lib/api/client'
import { categoriesQuery, citiesQuery, meQuery } from '@/lib/api/queries'
import { signUpPath } from '@/lib/auth/next'

type Row = { key: number; name: string; price: string }
type Field = 'category' | 'city' | 'services' | 'name' | 'price'

// The API names the wrong field in `detail` (422).
const wrongField: Record<Field, string> = {
  category: 'Pick a category.',
  city: 'Pick a city.',
  services: 'Add at least one service.',
  name: 'Write the name of each service.',
  price: 'Use a price like 110 or 110.50, up to 100 000 EUR.',
}

// "110" or "110,50" EUR to cents. NaN when it is not a price.
function toCents(price: string): number {
  const text = price.trim().replace(',', '.')
  return /^\d+(\.\d{1,2})?$/.test(text) ? Math.round(Number(text) * 100) : NaN
}

// The same checks as the API, in the order of the form.
function firstWrongField(
  category: string | null,
  city: string | null,
  services: { name: string; price_cents: number }[],
): Field | undefined {
  if (!category) return 'category'
  if (!city) return 'city'
  if (services.length === 0) return 'services'
  if (services.some((service) => !service.name)) return 'name'
  if (services.some((service) => Number.isNaN(service.price_cents) || service.price_cents > 10_000_000)) return 'price'
}

// Select shows the name of the picked slug.
const toItems = (options: { slug: string; name: string }[]) =>
  options.map((option) => ({ value: option.slug, label: option.name }))

let nextKey = 1
const emptyRow = (): Row => ({ key: nextKey++, name: '', price: '' })

export function CreateListingPage() {
  const { data: me } = useSuspenseQuery(meQuery)
  const { data: categories } = useSuspenseQuery(categoriesQuery)
  const { data: cities } = useSuspenseQuery(citiesQuery)
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const [category, setCategory] = useState<string | null>(null)
  const [city, setCity] = useState<string | null>(null)
  const [rows, setRows] = useState<Row[]>(() => [emptyRow()])
  const [error, setError] = useState<{ field: Field; text: string }>()

  const publish = useMutation({
    mutationFn: async (body: { category: string; city: string; services: { name: string; price_cents: number }[] }) => {
      const { data, error, response } = await api.POST('/v1/listings', {
        body,
      })
      return { data, error, status: response.status }
    },
    onSuccess: async ({ data, error, status }) => {
      if (data) {
        queryClient.setQueryData(meQuery.queryKey, (old) => (old ? { ...old, listing_id: data.id } : old))
        navigate(`/listings/${data.id}`, { replace: true })
      } else if (status === 409) {
        // The user already has a listing: open it.
        const fresh = await queryClient.fetchQuery({
          ...meQuery,
          staleTime: 0,
        })
        navigate(fresh?.listing_id ? `/listings/${fresh.listing_id}` : '/', {
          replace: true,
        })
      } else {
        const detail = error?.detail === 'price_cents' ? 'price' : error?.detail
        const field = (detail && detail in wrongField ? detail : 'services') as Field
        setError({ field, text: wrongField[field] })
      }
    },
  })

  // Only for a signed-in user without a listing.
  if (!me) return <Navigate to={signUpPath('/listings/new')} replace />
  if (me.listing_id) return <Navigate to={`/listings/${me.listing_id}`} replace />

  const errorFor = (field: Field) => (error?.field === field ? error.text : undefined)
  const setRow = (key: number, change: Partial<Row>) => {
    setRows((rows) => rows.map((row) => (row.key === key ? { ...row, ...change } : row)))
    setError(undefined)
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const services = rows.map((row) => ({ name: row.name.trim(), price_cents: toCents(row.price) }))
    const field = firstWrongField(category, city, services)
    setError(field && { field, text: wrongField[field] })
    if (!field && category && city) publish.mutate({ category, city, services })
  }

  return (
    <Card className="mx-auto max-w-lg">
      <CardHeader>
        <CardTitle>
          <h1 className="text-2xl font-semibold">Create a listing</h1>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form noValidate onSubmit={onSubmit}>
          <FieldGroup>
            <Field data-invalid={!!errorFor('category')}>
              <FieldLabel htmlFor="category">Category</FieldLabel>
              <Select
                items={toItems(categories)}
                value={category}
                onValueChange={(value) => {
                  setCategory(value)
                  setError(undefined)
                }}
              >
                <SelectTrigger
                  id="category"
                  className="w-full"
                  aria-invalid={!!errorFor('category')}
                  aria-describedby="category-error"
                >
                  <SelectValue placeholder="Pick a category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((option) => (
                    <SelectItem key={option.slug} value={option.slug}>
                      {option.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldError id="category-error">{errorFor('category')}</FieldError>
            </Field>
            <Field data-invalid={!!errorFor('city')}>
              <FieldLabel htmlFor="city">City</FieldLabel>
              <Select
                items={toItems(cities)}
                value={city}
                onValueChange={(value) => {
                  setCity(value)
                  setError(undefined)
                }}
              >
                <SelectTrigger
                  id="city"
                  className="w-full"
                  aria-invalid={!!errorFor('city')}
                  aria-describedby="city-error"
                >
                  <SelectValue placeholder="Pick a city" />
                </SelectTrigger>
                <SelectContent>
                  {cities.map((option) => (
                    <SelectItem key={option.slug} value={option.slug}>
                      {option.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldError id="city-error">{errorFor('city')}</FieldError>
            </Field>
            <FieldSet>
              <FieldLegend variant="label">Services</FieldLegend>
              {rows.map((row, index) => (
                <div key={row.key} className="flex items-center gap-2">
                  <FieldLabel htmlFor={`service-${row.key}`} className="sr-only">
                    Service {index + 1}
                  </FieldLabel>
                  <Input
                    id={`service-${row.key}`}
                    placeholder="Drain cleaning"
                    value={row.name}
                    onChange={(event) => setRow(row.key, { name: event.target.value })}
                  />
                  <FieldLabel htmlFor={`price-${row.key}`} className="sr-only">
                    Price {index + 1}, EUR
                  </FieldLabel>
                  <Input
                    id={`price-${row.key}`}
                    placeholder="110"
                    inputMode="decimal"
                    className="w-24"
                    value={row.price}
                    onChange={(event) => setRow(row.key, { price: event.target.value })}
                  />
                  <span className="text-sm" aria-hidden>
                    EUR
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Remove service ${index + 1}`}
                    onClick={() => setRows((rows) => rows.filter((other) => other.key !== row.key))}
                  >
                    <XIcon />
                  </Button>
                </div>
              ))}
              <FieldError>{errorFor('services') ?? errorFor('name') ?? errorFor('price')}</FieldError>
              <Button
                type="button"
                variant="outline"
                className="w-fit"
                onClick={() => setRows((rows) => [...rows, emptyRow()])}
              >
                Add a service
              </Button>
            </FieldSet>
            <Button type="submit" className="w-full" disabled={publish.isPending}>
              Publish
            </Button>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  )
}
