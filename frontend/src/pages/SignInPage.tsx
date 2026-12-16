import { useMutation, useQueryClient } from '@tanstack/react-query'
import { type FormEvent, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { api } from '@/lib/api/client'
import { meQuery } from '@/lib/api/queries'
import { nextPath, signUpPath } from '@/lib/auth/next'
import { cleanPhone } from '@/lib/auth/phone'

export function SignInPage() {
  const [search] = useSearchParams()
  const next = nextPath(search)
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [error, setError] = useState<string>()

  const signIn = useMutation({
    mutationFn: async (body: { phone: string; password: string }) => {
      const { data, response } = await api.POST('/v1/auth/sign-in', { body })
      return { data, status: response.status }
    },
    onSuccess: ({ data, status }) => {
      if (data) {
        queryClient.setQueryData(meQuery.queryKey, data)
        navigate(next, { replace: true })
      } else {
        setError(status === 403 ? 'This account is blocked.' : 'Wrong phone or password.')
      }
    },
  })

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setError(undefined)
    signIn.mutate({ phone: cleanPhone(String(form.get('phone') ?? '')), password: String(form.get('password') ?? '') })
  }

  return (
    <Card className="mx-auto max-w-sm">
      <CardHeader>
        <CardTitle>
          <h1 className="text-2xl font-semibold">Sign in</h1>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form noValidate onSubmit={onSubmit}>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="phone">Phone</FieldLabel>
              <Input id="phone" name="phone" type="tel" autoComplete="tel" placeholder="+31 6 1234 5678" />
            </Field>
            <Field>
              <FieldLabel htmlFor="password">Password</FieldLabel>
              <Input id="password" name="password" type="password" autoComplete="current-password" />
            </Field>
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            <Button type="submit" className="w-full" disabled={signIn.isPending}>
              Sign in
            </Button>
          </FieldGroup>
        </form>
        <p className="mt-4 text-center text-sm">
          No account?{' '}
          <Link to={signUpPath(next)} className="underline">
            Sign up
          </Link>
        </p>
      </CardContent>
    </Card>
  )
}
