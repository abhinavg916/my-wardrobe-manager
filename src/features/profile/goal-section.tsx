import { Check, Pencil } from 'lucide-react'
import { useState } from 'react'
import type { Control } from 'react-hook-form'
import { Controller, useWatch } from 'react-hook-form'
import type { BodyStats } from '#shared/model/schema.ts'
import { proportions } from '#shared/profile/proportions.ts'
import { bodyShape, shapeLabels } from '#shared/profile/shape.ts'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@/components/ui/display'
import { Field, Textarea } from '@/components/ui/field'
import { readOnly } from '@/lib/read-only'
import { Change } from './change-badge'
import type { ProfileValues } from './form-values'
import { filled } from './form-values'

type Figure = { label: string; now: number; target: number; unit: string }

const MEASURES: readonly { key: keyof BodyStats; label: string; unit: string }[] = [
  { key: 'weightKg', label: 'Weight', unit: 'kg' },
  { key: 'bodyFatPct', label: 'Body fat', unit: '%' },
  { key: 'chestIn', label: 'Chest', unit: 'in' },
  { key: 'waistIn', label: 'Waist', unit: 'in' },
]

function goalFigures(now: BodyStats, target: BodyStats): Figure[] {
  const measured = MEASURES.flatMap(({ key, label, unit }) => {
    const before = now[key]
    const after = target[key]
    return before !== undefined && after !== undefined && before !== after
      ? [{ label, now: before, target: after, unit }]
      : []
  })
  const ratioNow = proportions(now).find((entry) => entry.key === 'shoulderWaist')
  const ratioTarget = proportions(target).find((entry) => entry.key === 'shoulderWaist')
  const taper =
    ratioNow && ratioTarget
      ? [{ label: 'Shoulder to waist', now: ratioNow.value, target: ratioTarget.value, unit: '' }]
      : []
  return [...measured, ...taper]
}

function FigureValue({ figure }: { figure: Figure }) {
  return (
    <div className="flex flex-col gap-1.5">
      <dt className="text-xs text-muted-foreground">{figure.label}</dt>
      <dd className="flex flex-col items-start gap-1.5">
        <span className="text-lg tabular-nums">
          <span className="text-muted-foreground">{figure.now}</span>
          <span aria-label="to" className="px-1.5 text-muted-foreground">
            →
          </span>
          <span className="font-medium">{figure.target}</span>
          {figure.unit && <span className="text-sm text-muted-foreground"> {figure.unit}</span>}
        </span>
        <Change now={figure.now} target={figure.target} unit={figure.unit} />
      </dd>
    </div>
  )
}

export function GoalSection({ control }: { control: Control<ProfileValues> }) {
  const [editing, setEditing] = useState(false)
  const notes = useWatch({ control, name: 'goalNotes' })
  const body = useWatch({ control, name: 'body' }) ?? {}
  const goal = useWatch({ control, name: 'goalBody' }) ?? {}
  const target = filled(goal, body)
  const figures = goalFigures(body, target)
  const shapeNow = bodyShape(body)
  const shapeTarget = bodyShape(target)
  const text = notes?.trim()

  return (
    <Card>
      <CardHeader>
        <CardTitle>Goal</CardTitle>
        {!readOnly && (text || editing) && (
          <CardAction>
            <Button
              size="sm"
              variant="ghost"
              icon={editing ? Check : Pencil}
              onClick={() => setEditing((open) => !open)}
            >
              {editing ? 'Done' : 'Edit'}
            </Button>
          </CardAction>
        )}
      </CardHeader>
      <CardContent className="flex flex-col gap-8">
        {editing ? (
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
                  rows={4}
                  autoFocus
                  className="max-w-3xl text-base leading-7"
                />
              </Field>
            )}
          />
        ) : text ? (
          <p className="max-w-3xl text-base leading-7 text-pretty">{text}</p>
        ) : (
          <div className="flex items-center gap-3 text-sm text-muted-foreground">
            The target you&apos;re working towards, in your words.
            {!readOnly && (
              <Button size="sm" icon={Pencil} onClick={() => setEditing(true)}>
                Write your goal
              </Button>
            )}
          </div>
        )}

        {(figures.length > 0 || (shapeNow && shapeTarget && shapeNow !== shapeTarget)) && (
          <dl className="grid grid-cols-6 gap-6 border-t pt-6">
            {figures.map((figure) => (
              <FigureValue key={figure.label} figure={figure} />
            ))}
            {shapeNow && shapeTarget && shapeNow !== shapeTarget && (
              <div className="flex flex-col gap-1.5">
                <dt className="text-xs text-muted-foreground">Body shape</dt>
                <dd className="flex flex-col items-start gap-1.5">
                  <span className="text-lg font-medium">{shapeLabels[shapeTarget]}</span>
                  <span className="text-xs text-muted-foreground">
                    from {shapeLabels[shapeNow]}
                  </span>
                </dd>
              </div>
            )}
          </dl>
        )}
      </CardContent>
    </Card>
  )
}
