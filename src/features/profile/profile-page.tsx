import { zodResolver } from '@hookform/resolvers/zod'
import { useSuspenseQuery } from '@tanstack/react-query'
import { Save } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Control } from 'react-hook-form'
import { Controller, useForm, useWatch } from 'react-hook-form'
import type * as z from 'zod'
import type {
  BodyShape,
  Composition,
  BodyStats,
  GarmentFit,
  ProfileGoal,
  TopSize,
} from '#shared/model/schema.ts'
import { BODY_SHAPES, PROFILE_GOALS, ProfileSchema, TOP_SIZES } from '#shared/model/schema.ts'
import { feetAndInches, garmentFitForBody, waistLabel } from '#shared/profile/sizes.ts'
import { Page } from '@/components/layout/page'
import { Button } from '@/components/ui/button'
import { ChipGroup, ChoiceChips } from '@/components/ui/choice'
import { Field, Textarea } from '@/components/ui/field'
import { NumberField } from '@/components/ui/number-field'
import { Select } from '@/components/ui/select'
import { toast } from '@/components/ui/toast'
import { profileQuery, useSaveProfile } from '@/lib/api/queries'
import { readOnly } from '@/lib/read-only'
import { useClosetData } from '@/common/closet-data'
import { purchaseMonthOptions } from '@/common/options'
import { GoalVisualizer } from './goal-visualizer'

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

const COMPOSITION_FIELDS: readonly { key: keyof Composition; label: string; step: number }[] = [
  { key: 'ageYears', label: 'Age (years)', step: 1 },
  { key: 'bmrKcal', label: 'BMR (kcal/day)', step: 1 },
  { key: 'leanMassKg', label: 'Lean body mass (kg)', step: 0.1 },
  { key: 'muscleMassKg', label: 'Muscle mass (kg)', step: 0.1 },
  { key: 'muscleMassPct', label: 'Muscle mass (%)', step: 0.1 },
  { key: 'skeletalMusclePct', label: 'Skeletal muscle (%)', step: 0.1 },
  { key: 'proteinPct', label: 'Protein (%)', step: 0.1 },
  { key: 'boneMassPct', label: 'Bone mass (%)', step: 0.1 },
  { key: 'hydrationPct', label: 'Body hydration (%)', step: 0.1 },
  { key: 'subcutaneousFatPct', label: 'Subcutaneous fat (%)', step: 0.1 },
  { key: 'visceralFat', label: 'Visceral fat (rating)', step: 0.5 },
  { key: 'metabolicAgeYears', label: 'Metabolic age (years)', step: 1 },
  { key: 'obesityDegreePct', label: 'Obesity degree (%)', step: 0.1 },
  { key: 'mineralKg', label: 'Mineral salt (kg)', step: 0.1 },
  { key: 'standardWeightKg', label: 'Standard weight (kg)', step: 0.1 },
  { key: 'bestVisualWeightKg', label: 'Best visual weight (kg)', step: 0.1 },
  { key: 'weightControlKg', label: 'Weight control (kg)', step: 0.1 },
  { key: 'fatControlKg', label: 'Fat control (kg)', step: 0.1 },
  { key: 'muscleControlKg', label: 'Muscle control (kg)', step: 0.1 },
]

const FIT_FIELDS: readonly { key: keyof GarmentFit; label: string }[] = [
  { key: 'chestIn', label: 'Chest' },
  { key: 'shoulderIn', label: 'Shoulder' },
  { key: 'lengthIn', label: 'Length' },
  { key: 'sleeveIn', label: 'Sleeve' },
  { key: 'waistIn', label: 'Waist' },
  { key: 'waistMaxIn', label: 'Waist, up to' },
  { key: 'hipIn', label: 'Hip' },
]

const SIZE_ROWS = [
  { key: 'top', label: 'Tops' },
  { key: 'waistIn', label: 'Trouser waist (in)' },
  { key: 'inseamIn', label: 'Inseam (in)' },
  { key: 'shoeUk', label: 'Shoes (UK)' },
  { key: 'footCm', label: 'Foot length (cm)' },
] as const

const shapeLabels: Record<BodyShape, string> = {
  rectangle: 'Rectangle',
  'inverted-triangle': 'Inverted triangle',
  triangle: 'Triangle',
  oval: 'Oval',
  trapezoid: 'Trapezoid',
}

const shapeHints: Record<BodyShape, string> = {
  rectangle: 'Shoulders, waist and hips about the same width.',
  'inverted-triangle': 'Shoulders clearly wider than the hips.',
  triangle: 'Hips wider than the shoulders.',
  oval: 'Fuller through the middle than at the shoulders or hips.',
  trapezoid: 'Broad shoulders tapering to a narrower waist: the classic V.',
}

