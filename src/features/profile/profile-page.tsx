import { zodResolver } from '@hookform/resolvers/zod'
import { useSuspenseQuery } from '@tanstack/react-query'
import { Save } from 'lucide-react'
import type { ReactNode } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import type * as z from 'zod'
import type { BodyShape, BodyStats, ProfileGoal, TopSize } from '#shared/model/schema.ts'
import { BODY_SHAPES, PROFILE_GOALS, ProfileSchema, TOP_SIZES } from '#shared/model/schema.ts'
import { waistLabel } from '#shared/profile/sizes.ts'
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
import { GoalVisualizer } from './goal-visualizer'

type ProfileValues = z.input<typeof ProfileSchema>
type ProfileOutput = z.output<typeof ProfileSchema>

const MEASURES: readonly { key: keyof BodyStats; label: string; step: number }[] = [
  { key: 'heightCm', label: 'Height (cm)', step: 0.5 },
  { key: 'weightKg', label: 'Weight (kg)', step: 0.5 },
  { key: 'bodyFatPct', label: 'Body fat (%)', step: 0.5 },
  { key: 'shoulderCm', label: 'Shoulders (cm)', step: 0.5 },
  { key: 'chestCm', label: 'Chest (cm)', step: 0.5 },
  { key: 'waistCm', label: 'Waist (cm)', step: 0.5 },
  { key: 'hipsCm', label: 'Hips (cm)', step: 0.5 },
  { key: 'neckCm', label: 'Neck (cm)', step: 0.5 },
  { key: 'thighCm', label: 'Thigh (cm)', step: 0.5 },
  { key: 'inseamCm', label: 'Inseam (cm)', step: 0.5 },
]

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
      <header className="flex items-baseline justify-between border-b border-fg pb-2">
        <h2 className="label-caps">{title}</h2>
        {aside && <span className="text-xs text-fg-muted">{aside}</span>}
      </header>
      {children}
    </section>
  )
}

const sizeRows = [
  { key: 'top', label: 'Tops' },
  { key: 'waistIn', label: 'Trouser waist (in)' },
  { key: 'inseamIn', label: 'Inseam (in)' },
  { key: 'shoeUk', label: 'Shoes (UK)' },
] as const

export function ProfilePage() {
  const data = useClosetData()
  const { data: profile } = useSuspenseQuery(profileQuery)
  const saveProfile = useSaveProfile()
  const { control, handleSubmit, setValue, reset, formState } = useForm<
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
        <Section title="Body now">
          <div className="grid grid-cols-5 gap-x-5 gap-y-4">
            {MEASURES.map((measure) => (
              <Controller
                key={measure.key}
                name={`body.${measure.key}`}
                control={control}
                render={({ field, fieldState }) => (
                  <Field
                    label={measure.label}
                    error={fieldState.error?.message}
                    invalid={fieldState.invalid}
                  >
                    <NumberField
                      ref={field.ref}
                      value={field.value ?? null}
                      onValueChange={(next) => field.onChange(next ?? undefined)}
                      onBlur={field.onBlur}
                      min={0}
                      step={measure.step}
                      disabled={readOnly}
                    />
                  </Field>
                )}
              />
            ))}
          </div>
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

        <Section title="Sizes" aside="What fits now, and what to aim for">
          <table className="w-full max-w-3xl text-sm">
            <thead>
              <tr className="text-[10px] tracking-[0.14em] text-fg-muted uppercase">
                <th className="pb-2 text-left font-normal" />
                <th className="pb-2 text-left font-normal">Now</th>
                <th className="pb-2 text-left font-normal">Target</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {sizeRows.map((row) => (
                <tr key={row.key}>
                  <td className="w-48 py-3 pr-4">{row.label}</td>
                  {(['sizes', 'targetSizes'] as const).map((which) => (
                    <td key={which} className="py-3 pr-6">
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
                                step={row.key === 'shoeUk' ? 0.5 : 1}
                                disabled={readOnly}
                                className="w-32"
                              />
                              {row.key === 'waistIn' && typeof field.value === 'number' && (
                                <span className="text-xs text-fg-muted">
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
          aside="Shape it with the sliders; put clothes on to see the proportions"
        >
          <GoalVisualizer control={control} setValue={setValue} data={data} />
        </Section>
      </form>
    </Page>
  )
}
