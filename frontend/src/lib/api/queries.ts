import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query'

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

// The listing, or null when it does not exist or its specialist is blocked.
export const listingQuery = (listingId: string) =>
  queryOptions({
    queryKey: ['listings', listingId],
    queryFn: async () => (await api.GET('/v1/listings/{listingId}', { params: { path: { listingId } } })).data ?? null,
  })

// Search results, 20 at a time.
export const searchQuery = (category: string, city: string) =>
  infiniteQueryOptions({
    queryKey: ['listings', { category, city }],
    initialPageParam: 0,
    queryFn: async ({ pageParam }) =>
      (await api.GET('/v1/listings', { params: { query: { category, city, offset: pageParam } } })).data ?? {
        items: [],
        total: 0,
      },
    getNextPageParam: (last, pages) => {
      const loaded = pages.reduce((sum, page) => sum + page.items.length, 0)
      return loaded < last.total && last.items.length ? loaded : undefined
    },
  })

// The last 50 messages with one user, the newest first.
export const messagesQuery = (userId: string) =>
  queryOptions({
    queryKey: ['conversations', userId, 'messages'],
    queryFn: async () =>
      (await api.GET('/v1/conversations/{userId}/messages', { params: { path: { userId } } })).data ?? [],
  })

// My conversations, the newest message first.
export const conversationsQuery = queryOptions({
  queryKey: ['conversations'],
  queryFn: async () => (await api.GET('/v1/conversations')).data ?? [],
})

// Listings with reports, the newest report first. Only for the moderator.
export const reportedListingsQuery = queryOptions({
  queryKey: ['reports'],
  queryFn: async () => (await api.GET('/v1/reports')).data ?? [],
})

// All reports on a listing, the oldest first. Only for the moderator.
export const reportsQuery = (listingId: string) =>
  queryOptions({
    queryKey: ['reports', listingId],
    queryFn: async () =>
      (await api.GET('/v1/listings/{listingId}/reports', { params: { path: { listingId } } })).data ?? [],
  })
