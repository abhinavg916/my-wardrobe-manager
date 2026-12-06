import { zodResolver } from '@hookform/resolvers/zod'
import { useSuspenseQuery } from '@tanstack/react-query'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { Save } from 'lucide-react'
import type { ReactNode } from 'react'
import { Fragment, useEffect, useRef } from 'react'
import type { Control, UseFormSetValue } from 'react-hook-form'
import { Controller, useForm, useWatch } from 'react-hook-form'
import type * as z from 'zod'
import type {
  BodyShape,
  ClothingSizes,
  Composition,
  BodyStats,
  GarmentFit,
  Profile,
  TopSize,
} from '#shared/model/schema.ts'
import { ProfileSchema, TOP_SIZES } from '#shared/model/schema.ts'
import { bodyShape, shapeLabels } from '#shared/profile/shape.ts'
import {
  feetAndInches,
  garmentFitForBody,
  sizesForBody,
  waistLabel,
} from '#shared/profile/sizes.ts'
import { Page } from '@/components/layout/page'
import { Button } from '@/components/ui/button'
import { SegmentedControl } from '@/components/ui/choice'
import { Field, Textarea } from '@/components/ui/field'
import { NumberField } from '@/components/ui/number-field'
import { Select } from '@/components/ui/select'
import { toast } from '@/components/ui/toast'
import { profileQuery, useSaveProfile } from '@/lib/api/queries'
import { readOnly } from '@/lib/read-only'
import { cn } from '@/lib/utils'
import { useClosetData } from '@/common/closet-data'
import { purchaseMonthOptions } from '@/common/options'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/display'
import { GoalVisualizer } from './goal-visualizer'
import type { ProfileView } from './search'

type ProfileValues = z.input<typeof ProfileSchema>
type ProfileOutput = z.output<typeof ProfileSchema>

const BODY_ROWS: readonly {
  key: keyof BodyStats
  label: string
  unit: string
  step: number
  fixed?: boolean
}[] = [
  { key: 'heightCm', label: 'Height', unit: 'cm', step: 0.5, fixed: true },
  { key: 'weightKg', label: 'Weight', unit: 'kg', step: 0.5 },
  { key: 'bodyFatPct', label: 'Body fat', unit: '%', step: 0.5 },
  { key: 'shoulderIn', label: 'Shoulder width', unit: 'in', step: 0.25 },
  { key: 'shouldersAroundIn', label: 'Shoulders around', unit: 'in', step: 0.25 },
  { key: 'chestIn', label: 'Chest', unit: 'in', step: 0.25 },
  { key: 'waistIn', label: 'Waist, navel', unit: 'in', step: 0.25 },
  { key: 'lowWaistIn', label: 'Waist, pelvis', unit: 'in', step: 0.25 },
  { key: 'hipsIn', label: 'Hips', unit: 'in', step: 0.25 },
  { key: 'neckIn', label: 'Neck', unit: 'in', step: 0.25 },
  { key: 'armIn', label: 'Upper arm, flexed', unit: 'in', step: 0.25 },
  { key: 'armRelaxedIn', label: 'Upper arm, relaxed', unit: 'in', step: 0.25 },
  { key: 'forearmIn', label: 'Forearm, flexed', unit: 'in', step: 0.25 },
  { key: 'forearmRelaxedIn', label: 'Forearm, relaxed', unit: 'in', step: 0.25 },
  { key: 'thighIn', label: 'Thigh', unit: 'in', step: 0.25 },
  { key: 'calfIn', label: 'Calf', unit: 'in', step: 0.25 },
  { key: 'inseamIn', label: 'Inseam', unit: 'in', step: 0.25, fixed: true },
]

