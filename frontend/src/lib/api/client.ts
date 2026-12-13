import createClient from 'openapi-fetch'

import type { paths } from './schema'

// A 5xx answer or no answer at all. Every screen shows the same message for it.
export class ServerError extends Error {
  constructor() {
    super('Server error')
    this.name = 'ServerError'
  }
}

export const api = createClient<paths>()

api.use({
  onResponse({ response }) {
    if (response.status >= 500) throw new ServerError()
  },
  onError() {
    throw new ServerError()
  },
})
