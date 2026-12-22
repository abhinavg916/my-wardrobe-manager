import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query'
import type { QueryKey } from '@tanstack/react-query'
import type {
  Bill,
  Brand,
  BrandInput,
  Category,
  CategoryInput,
  Feedback,
  FeedbackInput,
  Item,
  ItemInput,
  ItemRequest,
  ItemRequestInput,
  Occasion,
  OccasionInput,
  Outfit,
  OutfitInput,
  Profile,
  ProfileInput,
  Trip,
  TripInput,
  WearLog,
  WearLogInput,
} from '#shared/model/schema.ts'
import { api, uploadBill } from './client'

export const queryKeys = {
  items: ['items'] as const,
  categories: ['categories'] as const,
  occasions: ['occasions'] as const,
  brands: ['brands'] as const,
  outfits: ['outfits'] as const,
  wearLogs: ['wear-logs'] as const,
  trips: ['trips'] as const,
  feedback: ['feedback'] as const,
  requests: ['requests'] as const,
  bills: ['bills'] as const,
  profile: ['profile'] as const,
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

export type ItemChange = { id: string; patch: Partial<ItemInput> }

export function usePatchItems() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (changes: ItemChange[]) => api.patch<Item[]>('/items', { changes }),
    onSuccess: (updated) => {
      queryClient.setQueryData<Item[]>(queryKeys.items, (items) =>
        updated.reduce((list, item) => upsert(list, item), items),
      )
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

const researching = (requests: readonly ItemRequest[] | undefined) =>
  requests?.some((request) => request.status === 'queued' || request.status === 'researching')

export const requestsQuery = queryOptions({
  queryKey: queryKeys.requests,
  queryFn: () => api.get<ItemRequest[]>('/requests'),
  refetchInterval: (query) => (researching(query.state.data) ? 5000 : false),
})

export const profileQuery = queryOptions({
  queryKey: queryKeys.profile,
  queryFn: () => api.get<Profile>('/profile'),
})

function useRequestMutation<Variables>(call: (variables: Variables) => Promise<ItemRequest>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: call,
    onSuccess: (request) => {
      queryClient.setQueryData<ItemRequest[]>(queryKeys.requests, (list) =>
        list ? (upsert(list, request) ?? list) : [request],
      )
    },
  })
}

export const useCreateRequest = () =>
  useRequestMutation((input: ItemRequestInput) => api.post<ItemRequest>('/requests', input))

export const useRetryRequest = () =>
  useRequestMutation((id: string) => api.post<ItemRequest>(`/requests/${id}/retry`, {}))

export const useSkipSuggestion = () =>
  useRequestMutation(
    ({
      requestId,
      suggestionId,
      skip,
    }: {
      requestId: string
      suggestionId: string
      skip: boolean
    }) =>
      api.patch<ItemRequest>(`/requests/${requestId}/suggestions/${suggestionId}`, {
        verdict: skip ? 'skipped' : null,
      }),
  )

export function useAddSuggestion() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ requestId, suggestionId }: { requestId: string; suggestionId: string }) =>
      api.post<{ request: ItemRequest; item: Item; brand?: Brand }>(
        `/requests/${requestId}/suggestions/${suggestionId}/add`,
        {},
      ),
    onSuccess: ({ request, item, brand }) => {
      queryClient.setQueryData<ItemRequest[]>(queryKeys.requests, (list) => upsert(list, request))
      queryClient.setQueryData<Item[]>(queryKeys.items, (items) => upsert(items, item))
      if (brand)
        queryClient.setQueryData<Brand[]>(queryKeys.brands, (brands) => upsert(brands, brand))
    },
  })
}

const reading = (bills: readonly Bill[] | undefined) =>
  bills?.some((bill) => bill.status === 'queued' || bill.status === 'researching')

export const billsQuery = queryOptions({
  queryKey: queryKeys.bills,
  queryFn: () => api.get<Bill[]>('/bills'),
  refetchInterval: (query) => (reading(query.state.data) ? 5000 : false),
})

function useBillMutation<Variables>(call: (variables: Variables) => Promise<Bill>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: call,
    onSuccess: (bill) => {
      queryClient.setQueryData<Bill[]>(queryKeys.bills, (list) =>
        list ? (upsert(list, bill) ?? list) : [bill],
      )
    },
  })
}

export const useUploadBill = () => useBillMutation((files: readonly File[]) => uploadBill(files))

export const useRetryBill = () =>
  useBillMutation((id: string) => api.post<Bill>(`/bills/${id}/retry`, {}))

export const useSkipBillLine = () =>
  useBillMutation(({ billId, lineId, skip }: { billId: string; lineId: string; skip: boolean }) =>
    api.patch<Bill>(`/bills/${billId}/lines/${lineId}`, { verdict: skip ? 'skipped' : null }),
  )

export type AddBillLine = {
  billId: string
  lineId: string
  categoryId?: string
  wishlistItemId?: string
}

export function useAddBillLine() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ billId, lineId, ...body }: AddBillLine) =>
      api.post<{ bill: Bill; item: Item; brand?: Brand }>(
        `/bills/${billId}/lines/${lineId}/add`,
        body,
      ),
    onSuccess: ({ bill, item, brand }) => {
      queryClient.setQueryData<Bill[]>(queryKeys.bills, (list) => upsert(list, bill))
      queryClient.setQueryData<Item[]>(queryKeys.items, (items) => upsert(items, item))
      if (brand)
        queryClient.setQueryData<Brand[]>(queryKeys.brands, (brands) => upsert(brands, brand))
    },
  })
}

export function useSaveProfile() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: ProfileInput) => api.put<Profile>('/profile', input),
    onSuccess: (profile) => queryClient.setQueryData(queryKeys.profile, profile),
  })
}