const COMPOSITION_FIELDS: readonly {
  key: keyof Composition
  label: string
  unit: string
  step: number
  fixed?: string
}[] = [
  { key: 'leanMassKg', label: 'Lean body mass', unit: 'kg', step: 0.1 },
  { key: 'muscleMassKg', label: 'Muscle mass', unit: 'kg', step: 0.1 },
  { key: 'muscleMassPct', label: 'Muscle mass', unit: '%', step: 0.1 },
  { key: 'skeletalMusclePct', label: 'Skeletal muscle', unit: '%', step: 0.1 },
  { key: 'subcutaneousFatPct', label: 'Subcutaneous fat', unit: '%', step: 0.1 },
  { key: 'visceralFat', label: 'Visceral fat', unit: 'rating', step: 0.5 },
  { key: 'proteinPct', label: 'Protein', unit: '%', step: 0.1 },
  { key: 'boneMassPct', label: 'Bone mass', unit: '%', step: 0.1 },
  { key: 'hydrationPct', label: 'Body hydration', unit: '%', step: 0.1 },
  { key: 'mineralKg', label: 'Mineral salt', unit: 'kg', step: 0.1 },
  { key: 'bmrKcal', label: 'BMR', unit: 'kcal/day', step: 1 },
  { key: 'ageYears', label: 'Age', unit: 'years', step: 1, fixed: 'Stays as is' },
  { key: 'metabolicAgeYears', label: 'Metabolic age', unit: 'years', step: 1 },
  {
    key: 'obesityDegreePct',
    label: 'Obesity degree',
    unit: '%',
    step: 0.1,
  },
  {
    key: 'standardWeightKg',
    label: 'Standard weight',
    unit: 'kg',
    step: 0.1,
  },
  {
    key: 'bestVisualWeightKg',
    label: 'Best visual weight',
    unit: 'kg',
    step: 0.1,
  },
  { key: 'weightControlKg', label: 'Weight control', unit: 'kg', step: 0.1 },
  { key: 'fatControlKg', label: 'Fat control', unit: 'kg', step: 0.1 },
  { key: 'muscleControlKg', label: 'Muscle control', unit: 'kg', step: 0.1 },
]

const CLOTHES_ROWS: readonly {
  label: string
  unit: string
  fit?: keyof GarmentFit
  size?: keyof ClothingSizes
}[] = [
  { label: 'Chest', unit: 'in', fit: 'chestIn', size: 'top' },
  { label: 'Shoulder', unit: 'in', fit: 'shoulderIn' },
  { label: 'Length', unit: 'in', fit: 'lengthIn' },
  { label: 'Sleeve', unit: 'in', fit: 'sleeveIn' },
  { label: 'Waist', unit: 'in', fit: 'waistIn', size: 'waistIn' },
  { label: 'Waist, up to', unit: 'in', fit: 'waistMaxIn' },
  { label: 'Hip', unit: 'in', fit: 'hipIn' },
  { label: 'Inseam', unit: 'in', size: 'inseamIn' },
  { label: 'Shoes', unit: 'UK', size: 'shoeUk' },
  { label: 'Foot length', unit: 'cm', size: 'footCm' },
]

function Section({
  title,
  aside,
  children,
}: {
  title?: string
  aside?: ReactNode
  children: ReactNode
}) {
  return (
    <Card>
      <CardHeader>
        {title && <CardTitle>{title}</CardTitle>}
        {aside && <CardDescription>{aside}</CardDescription>}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  )
}

function Measure({
  control,
  name,
  step,
  signed = false,
  wide = false,
  narrow = false,
}: {
  control: Control<ProfileValues>
  name:
    | `body.${keyof BodyStats}`
    | `goalBody.${keyof BodyStats}`
    | `garmentFit.${keyof GarmentFit}`
    | `targetGarmentFit.${keyof GarmentFit}`
    | `composition.${keyof Composition}`
    | `goalComposition.${keyof Composition}`
  step: number
  signed?: boolean
  wide?: boolean
  narrow?: boolean
}) {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field }) => (
        <NumberField
          value={field.value ?? null}
          onValueChange={(next) => field.onChange(next ?? undefined)}
          onBlur={field.onBlur}
          min={signed ? undefined : 0}
          step={step}
          disabled={readOnly}
          className={wide ? 'w-full' : narrow ? 'w-24' : 'w-32'}
        />
      )}
    />
  )
}

function distanceTone(now: number, target: number) {
  const share = Math.abs(target - now) / Math.max(Math.abs(target), 1)
  if (share <= 0.02) return 'success'
  if (share <= 0.1) return 'warning'
  return 'serious'
}

function Change({ now, target, unit }: { now?: number; target?: number; unit: string }) {
  if (now === undefined || target === undefined) return null
  if (now === target) return <Badge tone="success">On target</Badge>
  const difference = Math.round((target - now) * 100) / 100
  return (
    <Badge tone={distanceTone(now, target)} className="tabular-nums">
      {difference > 0 ? '+' : '−'}
      {Math.abs(difference)} {unit}
    </Badge>
  )
}

