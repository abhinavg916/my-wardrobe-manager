import { useSuspenseQuery } from '@tanstack/react-query'
import { Link, useNavigate, useSearch } from '@tanstack/react-router'
import { SearchX, Shuffle, Sparkles, WandSparkles } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { IdeaExploration, OutfitIdea } from '#shared/outfit-ideas/explore.ts'
import { exploreIdeas } from '#shared/outfit-ideas/explore.ts'
import { addIdeaTag, ideaTags } from '#shared/outfit-ideas/tags.ts'
import { listNouns } from '#shared/stylist/gaps.ts'
import { wardrobeGaps } from '#shared/wardrobe/gaps.ts'
import { EmptyState, Page } from '@/components/layout/page'
import { Button, buttonClasses } from '@/components/ui/button'
import { Switch } from '@/components/ui/choice'
import { toast } from '@/components/ui/toast'
import { feedbackQuery, tripsQuery } from '@/lib/api/queries'
import { plural } from '@/lib/format'
import { readOnly } from '@/lib/read-only'
import { densityGrids } from '@/common/density'
import { useClosetData } from '@/common/closet-data'
import { useStylistContext } from '@/common/stylist-context'
import { IdeaCard } from './generator/idea-card'
import type { IdeaContext } from './generator/idea-prompt'
import { ideaTitle, ideasCollagePrompt } from './generator/idea-prompt'
import { copyPrompt } from '@/common/image-prompt'
import type { OutfitIdeasSearch } from './generator/search'
import { TagPicker } from './generator/tag-picker'
import { useLookFeedback } from './generator/use-look-feedback'
import { GapsList } from './gaps-list'
import { SavedOutfitCard } from './saved-outfit-card'
import { ColourPalettes } from './colour-palettes'
import { StyleBrief } from './style-brief'

type IdeaRun = {
  key: string
  catalogue: string
  looks: OutfitIdea[]
  context: IdeaContext
  tags: string[]
  hidden: string[]
}

const VISIBLE = 6

const runKey = (tags: readonly string[], wishlist: boolean, seed: number) =>
  JSON.stringify([tags, wishlist, seed])

function clean(search: OutfitIdeasSearch): OutfitIdeasSearch {
  return {
    tags: search.tags?.length ? search.tags : undefined,
    go: search.go || undefined,
    seed: search.seed,
    wishlist: search.wishlist || undefined,
  }
}