const goalLabels: Record<ProfileGoal, string> = {
  'broader-shoulders': 'Broader shoulders',
  'fuller-chest': 'Fuller chest',
  'slimmer-waist': 'Slimmer waist',
  'longer-legs': 'Longer legs',
  leaner: 'Leaner',
  'more-muscle': 'More muscle',
}

const headCell = 'pb-2 text-left text-[10px] font-normal tracking-[0.14em] text-fg-muted uppercase'

function Section({
  title,
  aside,
  children,
}: {
  title: string
  aside?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="flex flex-col gap-6">
      <header className="flex items-end justify-between gap-6 border-b border-fg pb-2">
        <h2 className="label-caps">{title}</h2>
        {aside && <div className="text-xs text-fg-muted">{aside}</div>}
      </header>
      {children}
    </section>
  )
}

function Measure({
  control,
  name,
  step,
  signed = false,
  wide = false,
}: {
  control: Control<ProfileValues>
  name:
    | `body.${keyof BodyStats}`
    | `goalBody.${keyof BodyStats}`
    | `garmentFit.${keyof GarmentFit}`
    | `targetGarmentFit.${keyof GarmentFit}`
    | `composition.${keyof Composition}`
  step: number
  signed?: boolean
  wide?: boolean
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
          className={wide ? 'w-full' : 'w-32'}
        />
      )}
    />
  )
}

function Change({ now, target, unit }: { now?: number; target?: number; unit: string }) {
  if (now === undefined || target === undefined || now === target) return null
  const difference = Math.round((target - now) * 100) / 100
  return (
    <span className="text-xs text-fg-muted tabular-nums">
      {difference > 0 ? '+' : '−'}
      {Math.abs(difference)} {unit}
    </span>
  )
}