function BodyTable({ control }: { control: Control<ProfileValues> }) {
  const body = useWatch({ control, name: 'body' })
  const goal = useWatch({ control, name: 'goalBody' })
  const composition = useWatch({ control, name: 'composition' })
  const goalComposition = useWatch({ control, name: 'goalComposition' })
  const target = filled(goal ?? {}, body ?? {})
  const fatOf = (weight?: number, fat?: number) =>
    weight && fat !== undefined ? Math.round(weight * fat) / 100 : undefined
  const fatNow = fatOf(body?.weightKg, body?.bodyFatPct)
  const fatTarget = fatOf(target.weightKg, target.bodyFatPct)
  const shapeNow = bodyShape(body ?? {})
  const shapeTarget = bodyShape(target)
  const shapeNote = (shape: BodyShape | undefined) =>
    shape && (
      <span className="mt-1 block text-xs font-normal text-foreground">
        Body shape · {shapeLabels[shape]}
      </span>
    )
  return (
    <Table className="w-full max-w-4xl table-fixed text-sm">
      <TableHeader>
        <TableRow>
          <TableHead className="w-48" />
          <TableHead className="align-bottom">
            Now
            {shapeNote(shapeNow)}
          </TableHead>
          <TableHead className="align-bottom">
            Target
            {shapeNote(shapeTarget)}
          </TableHead>
          <TableHead className="align-bottom">Change</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {BODY_ROWS.map((row) => {
          const now = body?.[row.key]
          return (
            <TableRow key={row.key}>
              <TableCell>
                {row.label} <span className="text-muted-foreground">({row.unit})</span>
              </TableCell>
              <TableCell>
                <div className="flex items-center gap-3">
                  <Measure control={control} name={`body.${row.key}`} step={row.step} />
                  {row.key === 'heightCm' && now !== undefined && (
                    <span className="text-xs text-muted-foreground">{feetAndInches(now)}</span>
                  )}
                </div>
              </TableCell>
              <TableCell>
                {row.fixed ? (
                  <span className="text-xs text-muted-foreground">Stays as is</span>
                ) : (
                  <Measure control={control} name={`goalBody.${row.key}`} step={row.step} />
                )}
              </TableCell>
              <TableCell>
                {!row.fixed && <Change now={now} target={goal?.[row.key]} unit={row.unit} />}
              </TableCell>
            </TableRow>
          )
        })}
        <TableRow>
          <TableCell colSpan={4} className="pt-6 font-medium text-muted-foreground">
            Composition (smart scale)
          </TableCell>
        </TableRow>
        <TableRow>
          <TableCell>
            Fat mass <span className="text-muted-foreground">(kg)</span>
          </TableCell>
          <TableCell className="text-sm tabular-nums">
            {fatNow ?? '—'}{' '}
            {fatNow !== undefined && (
              <span className="text-xs text-muted-foreground">weight × body fat</span>
            )}
          </TableCell>
          <TableCell className="text-sm tabular-nums">{fatTarget ?? '—'}</TableCell>
          <TableCell>
            <Change now={fatNow} target={fatTarget} unit="kg" />
          </TableCell>
        </TableRow>
        {COMPOSITION_FIELDS.map((entry) => {
          const signed = entry.key.endsWith('ControlKg') || entry.key === 'obesityDegreePct'
          return (
            <TableRow key={entry.key}>
              <TableCell>
                {entry.label} <span className="text-muted-foreground">({entry.unit})</span>
              </TableCell>
              <TableCell>
                <Measure
                  control={control}
                  name={`composition.${entry.key}`}
                  step={entry.step}
                  signed={signed}
                />
              </TableCell>
              <TableCell>
                {entry.fixed ? (
                  <span className="text-xs text-muted-foreground">{entry.fixed}</span>
                ) : (
                  <Measure
                    control={control}
                    name={`goalComposition.${entry.key}`}
                    step={entry.step}
                    signed={signed}
                  />
                )}
              </TableCell>
              <TableCell>
                {!entry.fixed && (
                  <Change
                    now={composition?.[entry.key]}
                    target={goalComposition?.[entry.key]}
                    unit={entry.unit}
                  />
                )}
              </TableCell>
            </TableRow>
          )
        })}
      </TableBody>
    </Table>
  )
}

function SizeInput({
  control,
  name,
  kind,
}: {
  control: Control<ProfileValues>
  name: `sizes.${keyof ClothingSizes}` | `targetSizes.${keyof ClothingSizes}`
  kind: keyof ClothingSizes
}) {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field }) =>
        kind === 'top' ? (
          <div className="w-24">
            <Select
              options={TOP_SIZES.map((value) => ({ value, label: value }))}
              value={(field.value as TopSize | undefined) ?? null}
              onValueChange={(next) => field.onChange(next ?? undefined)}
              placeholder="—"
              clearable
              disabled={readOnly}
            />
          </div>
        ) : (
          <div className="flex flex-col gap-1">
            <NumberField
              value={(field.value as number | undefined) ?? null}
              onValueChange={(next) => field.onChange(next ?? undefined)}
              onBlur={field.onBlur}
              min={0}
              step={kind === 'shoeUk' || kind === 'footCm' ? 0.5 : 1}
              disabled={readOnly}
              className="w-24"
            />
            {kind === 'waistIn' && typeof field.value === 'number' && (
              <span className="text-xs whitespace-nowrap text-muted-foreground">
                {waistLabel(field.value)}
              </span>
            )}
          </div>
        )
      }
    />
  )
}

