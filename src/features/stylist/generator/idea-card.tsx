import { Link } from '@tanstack/react-router'
import { Bookmark, Check, Shirt, WandSparkles, X } from 'lucide-react'
import { useState } from 'react'
import type { OutfitIdea } from '#shared/outfit-ideas/explore.ts'
import type { Feedback, Item } from '#shared/model/schema.ts'
import { Button, IconButton, buttonClasses } from '@/components/ui/button'
import { toast } from '@/components/ui/toast'
import { useSaveOutfit } from '@/lib/api/queries'
import { cn } from '@/lib/utils'
import { readOnly } from '@/lib/read-only'
import type { ClosetData } from '@/common/closet-data'
import { useWearToday } from '@/common/use-wear-today'
import type { IdeaContext } from './idea-prompt'
import { ideaPrompt } from './idea-prompt'
import { copyPrompt } from '@/common/image-prompt'
import { OutfitCollage } from '@/common/outfit-collage'
import { outfitItems } from '@/common/outfit-items'
import {
  Card,
  CardAction,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/display'
import { useLookFeedback } from '@/common/use-look-feedback'

const highlightParameters = new Set([
  'silhouette',
  'proportion',
  'fit',
  'fabric',
  'colour',
  'neckline',
  'footwear',
  'aesthetic',
  'history',
])

type IdeaCardProps = {
  idea: OutfitIdea
  index: number
  data: ClosetData
  context: IdeaContext
  tags: readonly string[]
  sharedReasons: ReadonlySet<string>
  onSkip: () => void
}

export function IdeaCard({
  idea,
  index,
  data,
  context,
  tags,
  sharedReasons,
  onSkip,
}: IdeaCardProps) {
  const saveOutfit = useSaveOutfit()
  const wearToday = useWearToday()
  const { record, remove } = useLookFeedback(tags)
  const [savedId, setSavedId] = useState(idea.outfitId)
  const [worn, setWorn] = useState(false)
  const items = outfitItems({ itemIds: idea.itemIds }, data)
  const mixesWishlist =
    items.some((item) => item.status === 'wishlist') &&
    items.some((item) => item.status !== 'wishlist')
  const isAccessory = (item: Item) =>
    data.lookups.categories.get(item.categoryId)?.group === 'accessories'
  const strongest = idea.reasons
    .filter((reason) => reason.score > 0.05 && highlightParameters.has(reason.parameter))
    .sort((a, b) => b.score - a.score)
  const distinctive = strongest.filter((reason) => !sharedReasons.has(reason.text))
  const highlights = (distinctive.length > 0 ? distinctive : strongest).slice(0, 2)
  const name = context.title
  const occasion = data.occasions.find(
    (entry) => entry.name.toLowerCase() === context.request.occasion.saveAs,
  )

  const save = () =>
    saveOutfit.mutate(
      {
        input: {
          name,
          itemIds: idea.itemIds,
          occasionIds: occasion ? [occasion.id] : [],
          tags: ['generated'],
        },
      },
      {
        onSuccess: (outfit) => {
          setSavedId(outfit.id)
          record('saved', idea, outfit.id).catch(() => undefined)
          toast.success(`Saved “${name}” to your outfits`)
        },
      },
    )

  const wear = () => {
    let pending: Promise<Feedback> | undefined
    wearToday(name, idea.itemIds, savedId, {
      onLogged: () => {
        setWorn(true)
        pending = record('worn', idea, savedId)
      },
      onUndone: () => {
        setWorn(false)
        if (pending) remove(pending)
      },
    })
  }

  return (
    <Card size="sm" className="pt-0">
      <OutfitCollage
        items={items.filter((item) => !isAccessory(item))}
        className="aspect-square rounded-none"
      />
      <CardHeader>
        <CardTitle>Look {index + 1}</CardTitle>
        <CardAction>
          <IconButton
            icon={WandSparkles}
            size="sm"
            label={`Copy an image prompt for look ${index + 1}`}
            title="Copy an image prompt for ChatGPT"
            onClick={() =>
              void copyPrompt(
                ideaPrompt(idea, context, data),
                'Image prompt copied',
                'Paste it into ChatGPT to picture this look.',
              )
            }
          />
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-3">
        <ul className="flex flex-col">
          {items.map((item) => (
            <li key={item.id} className="min-w-0">
              <Link
                to="/items/$itemId"
                params={{ itemId: item.id }}
                className={cn(
                  'block truncate underline-offset-4 hover:underline',
                  mixesWishlist && item.status === 'wishlist'
                    ? 'text-muted-foreground'
                    : 'text-foreground',
                )}
              >
                {item.name}
              </Link>
            </li>
          ))}
        </ul>
        {highlights.length > 0 && (
          <ul className="flex flex-col gap-1 border-t pt-3">
            {highlights.map((reason) => (
              <li key={reason.parameter} className="text-muted-foreground">
                {reason.text}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
      {!readOnly && (
        <CardFooter className="gap-2">
          {savedId ? (
            <Link
              to="/outfits/$outfitId"
              params={{ outfitId: savedId }}
              className={buttonClasses('secondary', 'sm')}
            >
              <Check />
              Saved
            </Link>
          ) : (
            <Button size="sm" icon={Bookmark} disabled={saveOutfit.isPending} onClick={save}>
              Save
            </Button>
          )}
          <Button
            size="sm"
            icon={worn ? Check : Shirt}
            disabled={idea.onWishlist || worn}
            title={idea.onWishlist ? 'Some pieces are still on the wishlist' : undefined}
            onClick={wear}
          >
            {worn ? 'Worn today' : 'Wear today'}
          </Button>
          <Button size="sm" variant="ghost" icon={X} className="ml-auto" onClick={onSkip}>
            Skip
          </Button>
        </CardFooter>
      )}
    </Card>
  )
}
