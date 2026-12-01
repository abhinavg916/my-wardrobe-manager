import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query'
import type { QueryKey } from '@tanstack/react-query'
import type {
  Brand,
  BrandInput,
  Category,
  CategoryInput,
  Feedback,
  FeedbackInput,
  Item,
  ItemInput,
  Occasion,
  OccasionInput,
  Outfit,
  OutfitInput,
  Trip,
  TripInput,
  WearLog,
  WearLogInput,
} from '#shared/model/schema.ts'
import { api } from './client'

export const queryKeys = {
  items: ['items'] as const,
  categories: ['categories'] as const,
  occasions: ['occasions'] as const,
  brands: ['brands'] as const,
  outfits: ['outfits'] as const,
  wearLogs: ['wear-logs'] as const,
  trips: ['trips'] as const,
  feedback: ['feedback'] as const,
}

export const itemsQuery = queryOptions({
  queryKey: queryKeys.items,
  queryFn: () => api.get<Item[]>('/items'),
})

export const categoriesQuery = queryOptions({
  queryKey: queryKeys.categories,
  queryFn: () => api.get<Category[]>('/categories'),
})

export const occasionsQuery = queryOptions({
  queryKey: queryKeys.occasions,
  queryFn: () => api.get<Occasion[]>('/occasions'),
})

export const brandsQuery = queryOptions({
  queryKey: queryKeys.brands,
  queryFn: () => api.get<Brand[]>('/brands'),
})

export const outfitsQuery = queryOptions({
  queryKey: queryKeys.outfits,
  queryFn: () => api.get<Outfit[]>('/outfits'),
})

export const wearLogsQuery = queryOptions({
  queryKey: queryKeys.wearLogs,
  queryFn: () => api.get<WearLog[]>('/wear-logs'),
})

export const tripsQuery = queryOptions({
  queryKey: queryKeys.trips,
  queryFn: () => api.get<Trip[]>('/trips'),
})

export const feedbackQuery = queryOptions({
  queryKey: queryKeys.feedback,
  queryFn: () => api.get<Feedback[]>('/feedback'),
})

export const closetQueries = [
  itemsQuery,
  categoriesQuery,
  occasionsQuery,
  brandsQuery,
  outfitsQuery,
  wearLogsQuery,
] as const

function upsert<T extends { id: string }>(list: T[] | undefined, entity: T): T[] | undefined {
  if (!list) return list
  const index = list.findIndex((existing) => existing.id === entity.id)
  if (index === -1) return [...list, entity]
  return list.map((existing) => (existing.id === entity.id ? entity : existing))
}

export function useSaveItem() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input }: { id?: string; input: ItemInput }) =>
      id ? api.put<Item>(`/items/${id}`, input) : api.post<Item>('/items', input),
    onSuccess: (item) => {
      queryClient.setQueryData<Item[]>(queryKeys.items, (items) => upsert(items, item))
    },
  })
}

export function usePatchItem() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<ItemInput> }) =>
      api.patch<Item>(`/items/${id}`, patch),
    onSuccess: (item) => {
      queryClient.setQueryData<Item[]>(queryKeys.items, (items) => upsert(items, item))
    },
  })
}

export function useCreateBrand() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: BrandInput) => api.post<Brand>('/brands', input),
    onSuccess: (brand) => {
      queryClient.setQueryData<Brand[]>(queryKeys.brands, (brands) => upsert(brands, brand))
    },
  })
}

function useSaveEntity<Input, Entity extends { id: string }>(path: string, key: QueryKey) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input }: { id?: string; input: Input }) =>
      id ? api.put<Entity>(`${path}/${id}`, input) : api.post<Entity>(path, input),
    onSuccess: (entity) => {
      queryClient.setQueryData<Entity[]>(key, (list) => upsert(list, entity))
    },
  })
}

export const useSaveOutfit = () => useSaveEntity<OutfitInput, Outfit>('/outfits', queryKeys.outfits)
export const useSaveWearLog = () =>
  useSaveEntity<WearLogInput, WearLog>('/wear-logs', queryKeys.wearLogs)
export const useSaveCategory = () =>
  useSaveEntity<CategoryInput, Category>('/categories', queryKeys.categories)
export const useSaveOccasion = () =>
  useSaveEntity<OccasionInput, Occasion>('/occasions', queryKeys.occasions)
export const useSaveBrand = () => useSaveEntity<BrandInput, Brand>('/brands', queryKeys.brands)
export const useSaveTrip = () => useSaveEntity<TripInput, Trip>('/trips', queryKeys.trips)
export const useSaveFeedback = () =>
  useSaveEntity<FeedbackInput, Feedback>('/feedback', queryKeys.feedback)

export function useDeleteFeedback() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.delete(`/feedback/${id}`),
    onSuccess: (_, id) => {
      queryClient.setQueryData<Feedback[]>(queryKeys.feedback, (list) =>
        list?.filter((entry) => entry.id !== id),
      )
    },
  })
}