const filled = <T extends object>(stored: T, worked: T): T => ({
  ...worked,
  ...Object.fromEntries(Object.entries(stored).filter(([, value]) => value !== undefined)),
})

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
    const now = body ?? {}
    const target = filled(goal ?? {}, now)
    setValue('targetGarmentFit', garmentFitForBody(target, now, fit ?? {}), { shouldDirty: true })
    setValue('targetSizes', sizesForBody(target, sizes ?? {}, now, fit ?? {}), {
      shouldDirty: true,
    })
  }, [inputs, body, goal, fit, sizes, setValue])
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
  const { control, handleSubmit, setValue, reset, formState } = useForm<
    ProfileValues,
    unknown,
    ProfileOutput
  >({
    resolver: zodResolver(ProfileSchema),
    defaultValues: prefilled(profile),
  })
  useTargetClothes(control, setValue)

  const submit = handleSubmit(async (input) => {
    const saved = await saveProfile.mutateAsync(input)
    reset(prefilled(saved))
    toast.success('Profile saved')
  })
  const dirty = Object.keys(formState.dirtyFields).length > 0

  useEffect(() => {
    if (readOnly) return
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key === 's') {
        event.preventDefault()
        if (dirty) void submit()
      }
    }
    const onLeave = (event: BeforeUnloadEvent) => {
      if (dirty) event.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('beforeunload', onLeave)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('beforeunload', onLeave)
    }
  }, [dirty, submit])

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
          <Section title="Goals">
            <Controller
              name="goalNotes"
              control={control}
              render={({ field, fieldState }) => (
                <Field error={fieldState.error?.message} invalid={fieldState.invalid}>
                  <Textarea
                    ref={field.ref}
                    value={field.value ?? ''}
                    onValueChange={field.onChange}
                    onBlur={field.onBlur}
                    placeholder="The target you're working towards, in your words…"
                    rows={3}
                    disabled={readOnly}
                    className="text-base leading-7"
                  />
                </Field>
              )}
            />
          </Section>

          <Section
            title="Body"
            aside={
              <Controller
                name="measuredAt"
                control={control}
                render={({ field }) => (
                  <div className="flex items-center gap-3">
                    <span>Measured</span>
                    <div className="w-40">
                      <Select
                        options={purchaseMonthOptions(field.value)}
                        value={field.value ?? null}
                        onValueChange={(next) => field.onChange(next ?? undefined)}
                        placeholder="Month"
                        clearable
                        disabled={readOnly}
                      />
                    </div>
                  </div>
                )}
              />
            }
          >
            <BodyTable control={control} />
          </Section>
        </div>

        <div className={cn(view !== 'clothes' && 'hidden')}>
          <Section aside="Targets fill in from the target body">
            <Table className="w-full max-w-5xl table-fixed text-sm">
              <TableHeader>
                <TableRow>
                  <TableHead className="w-40" />
                  <TableHead>Now · measurements</TableHead>
                  <TableHead>Now · size</TableHead>
                  <TableHead>Target · measurements</TableHead>
                  <TableHead>Target · size</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {CLOTHES_ROWS.map((row) => (
                  <TableRow key={row.label}>
                    <TableCell>
                      {row.label} <span className="text-muted-foreground">({row.unit})</span>
                    </TableCell>
                    {(['now', 'target'] as const).map((when) => (
                      <Fragment key={when}>
                        <TableCell>
                          {row.fit && (
                            <Measure
                              control={control}
                              name={`${when === 'now' ? 'garmentFit' : 'targetGarmentFit'}.${row.fit}`}
                              step={0.25}
                              narrow
                            />
                          )}
                        </TableCell>
                        <TableCell>
                          {row.size && (
                            <SizeInput
                              control={control}
                              name={`${when === 'now' ? 'sizes' : 'targetSizes'}.${row.size}`}
                              kind={row.size}
                            />
                          )}
                        </TableCell>
                      </Fragment>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Section>
        </div>

        <div className={cn(view !== 'physique' && 'hidden')}>
          <Section aside="Drawn to scale from Body; put clothes on to see the proportions">
            <GoalVisualizer control={control} data={data} />
          </Section>
        </div>
      </form>
    </Page>
  )
}
