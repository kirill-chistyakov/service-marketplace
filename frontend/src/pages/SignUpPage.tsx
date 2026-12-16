import { useMutation, useQueryClient } from '@tanstack/react-query'
import { type FormEvent, type ReactNode, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'

import { TextField } from '@/components/form/TextField'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { api } from '@/lib/api/client'
import { meQuery } from '@/lib/api/queries'
import type { components } from '@/lib/api/schema'
import { nextPath, signInPath } from '@/lib/auth/next'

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
      // People write phones with spaces and dashes; the API wants +31612345678.
      phone: text('phone').replace(/[\s\-()]/g, ''),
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
        <form noValidate onSubmit={onSubmit} className="space-y-4">
          <TextField name="first_name" label="First name" autoComplete="given-name" error={errors.first_name} />
          <TextField name="last_name" label="Last name" autoComplete="family-name" error={errors.last_name} />
          <TextField
            name="phone"
            label="Phone"
            type="tel"
            autoComplete="tel"
            placeholder="+31 6 1234 5678"
            error={errors.phone}
          />
          <TextField
            name="password"
            label="Password"
            type="password"
            autoComplete="new-password"
            error={errors.password}
          />
          <Button type="submit" className="w-full" disabled={signUp.isPending}>
            Sign up
          </Button>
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
