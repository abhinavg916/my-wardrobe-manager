import { useSuspenseQuery } from '@tanstack/react-query'
import { Link, useNavigate, useSearch } from '@tanstack/react-router'
import { Layers, SearchX, Shuffle, Sparkles, WandSparkles } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { IdeaExploration, OutfitIdea } from '#shared/outfit-ideas/explore.ts'
import { exploreIdeas } from '#shared/outfit-ideas/explore.ts'
import { addIdeaTag, ideaTags } from '#shared/outfit-ideas/tags.ts'
import { listNouns } from '#shared/stylist/gaps.ts'
import { wardrobeGaps } from '#shared/wardrobe/gaps.ts'
import { EmptyState, Page } from '@/components/layout/page'
import { Button, buttonClasses } from '@/components/ui/button'
import { SegmentedControl, Switch } from '@/components/ui/choice'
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
import type { OutfitIdeasSearch, StylistView } from './generator/search'
import { TagPicker } from './generator/tag-picker'
import { useLookFeedback } from './generator/use-look-feedback'
import { GapsList } from './gaps-list'
import { SavedOutfitCard } from './saved-outfit-card'
import { ColourPalettes, PaletteFilters, usePaletteFilters } from './colour-palettes'
import type { RequestValues } from '@/common/request-item-dialog'
import { RequestItemDialog } from '@/common/request-item-dialog'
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
    view: search.view === 'looks' ? undefined : search.view,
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
  const [request, setRequest] = useState<RequestValues>()
  const paletteFilters = usePaletteFilters()
  const view: StylistView = search.view ?? 'looks'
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
  const current = (found: IdeaRun | undefined) =>
    found?.key === runKey(selected, includeWishlist, seed) && found.catalogue === catalogue
  if (search.go && !current(run)) setRun(snapshot(exploration, seed))
  const shown = search.go ? (run && current(run) ? run : snapshot(exploration, seed)) : undefined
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

  const viewOptions: { value: StylistView; label: string; count?: number }[] = [
    { value: 'looks', label: 'Looks' },
    { value: 'saved', label: 'Saved', count: saved.length || undefined },
    { value: 'colours', label: 'Colours' },
    { value: 'gaps', label: 'Gaps', count: gaps.length || undefined },
    { value: 'build', label: 'Your build' },
  ]

  return (
    <Page
      bare
      width="full"
      toolbar={
        <div className="flex max-h-[45dvh] flex-col gap-5 overflow-y-auto">
          <div className="flex items-center justify-between gap-6">
            <SegmentedControl
              aria-label="View"
              options={viewOptions}
              value={view}
              onValueChange={(next) => update({ view: next })}
            />
            {view === 'looks' && (
              <div className="flex items-center gap-6">
                <Switch
                  label="Include wishlist"
                  checked={includeWishlist}
                  onCheckedChange={(wishlist) => update({ wishlist, go: undefined })}
                />
                <Button variant="primary" icon={Sparkles} onClick={generate}>
                  Generate outfits
                </Button>
              </div>
            )}
            {view === 'colours' && <PaletteFilters filters={paletteFilters} />}
          </div>
          {view === 'looks' && (
            <TagPicker
              tags={allTags}
              selected={selectedTags}
              next={exploration.next}
              onAdd={(id) => changeTags(addIdeaTag(selected, id))}
              onRemove={(id) => changeTags(selected.filter((other) => other !== id))}
              onClear={() => changeTags([])}
            />
          )}
        </div>
      }
      actions={
        !readOnly && (
          <Link to="/outfits/new" className={buttonClasses('secondary', 'sm')}>
            Build your own
          </Link>
        )
      }
    >
      {view === 'looks' && !shown && (
        <EmptyState
          icon={Sparkles}
          title="Pick tags, then generate outfits"
          description="Six looks from your closet, scored for your build. Generate now for looks without picks."
        />
      )}

      {view === 'looks' && shown && (
        <section className="flex flex-col gap-6">
          <header className="flex items-center justify-between gap-6">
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
            <div className="grid grid-cols-3 gap-6">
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

      {view === 'saved' &&
        (saved.length > 0 ? (
          <div className={`grid ${densityGrids.default}`}>
            {saved.map((outfit) => (
              <SavedOutfitCard key={outfit.id} outfit={outfit} data={data} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={Layers}
            title="No saved outfits yet"
            description="Save a look above, or build your own."
          />
        ))}

      {view === 'colours' && <ColourPalettes filters={paletteFilters} onRequest={setRequest} />}

      {view === 'gaps' && <GapsList gaps={gaps} data={data} onRequest={setRequest} />}

      {view === 'build' && <StyleBrief />}

      {!readOnly && (
        <RequestItemDialog
          open={request !== undefined}
          onOpenChange={(open) => {
            if (!open) setRequest(undefined)
          }}
          data={data}
          initial={request}
        />
      )}
    </Page>
  )
}
