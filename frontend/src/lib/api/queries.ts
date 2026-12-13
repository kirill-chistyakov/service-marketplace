import { queryOptions } from '@tanstack/react-query'

import { api } from '@/lib/api/client'

export const categoriesQuery = queryOptions({
  queryKey: ['categories'],
  queryFn: async () => (await api.GET('/v1/categories')).data ?? [],
})
