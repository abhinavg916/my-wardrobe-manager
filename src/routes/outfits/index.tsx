import { createFileRoute, redirect } from '@tanstack/react-router'
import { outfitIdeasSearchSchema } from '@/features/stylist/generator/search'

export const Route = createFileRoute('/outfits/')({
  validateSearch: outfitIdeasSearchSchema,
  beforeLoad: ({ search }) => {
    throw redirect({ to: '/stylist', search, replace: true })
  },
})
