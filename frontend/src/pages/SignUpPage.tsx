import { useMutation, useQueryClient } from '@tanstack/react-query'
import { type FormEvent, type ReactNode, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { api } from '@/lib/api/client'
import { meQuery } from '@/lib/api/queries'
import type { components } from '@/lib/api/schema'
import { nextPath, signInPath } from '@/lib/auth/next'
import { cleanPhone } from '@/lib/auth/phone'

type SignUp = components['schemas']['SignUp']
type Field = keyof SignUp

// The API names the wrong field in `detail` (422).
const wrongField: Record<Field, string> = {
  first_name: 'Write your first name.',
  last_name: 'Write your last name.',
  phone: 'Use the format +31 6 1234 5678',
  password: 'Use at least 8 characters.',
}

export function SignUpPage() {
  const [search] = useSearchParams()
  const next = nextPath(search)
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [errors, setErrors] = useState<Partial<Record<Field, ReactNode>>>({})

  const signUp = useMutation({
    mutationFn: async (body: SignUp) => {
      const { data, error, response } = await api.POST('/v1/auth/sign-up', { body })
      return { data, error, status: response.status }
    },
    onSuccess: ({ data, error, status }) => {
      if (data) {
        queryClient.setQueryData(meQuery.queryKey, data)
        navigate(next, { replace: true })
      } else if (status === 409) {
        setErrors({
          phone: (
            <>
              An account with this phone already exists.{' '}
              <Link to={signInPath(next)} className="underline">
                Sign in
              </Link>
            </>
          ),
        })
      } else if (error?.detail && error.detail in wrongField) {
        const field = error.detail as Field
        setErrors({ [field]: wrongField[field] })
      }
    },
  })

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const text = (name: Field) => String(form.get(name) ?? '')
    setErrors({})
    signUp.mutate({
      first_name: text('first_name').trim(),
      last_name: text('last_name').trim(),
      phone: cleanPhone(text('phone')),
      password: text('password'),
    })
  }

  return (
    <Card className="mx-auto max-w-sm">
      <CardHeader>
        <CardTitle>
          <h1 className="text-2xl font-semibold">Sign up</h1>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form noValidate onSubmit={onSubmit}>
          <FieldGroup>
            <Field data-invalid={!!errors.first_name}>
              <FieldLabel htmlFor="first_name">First name</FieldLabel>
              <Input
                id="first_name"
                name="first_name"
                autoComplete="given-name"
                aria-invalid={!!errors.first_name}
                aria-describedby="first_name-error"
              />
              <FieldError id="first_name-error">{errors.first_name}</FieldError>
            </Field>
            <Field data-invalid={!!errors.last_name}>
              <FieldLabel htmlFor="last_name">Last name</FieldLabel>
              <Input
                id="last_name"
                name="last_name"
                autoComplete="family-name"
                aria-invalid={!!errors.last_name}
                aria-describedby="last_name-error"
              />
              <FieldError id="last_name-error">{errors.last_name}</FieldError>
            </Field>
            <Field data-invalid={!!errors.phone}>
              <FieldLabel htmlFor="phone">Phone</FieldLabel>
              <Input
                id="phone"
                name="phone"
                type="tel"
                autoComplete="tel"
                placeholder="+31 6 1234 5678"
                aria-invalid={!!errors.phone}
                aria-describedby="phone-error"
              />
              <FieldError id="phone-error">{errors.phone}</FieldError>
            </Field>
            <Field data-invalid={!!errors.password}>
              <FieldLabel htmlFor="password">Password</FieldLabel>
              <Input
                id="password"
                name="password"
                type="password"
                autoComplete="new-password"
                aria-invalid={!!errors.password}
                aria-describedby="password-error"
              />
              <FieldError id="password-error">{errors.password}</FieldError>
            </Field>
            <Button type="submit" className="w-full" disabled={signUp.isPending}>
              Sign up
            </Button>
          </FieldGroup>
        </form>
        <p className="mt-4 text-center text-sm">
          Have an account?{' '}
          <Link to={signInPath(next)} className="underline">
            Sign in
          </Link>
        </p>
      </CardContent>
    </Card>
  )
}
