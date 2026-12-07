import type { OutfitIdea } from '#shared/outfit-ideas/explore.ts'
import type { Feedback, FeedbackVerdict } from '#shared/model/schema.ts'
import { useDeleteFeedback, useSaveFeedback } from '@/lib/api/queries'

export function useLookFeedback(tags: readonly string[]) {
  const saveFeedback = useSaveFeedback()
  const deleteFeedback = useDeleteFeedback()

  const record = (verdict: FeedbackVerdict, idea: OutfitIdea, outfitId?: string) =>
    saveFeedback.mutateAsync({
      input: { verdict, itemIds: idea.itemIds, tags: [...tags], scores: idea.scores, outfitId },
    })

  const remove = (pending: Promise<Feedback>) => {
    pending.then((entry) => deleteFeedback.mutate(entry.id)).catch(() => undefined)
  }

  return { record, remove }
}
