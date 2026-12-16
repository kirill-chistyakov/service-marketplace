import { queryOptions } from '@tanstack/react-query'

import { api } from '@/lib/api/client'

export const categoriesQuery = queryOptions({
  queryKey: ['categories'],
  queryFn: async () => (await api.GET('/v1/categories')).data ?? [],
})

export const citiesQuery = queryOptions({
  queryKey: ['cities'],
  queryFn: async () => (await api.GET('/v1/cities')).data ?? [],
})

// The signed-in user, or null for a guest.
export const meQuery = queryOptions({
  queryKey: ['me'],
  queryFn: async () => (await api.GET('/v1/me')).data ?? null,
})
