import { type ComponentProps, type ReactNode, useId } from 'react'

import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

type Props = {
  name: string
  label: string
  error?: ReactNode
} & Omit<ComponentProps<typeof Input>, 'name' | 'id'>

// A field with its name above it and the error under it (NFR-14, NFR-15).
export function TextField({ name, label, error, ...props }: Props) {
  const id = useId()
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} name={name} aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined} {...props} />
      {error && (
        <p id={`${id}-error`} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}
