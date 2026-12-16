import createClient from 'openapi-fetch'

import type { paths } from './schema'

// A 5xx answer or no answer at all. Every screen shows the same message for it.
export class ServerError extends Error {
  constructor() {
    super('Server error')
    this.name = 'ServerError'
  }
}

// A 401 answer: the action needs an account. /v1/me is left out: there 401 only means a guest.
export class UnauthorizedError extends Error {
  constructor() {
    super('Unauthorized')
    this.name = 'UnauthorizedError'
  }
}

export const api = createClient<paths>()

api.use({
  onResponse({ response, schemaPath }) {
    if (response.status >= 500) throw new ServerError()
    if (response.status === 401 && schemaPath !== '/v1/me') throw new UnauthorizedError()
  },
  onError() {
    throw new ServerError()
  },
})
