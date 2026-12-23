import type { OutfitIdea } from '#shared/outfit-ideas/explore.ts'
import type { IdeaRequest, IdeaTag } from '#shared/outfit-ideas/tags.ts'
import { IDEA_MOODS } from '#shared/outfit-ideas/tags.ts'
import type { Season } from '#shared/model/schema.ts'
import type { ClosetData } from '@/common/closet-data'
import { collagePrompt, photoPrompt } from '@/common/image-prompt'
import { outfitItems } from '@/common/outfit-items'

export type IdeaContext = { request: IdeaRequest; season: Season; title: string }

const seasonLight: Record<Season, string> = {
  spring: 'soft spring daylight',
  summer: 'bright summer sun',
  monsoon: 'soft overcast monsoon light on wet pavement',
  autumn: 'warm autumn light',
  winter: 'crisp, cool winter light',
}

const stylingParameters = new Set(['silhouette', 'proportion', 'fit', 'fabric', 'neckline'])

export function ideaTitle(tags: readonly IdeaTag[], request: IdeaRequest) {
  const extras = tags
    .filter(
      (tag) =>
        tag.kind !== 'occasion' &&
        tag.kind !== 'festival' &&
        tag.kind !== 'season' &&
        tag.kind !== 'weather',
    )
    .map((tag) => tag.label)
  return [request.occasion.label, ...extras].slice(0, 4).join(' · ')
}

export function ideaPrompt(idea: OutfitIdea, context: IdeaContext, data: ClosetData) {
  const { request, season } = context
  const styling = idea.reasons
    .filter((reason) => stylingParameters.has(reason.parameter) && reason.score > 0.05)
    .sort((a, b) => b.score - a.score)
    .slice(0, 2)
    .map((reason) => reason.text)
  const moods = request.moods.flatMap((key) => IDEA_MOODS[key]?.label ?? [])
  return photoPrompt({
    occasion: `${context.title} (${season})`,
    items: outfitItems({ itemIds: idea.itemIds }, data),
    data,
    setting: `${request.occasion.setting}, ${seasonLight[season]}`,
    mood: moods.length > 0 ? moods.join(', ') : undefined,
    styling: styling.length > 0 ? `${styling.join('. ')}.` : undefined,
  })
}

export function ideasCollagePrompt(
  looks: readonly OutfitIdea[],
  context: IdeaContext,
  data: ClosetData,
) {
  return collagePrompt(
    `${context.request.occasion.phrase} in ${context.season}`,
    looks.map((idea, index) => ({
      heading: `Look ${index + 1} · ${context.title}`,
      items: outfitItems({ itemIds: idea.itemIds }, data),
    })),
    data,
    'the look number and occasion',
  )
}
