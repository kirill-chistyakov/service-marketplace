import { useId } from 'react'

import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

type Option = { slug: string; name: string }

type Props = {
  label: string
  placeholder: string
  options: Option[]
  value: string | null
  onChange: (value: string | null) => void
  error?: string
}

// A list with its name above it and the error under it (NFR-14, NFR-15).
export function SelectField({ label, placeholder, options, value, onChange, error }: Props) {
  const id = useId()
  const items = options.map((option) => ({ value: option.slug, label: option.name }))
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Select items={items} value={value} onValueChange={onChange}>
        <SelectTrigger
          id={id}
          className="w-full"
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
        >
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {error && (
        <p id={`${id}-error`} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}