function BodyTable({ control }: { control: Control<ProfileValues> }) {
  const body = useWatch({ control, name: 'body' })
  const goal = useWatch({ control, name: 'goalBody' })
  return (
    <table className="w-full max-w-4xl table-fixed text-sm">
      <thead>
        <tr>
          <th className={`${headCell} w-48`} />
          <th className={headCell}>Now</th>
          <th className={headCell}>Target</th>
          <th className={headCell}>Change</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-line">
        {BODY_ROWS.map((row) => {
          const now = body?.[row.key]
          return (
            <tr key={row.key}>
              <td className="py-2.5 pr-4">
                {row.label} <span className="text-fg-muted">({row.unit})</span>
              </td>
              <td className="py-2.5 pr-6">
                <div className="flex items-center gap-3">
                  <Measure control={control} name={`body.${row.key}`} step={row.step} />
                  {row.key === 'heightCm' && now !== undefined && (
                    <span className="text-xs text-fg-muted">{feetAndInches(now)}</span>
                  )}
                </div>
              </td>
              <td className="py-2.5 pr-6">
                {row.fixed ? (
                  <span className="text-xs text-fg-subtle">Stays as is</span>
                ) : (
                  <Measure control={control} name={`goalBody.${row.key}`} step={row.step} />
                )}
              </td>
              <td className="py-2.5">
                {!row.fixed && <Change now={now} target={goal?.[row.key]} unit={row.unit} />}
              </td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

function CompositionSection({ control }: { control: Control<ProfileValues> }) {
  const body = useWatch({ control, name: 'body' })
  const fatMass =
    body?.weightKg && body.bodyFatPct
      ? Math.round(body.weightKg * body.bodyFatPct) / 100
      : undefined
  return (
    <Section
      title="Body composition"
      aside={
        fatMass !== undefined ? `Fat mass ${fatMass} kg (weight × body fat)` : 'From a smart scale'
      }
    >
      <div className="grid grid-cols-5 gap-x-5 gap-y-4">
        {COMPOSITION_FIELDS.map((entry) => (
          <Field key={entry.key} label={entry.label}>
            <Measure
              control={control}
              name={`composition.${entry.key}`}
              step={entry.step}
              signed={entry.key.endsWith('ControlKg') || entry.key === 'obesityDegreePct'}
              wide
            />
          </Field>
        ))}
      </div>
    </Section>
  )
}

export function ProfilePage() {
  const data = useClosetData()
  const { data: profile } = useSuspenseQuery(profileQuery)
  const saveProfile = useSaveProfile()
  const { control, handleSubmit, setValue, getValues, reset, formState } = useForm<
    ProfileValues,
    unknown,
    ProfileOutput
  >({
    resolver: zodResolver(ProfileSchema),
    defaultValues: profile,
  })
  const shape = useWatch({ control, name: 'shape' })

  const submit = handleSubmit(async (input) => {
    const saved = await saveProfile.mutateAsync(input)
    reset(saved)
    toast.success('Profile saved')
  })

  return (
    <Page
      bare
      title="My profile"
      actions={
        !readOnly && (
          <Button
            size="sm"
            variant="primary"
            icon={Save}
            type="submit"
            form="profile-form"
            disabled={!formState.isDirty || saveProfile.isPending}
          >
            Save
          </Button>
        )
      }
    >
      <form
        id="profile-form"
        noValidate
        onSubmit={(event) => void submit(event)}
        className="flex flex-col gap-16"
      >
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
          <Controller
            name="shape"
            control={control}
            render={({ field }) => (
              <Field label="Body shape" description={shape ? shapeHints[shape] : undefined}>
                <ChoiceChips
                  aria-label="Body shape"
                  options={BODY_SHAPES.map((value) => ({ value, label: shapeLabels[value] }))}
                  value={field.value ?? null}
                  onValueChange={(next) => field.onChange(next ?? undefined)}
                />
              </Field>
            )}
          />
        </Section>

        <CompositionSection control={control} />

        <Section
          title="Clothes that fit"
          aside={
            !readOnly && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  const { body, goalBody, garmentFit } = getValues()
                  const now = body ?? {}
                  setValue(
                    'targetGarmentFit',
                    garmentFitForBody({ ...now, ...goalBody }, now, garmentFit ?? {}),
                    { shouldDirty: true },
                  )
                }}
              >
                Fill target from target body
              </Button>
            )
          }
        >
          <table className="w-full max-w-4xl table-fixed text-sm">
            <thead>
              <tr>
                <th className={`${headCell} w-48`} />
                <th className={headCell}>Now</th>
                <th className={headCell}>Target</th>
                <th className={headCell} />
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {FIT_FIELDS.map((entry) => (
                <tr key={entry.key}>
                  <td className="py-2.5 pr-4">
                    {entry.label} <span className="text-fg-muted">(in)</span>
                  </td>
                  <td className="py-2.5 pr-6">
                    <Measure control={control} name={`garmentFit.${entry.key}`} step={0.25} />
                  </td>
                  <td className="py-2.5 pr-6">
                    <Measure control={control} name={`targetGarmentFit.${entry.key}`} step={0.25} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Section>

        <Section title="Sizes" aside="What fits now, and what to aim for">
          <table className="w-full max-w-4xl table-fixed text-sm">
            <thead>
              <tr>
                <th className={`${headCell} w-48`} />
                <th className={headCell}>Now</th>
                <th className={headCell}>Target</th>
                <th className={headCell} />
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {SIZE_ROWS.map((row) => (
                <tr key={row.key}>
                  <td className="py-2.5 pr-4">{row.label}</td>
                  {(['sizes', 'targetSizes'] as const).map((which) => (
                    <td key={which} className="py-2.5 pr-6">
                      <Controller
                        name={`${which}.${row.key}`}
                        control={control}
                        render={({ field }) =>
                          row.key === 'top' ? (
                            <div className="w-32">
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
                            <div className="flex items-center gap-3">
                              <NumberField
                                value={(field.value as number | undefined) ?? null}
                                onValueChange={(next) => field.onChange(next ?? undefined)}
                                onBlur={field.onBlur}
                                min={0}
                                step={row.key === 'shoeUk' || row.key === 'footCm' ? 0.5 : 1}
                                disabled={readOnly}
                                className="w-32"
                              />
                              {row.key === 'waistIn' && typeof field.value === 'number' && (
                                <span className="text-xs whitespace-nowrap text-fg-muted">
                                  {waistLabel(field.value)}
                                </span>
                              )}
                            </div>
                          )
                        }
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </Section>

        <Section title="Goals">
          <Controller
            name="goals"
            control={control}
            render={({ field }) => (
              <ChipGroup
                aria-label="Goals"
                options={PROFILE_GOALS.map((value) => ({ value, label: goalLabels[value] }))}
                value={field.value ?? []}
                onValueChange={field.onChange}
              />
            )}
          />
          <Controller
            name="goalNotes"
            control={control}
            render={({ field, fieldState }) => (
              <Field
                label="In your words"
                error={fieldState.error?.message}
                invalid={fieldState.invalid}
              >
                <Textarea
                  ref={field.ref}
                  value={field.value ?? ''}
                  onValueChange={field.onChange}
                  onBlur={field.onBlur}
                  placeholder="What you want your clothes to do, and what you are training for…"
                  rows={3}
                  disabled={readOnly}
                />
              </Field>
            )}
          />
        </Section>

        <Section
          title="Goal physique"
          aside="Shape the target with the sliders; put clothes on to see the proportions"
        >
          <GoalVisualizer control={control} setValue={setValue} data={data} />
        </Section>
      </form>
    </Page>
  )
}
