import { zodResolver } from '@hookform/resolvers/zod'
import { useSuspenseQuery } from '@tanstack/react-query'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { Lock, LockOpen, Save } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { Control, UseFormSetValue } from 'react-hook-form'
import { useForm, useWatch } from 'react-hook-form'
import type { Profile } from '#shared/model/schema.ts'
import { ProfileSchema } from '#shared/model/schema.ts'
import { garmentFitForBody, sizesForBody } from '#shared/profile/sizes.ts'
import { Page } from '@/components/layout/page'
import { Button } from '@/components/ui/button'
import { SegmentedControl } from '@/components/ui/choice'
import { Badge } from '@/components/ui/display'
import { toast } from '@/components/ui/toast'
import { profileQuery, useSaveProfile } from '@/lib/api/queries'
import { readOnly } from '@/lib/read-only'
import { useShortcut } from '@/lib/shortcuts'
import { cn } from '@/lib/utils'
import { useClosetData } from '@/common/closet-data'
import { BodyCard, CompositionCard } from './body-cards'
import { ClothesCards } from './clothes-cards'
import type { ProfileOutput, ProfileValues } from './form-values'
import { filled } from './form-values'
import { GoalSection } from './goal-section'
import { GoalVisualizer } from './goal-visualizer'
import type { ProfileView } from './search'

function prefilled(profile: Profile): ProfileValues {
  const now = profile.body
  const target = filled(profile.goalBody, now)
  const sizes = filled(profile.sizes, sizesForBody(now, profile.sizes, now, profile.garmentFit))
  return {
    ...profile,
    sizes,
    targetGarmentFit: filled(
      profile.targetGarmentFit,
      garmentFitForBody(target, now, profile.garmentFit),
    ),
    targetSizes: filled(profile.targetSizes, sizesForBody(target, sizes, now, profile.garmentFit)),
  }
}

function useTargetClothes(
  control: Control<ProfileValues>,
  setValue: UseFormSetValue<ProfileValues>,
  locked: boolean,
) {
  const body = useWatch({ control, name: 'body' })
  const goal = useWatch({ control, name: 'goalBody' })
  const fit = useWatch({ control, name: 'garmentFit' })
  const sizes = useWatch({ control, name: 'sizes' })
  const inputs = JSON.stringify([body, goal, fit, sizes])
  const seen = useRef(inputs)
  useEffect(() => {
    if (seen.current === inputs) return
    seen.current = inputs
    if (locked) return
    const now = body ?? {}
    const target = filled(goal ?? {}, now)
    setValue('targetGarmentFit', garmentFitForBody(target, now, fit ?? {}), { shouldDirty: true })
    setValue('targetSizes', sizesForBody(target, sizes ?? {}, now, fit ?? {}), {
      shouldDirty: true,
    })
  }, [inputs, locked, body, goal, fit, sizes, setValue])
}

const viewOptions: { value: ProfileView; label: string }[] = [
  { value: 'body', label: 'Goals and body' },
  { value: 'clothes', label: 'Clothes that fit' },
  { value: 'physique', label: 'Goal physique' },
]

export function ProfilePage() {
  const data = useClosetData()
  const search = useSearch({ from: '/profile' })
  const navigate = useNavigate({ from: '/profile' })
  const view: ProfileView = search.view ?? 'body'
  const { data: profile } = useSuspenseQuery(profileQuery)
  const saveProfile = useSaveProfile()
  const [targetsUnlocked, setTargetsUnlocked] = useState(false)
  const locked = readOnly || !targetsUnlocked
  const { control, handleSubmit, setValue, reset, formState } = useForm<
    ProfileValues,
    unknown,
    ProfileOutput
  >({
    resolver: zodResolver(ProfileSchema),
    defaultValues: prefilled(profile),
  })
  useTargetClothes(control, setValue, locked)

  const submit = handleSubmit(async (input) => {
    const saved = await saveProfile.mutateAsync(input)
    reset(prefilled(saved))
    setTargetsUnlocked(false)
    toast.success('Profile saved')
  })
  const dirty = Object.keys(formState.dirtyFields).length > 0

  const savedAt = profile.updatedAt
  const seenSave = useRef(savedAt)
  useEffect(() => {
    if (seenSave.current === savedAt) return
    seenSave.current = savedAt
    if (!dirty) reset(prefilled(profile))
  }, [savedAt, dirty, profile, reset])

  useShortcut(
    ['meta+s', 'ctrl+s'],
    () => {
      if (dirty) void submit()
    },
    { enabled: !readOnly, preventDefault: true, inFields: true },
  )
  useEffect(() => {
    if (readOnly) return
    const onLeave = (event: BeforeUnloadEvent) => {
      if (dirty) event.preventDefault()
    }
    window.addEventListener('beforeunload', onLeave)
    return () => window.removeEventListener('beforeunload', onLeave)
  }, [dirty])

  return (
    <Page
      bare
      title="My profile"
      toolbar={
        <SegmentedControl
          aria-label="Section"
          options={viewOptions}
          value={view}
          onValueChange={(next) =>
            void navigate({ search: { view: next === 'body' ? undefined : next }, replace: true })
          }
        />
      }
      actions={
        !readOnly && (
          <>
            {dirty && <Badge tone="warning">Unsaved changes</Badge>}
            {view !== 'physique' && (
              <Button
                size="sm"
                icon={locked ? LockOpen : Lock}
                onClick={() => setTargetsUnlocked((unlocked) => !unlocked)}
              >
                {locked ? 'Unlock targets' : 'Lock targets'}
              </Button>
            )}
            <Button
              size="sm"
              variant="primary"
              icon={Save}
              type="submit"
              form="profile-form"
              title="Save (⌘S)"
              disabled={!dirty || saveProfile.isPending}
            >
              Save
            </Button>
          </>
        )
      }
    >
      <form
        id="profile-form"
        noValidate
        onSubmit={(event) => void submit(event)}
        className="flex flex-col gap-6"
      >
        <div className={cn('flex flex-col gap-6', view !== 'body' && 'hidden')}>
          <GoalSection control={control} />
          <div className="grid grid-cols-2 items-start gap-6">
            <BodyCard control={control} locked={locked} />
            <CompositionCard control={control} locked={locked} />
          </div>
        </div>

        <div className={cn(view !== 'clothes' && 'hidden')}>
          <ClothesCards control={control} locked={locked} />
        </div>

        <div className={cn(view !== 'physique' && 'hidden')}>
          <GoalVisualizer control={control} data={data} />
        </div>
      </form>
    </Page>
  )
}
