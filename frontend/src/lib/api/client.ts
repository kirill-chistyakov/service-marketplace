import createClient from 'openapi-fetch'

import type { paths } from './schema'

// A 5xx answer or no answer at all. Every screen shows the same message for it.
export class ServerError extends Error {
  constructor() {
    super('Server error')
    this.name = 'ServerError'
  }
}

// A 401 answer: the action needs an account. Left out: /v1/me, where 401 means a guest,
// sign in, where it means a wrong phone or password, and sign out, where the session already ended.
export class UnauthorizedError extends Error {
  constructor() {
    super('Unauthorized')
    this.name = 'UnauthorizedError'
  }
}

const notAnAction = new Set(['/v1/me', '/v1/auth/sign-in', '/v1/auth/sign-out'])

export const api = createClient<paths>()

api.use({
  onResponse({ response, schemaPath }) {
    if (response.status >= 500) throw new ServerError()
    if (response.status === 401 && !notAnAction.has(schemaPath)) throw new UnauthorizedError()
  },
  onError() {
    throw new ServerError()
  },
})