export function StylistPage() {
  const data = useClosetData()
  const ctx = useStylistContext(data)
  const { data: feedback } = useSuspenseQuery(feedbackQuery)
  const { data: trips } = useSuspenseQuery(tripsQuery)
  const search = useSearch({ from: '/stylist' })
  const navigate = useNavigate({ from: '/stylist' })
  const [run, setRun] = useState<IdeaRun>()
  const selected = useMemo(() => search.tags ?? [], [search.tags])
  const includeWishlist = search.wishlist ?? false
  const seed = search.seed ?? 1
  const { record, remove } = useLookFeedback(selected)

  const update = (patch: Partial<OutfitIdeasSearch>) =>
    void navigate({ search: (previous) => clean({ ...previous, ...patch }), replace: true })

  const allTags = useMemo(() => ideaTags(ctx, includeWishlist), [ctx, includeWishlist])
  const selectedTags = useMemo(() => {
    const byId = new Map(allTags.map((tag) => [tag.id, tag]))
    return selected.flatMap((id) => byId.get(id) ?? [])
  }, [allTags, selected])
  const exploration = useMemo(
    () => exploreIdeas(ctx, { tags: selected, today: ctx.today, includeWishlist, feedback, seed }),
    [ctx, selected, includeWishlist, feedback, seed],
  )

  const catalogue = useMemo(
    () =>
      [
        ...data.items.map((item) => `${item.id}@${item.updatedAt}`),
        ...data.categories.map((category) => `${category.id}:${category.name}:${category.group}`),
      ].join('|'),
    [data.items, data.categories],
  )
  const snapshot = (found: IdeaExploration, runSeed: number): IdeaRun => ({
    key: runKey(selected, includeWishlist, runSeed),
    catalogue,
    looks: found.looks,
    context: {
      request: found.request,
      season: found.season,
      title: ideaTitle(selectedTags, found.request),
    },
    tags: selected,
    hidden: [],
  })
  if (search.go && run !== undefined && run.catalogue !== catalogue) {
    setRun(snapshot(exploration, seed))
  }
  const shown = search.go
    ? run?.key === runKey(selected, includeWishlist, seed) && run.catalogue === catalogue
      ? run
      : snapshot(exploration, seed)
    : undefined
  const visible = shown
    ? shown.looks.filter((look) => !shown.hidden.includes(look.key)).slice(0, VISIBLE)
    : []
  const sharedReasons = new Set(
    visible.length > 1
      ? (visible[0]?.reasons ?? [])
          .map((reason) => reason.text)
          .filter((text) =>
            visible.every((look) => look.reasons.some((reason) => reason.text === text)),
          )
      : [],
  )

  const changeTags = (tags: string[]) => update({ tags, go: undefined, seed: undefined })
  const generate = () => {
    setRun(snapshot(exploration, seed))
    update({ go: true })
  }
  const moreIdeas = () => {
    const nextSeed = Math.floor(Math.random() * 2 ** 31) + 1
    const fresh = exploreIdeas(ctx, {
      tags: selected,
      today: ctx.today,
      includeWishlist,
      feedback,
      seed: nextSeed,
    })
    setRun(snapshot(fresh, nextSeed))
    update({ seed: nextSeed, go: true })
  }
  const skip = (idea: OutfitIdea) => {
    if (!shown) return
    setRun({ ...shown, hidden: [...shown.hidden, idea.key] })
    const pending = record('skipped', idea)
    pending.catch(() => undefined)
    toast.undoable({
      tone: 'success',
      title: 'Skipped',
      description: 'This look won’t be suggested again.',
      onUndo: () => {
        setRun(
          (current) =>
            current && { ...current, hidden: current.hidden.filter((key) => key !== idea.key) },
        )
        remove(pending)
      },
    })
  }

  const counts = { saved: 0, skipped: 0, worn: 0 }
  for (const entry of feedback) counts[entry.verdict]++
  const summary = [
    plural(exploration.available, 'piece'),
    feedback.length > 0 &&
      `${counts.saved} saved · ${counts.worn} worn · ${counts.skipped} skipped`,
  ]
    .filter(Boolean)
    .join(' · ')
  const saved = useMemo(() => {
    const onTrips = new Set(
      trips.flatMap((trip) =>
        trip.days.flatMap((day) => day.looks.flatMap((look) => look.outfitId ?? [])),
      ),
    )
    return data.outfits
      .filter((outfit) => !onTrips.has(outfit.id))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  }, [data.outfits, trips])
  const gaps = useMemo(
    () => wardrobeGaps(data.items, data.categories),
    [data.items, data.categories],
  )

  return (
    <Page
      bare
      width="full"
      toolbar={
        <section className="grid max-h-[45dvh] grid-cols-[minmax(0,1fr)_auto] items-start gap-10 overflow-y-auto">
          <TagPicker
            tags={allTags}
            selected={selectedTags}
            next={exploration.next}
            onAdd={(id) => changeTags(addIdeaTag(selected, id))}
            onRemove={(id) => changeTags(selected.filter((other) => other !== id))}
            onClear={() => changeTags([])}
          />
          <div className="flex flex-col items-end gap-3">
            <Button variant="primary" size="lg" icon={Sparkles} onClick={generate}>
              Generate outfits
            </Button>
            <Switch
              label="Include wishlist"
              checked={includeWishlist}
              onCheckedChange={(wishlist) => update({ wishlist, go: undefined })}
            />
            <p className="text-xs text-muted-foreground">{summary}</p>
          </div>
        </section>
      }
      actions={
        !readOnly && (
          <Link to="/outfits/new" className={buttonClasses('secondary', 'sm')}>
            Build your own
          </Link>
        )
      }
    >
      <div className="flex flex-col gap-14">
        {shown && (
          <section className="flex flex-col gap-8">
            <header className="flex items-center justify-between gap-6 border-b border-foreground pb-2">
              <h2 className="font-heading text-base font-medium">
                {visible.length > 0
                  ? `${plural(visible.length, 'look')} for ${shown.context.title} · ${shown.context.season}`
                  : shown.context.title}
              </h2>
              {visible.length > 0 && (
                <div className="flex items-center gap-2">
                  <Button size="sm" icon={Shuffle} onClick={moreIdeas}>
                    More ideas
                  </Button>
                  <Button
                    size="sm"
                    icon={WandSparkles}
                    onClick={() =>
                      void copyPrompt(
                        ideasCollagePrompt(visible, shown.context, data),
                        'Collage prompt copied',
                        'Paste it into ChatGPT to picture these looks in one image.',
                      )
                    }
                  >
                    Copy collage prompt
                  </Button>
                </div>
              )}
            </header>
            {visible.length === 0 ? (
              <EmptyState
                icon={SearchX}
                title="Nothing in your closet fits all of these"
                description={
                  exploration.missing.length > 0
                    ? `No ${listNouns(exploration.missing)} for ${exploration.season}. Include the wishlist or pick another season.`
                    : 'Remove a pick, or include the wishlist.'
                }
              />
            ) : (
              <div className="grid grid-cols-3 gap-x-10 gap-y-16">
                {visible.map((idea, index) => (
                  <IdeaCard
                    key={idea.key}
                    idea={idea}
                    index={index}
                    data={data}
                    context={shown.context}
                    tags={shown.tags}
                    sharedReasons={sharedReasons}
                    onSkip={() => skip(idea)}
                  />
                ))}
              </div>
            )}
          </section>
        )}

        {saved.length > 0 && (
          <section className="flex flex-col gap-6">
            <header className="flex items-baseline justify-between border-b border-foreground pb-2">
              <h2 className="font-heading text-base font-medium">Saved outfits</h2>
              <span className="text-xs text-muted-foreground">
                {plural(saved.length, 'outfit')}
              </span>
            </header>
            <div className={`grid ${densityGrids.default}`}>
              {saved.map((outfit) => (
                <SavedOutfitCard key={outfit.id} outfit={outfit} data={data} />
              ))}
            </div>
          </section>
        )}

        <section className="flex flex-col gap-6">
          <header className="flex items-baseline justify-between border-b border-foreground pb-2">
            <h2 className="font-heading text-base font-medium">Dressing your build</h2>
            <span className="text-xs text-muted-foreground">What every look is scored on</span>
          </header>
          <StyleBrief />
        </section>

        <section className="flex flex-col gap-6">
          <header className="flex items-baseline justify-between border-b border-foreground pb-2">
            <h2 className="font-heading text-base font-medium">Colour combinations</h2>
            <span className="text-xs text-muted-foreground">
              Best first, scored for your build and closet
            </span>
          </header>
          <ColourPalettes />
        </section>

        <section className="flex flex-col gap-6">
          <header className="flex items-baseline justify-between border-b border-foreground pb-2">
            <h2 className="font-heading text-base font-medium">Wardrobe gaps</h2>
            <span className="text-xs text-muted-foreground">
              Essentials missing from your closet and wishlist
            </span>
          </header>
          <GapsList gaps={gaps} data={data} />
        </section>
      </div>
    </Page>
  )
}
