import { useSuspenseQuery } from '@tanstack/react-query'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router'

import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { categoriesQuery, citiesQuery } from '@/lib/api/queries'

type Props = {
  category: string | null
  city: string | null
  onCategoryChange: (category: string | null) => void
  onCityChange: (city: string | null) => void
}

const searchPath = (category: string, city: string) => `/search?${new URLSearchParams({ category, city })}`

// Category and city pickers with Search, which works only when both are picked.
export function SearchForm({ category, city, onCategoryChange, onCityChange }: Props) {
  const { data: categories } = useSuspenseQuery(categoriesQuery)
  const { data: cities } = useSuspenseQuery(citiesQuery)
  const navigate = useNavigate()

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    if (category && city) navigate(searchPath(category, city))
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-2 sm:flex-row">
      <Picker label="Category" options={categories} value={category} onChange={onCategoryChange} />
      <Picker label="City" options={cities} value={city} onChange={onCityChange} />
      <Button type="submit" disabled={!category || !city}>
        Search
      </Button>
    </form>
  )
}

type PickerProps = {
  label: string
  options: { slug: string; name: string }[]
  value: string | null
  onChange: (value: string | null) => void
}

function Picker({ label, options, value, onChange }: PickerProps) {
  return (
    <Select
      items={options.map((option) => ({ value: option.slug, label: option.name }))}
      value={value}
      onValueChange={onChange}
    >
      <SelectTrigger aria-label={label} className="w-full sm:w-56">
        <SelectValue placeholder={label} />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.slug} value={option.slug}>
            {option.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
