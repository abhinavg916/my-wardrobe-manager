import { useState } from 'react'
import type { Control } from 'react-hook-form'
import { Controller, useWatch } from 'react-hook-form'
import type { BodyStats, Composition } from '#shared/model/schema.ts'
import { feetAndInches } from '#shared/profile/sizes.ts'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@/components/ui/display'
import { Select } from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { readOnly } from '@/lib/read-only'
import { purchaseMonthOptions } from '@/common/options'
import { Change } from './change-badge'
import type { ProfileValues } from './form-values'
import { filled } from './form-values'
import { Measure, RowLabel } from './measure-fields'

type CardProps = { control: Control<ProfileValues>; locked: boolean }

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

const COMPOSITION_ROWS: readonly {
  key: keyof Composition
  label: string
  unit: string
  step: number
  fixed?: boolean
  more?: boolean
}[] = [
  { key: 'leanMassKg', label: 'Lean body mass', unit: 'kg', step: 0.1 },
  { key: 'muscleMassKg', label: 'Muscle mass', unit: 'kg', step: 0.1 },
  { key: 'muscleMassPct', label: 'Muscle mass', unit: '%', step: 0.1 },
  { key: 'skeletalMusclePct', label: 'Skeletal muscle', unit: '%', step: 0.1 },
  { key: 'subcutaneousFatPct', label: 'Subcutaneous fat', unit: '%', step: 0.1 },
  { key: 'visceralFat', label: 'Visceral fat', unit: 'rating', step: 0.5 },
  { key: 'proteinPct', label: 'Protein', unit: '%', step: 0.1 },
  { key: 'hydrationPct', label: 'Body hydration', unit: '%', step: 0.1 },
  { key: 'boneMassPct', label: 'Bone mass', unit: '%', step: 0.1 },
  { key: 'bmrKcal', label: 'BMR', unit: 'kcal', step: 1 },
  { key: 'metabolicAgeYears', label: 'Metabolic age', unit: 'years', step: 1 },
  { key: 'mineralKg', label: 'Mineral salt', unit: 'kg', step: 0.1, more: true },
  { key: 'obesityDegreePct', label: 'Obesity degree', unit: '%', step: 0.1, more: true },
  { key: 'standardWeightKg', label: 'Standard weight', unit: 'kg', step: 0.1, more: true },
  { key: 'bestVisualWeightKg', label: 'Best visual weight', unit: 'kg', step: 0.1, more: true },
  { key: 'weightControlKg', label: 'Weight control', unit: 'kg', step: 0.1, more: true },
  { key: 'fatControlKg', label: 'Fat control', unit: 'kg', step: 0.1, more: true },
  { key: 'muscleControlKg', label: 'Muscle control', unit: 'kg', step: 0.1, more: true },
  { key: 'ageYears', label: 'Age', unit: 'years', step: 1, fixed: true, more: true },
]

const signedReading = (key: keyof Composition) =>
  key.endsWith('ControlKg') || key === 'obesityDegreePct'

function TargetTableHeader() {
  return (
    <TableHeader>
      <TableRow className="hover:bg-transparent">
        <TableHead />
        <TableHead className="w-24">Now</TableHead>
        <TableHead className="w-24">Target</TableHead>
        <TableHead className="w-24">Change</TableHead>
      </TableRow>
    </TableHeader>
  )
}

function MeasuredMonth({ control }: { control: Control<ProfileValues> }) {
  return (
    <Controller
      name="measuredAt"
      control={control}
      render={({ field }) => (
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          Measured
          <div className="w-36">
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
  )
}

export function BodyCard({ control, locked }: CardProps) {
  const body = useWatch({ control, name: 'body' })
  const goal = useWatch({ control, name: 'goalBody' })
  return (
    <Card>
      <CardHeader>
        <CardTitle>Body</CardTitle>
        <CardAction>
          <MeasuredMonth control={control} />
        </CardAction>
      </CardHeader>
      <CardContent>
        <Table className="table-fixed">
          <TargetTableHeader />
          <TableBody>
            {BODY_ROWS.map((row) => {
              const now = body?.[row.key]
              const unit =
                row.key === 'heightCm' && now !== undefined
                  ? `${row.unit} · ${feetAndInches(now)}`
                  : row.unit
              return (
                <TableRow key={row.key}>
                  <TableCell className="whitespace-normal">
                    <RowLabel label={row.label} unit={unit} />
                  </TableCell>
                  <TableCell>
                    <Measure control={control} name={`body.${row.key}`} step={row.step} />
                  </TableCell>
                  <TableCell>
                    {!row.fixed && (
                      <Measure
                        control={control}
                        name={`goalBody.${row.key}`}
                        step={row.step}
                        locked={locked}
                      />
                    )}
                  </TableCell>
                  <TableCell>
                    {!row.fixed && <Change now={now} target={goal?.[row.key]} unit={row.unit} />}
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}

const fatMass = (weight?: number, fat?: number) =>
  weight && fat !== undefined ? Math.round(weight * fat) / 100 : undefined

export function CompositionCard({ control, locked }: CardProps) {
  const [showAll, setShowAll] = useState(false)
  const body = useWatch({ control, name: 'body' })
  const goal = useWatch({ control, name: 'goalBody' })
  const composition = useWatch({ control, name: 'composition' })
  const goalComposition = useWatch({ control, name: 'goalComposition' })
  const target = filled(goal ?? {}, body ?? {})
  const fatNow = fatMass(body?.weightKg, body?.bodyFatPct)
  const fatTarget = fatMass(target.weightKg, target.bodyFatPct)
  const rows = showAll ? COMPOSITION_ROWS : COMPOSITION_ROWS.filter((row) => !row.more)
  return (
    <Card>
      <CardHeader className="min-h-8">
        <CardTitle>Composition</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col items-start gap-3">
        <Table className="table-fixed">
          <TargetTableHeader />
          <TableBody>
            <TableRow>
              <TableCell className="whitespace-normal">
                <RowLabel label="Fat mass" unit="kg" />
              </TableCell>
              <TableCell className="px-4.5 tabular-nums">{fatNow}</TableCell>
              <TableCell className={locked ? 'tabular-nums' : 'px-4.5 tabular-nums'}>
                {fatTarget}
              </TableCell>
              <TableCell>
                <Change now={fatNow} target={fatTarget} unit="kg" />
              </TableCell>
            </TableRow>
            {rows.map((row) => (
              <TableRow key={row.key}>
                <TableCell className="whitespace-normal">
                  <RowLabel label={row.label} unit={row.unit} />
                </TableCell>
                <TableCell>
                  <Measure
                    control={control}
                    name={`composition.${row.key}`}
                    step={row.step}
                    signed={signedReading(row.key)}
                  />
                </TableCell>
                <TableCell>
                  {!row.fixed && (
                    <Measure
                      control={control}
                      name={`goalComposition.${row.key}`}
                      step={row.step}
                      signed={signedReading(row.key)}
                      locked={locked}
                    />
                  )}
                </TableCell>
                <TableCell>
                  {!row.fixed && (
                    <Change
                      now={composition?.[row.key]}
                      target={goalComposition?.[row.key]}
                      unit={row.unit}
                    />
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <Button size="sm" variant="ghost" onClick={() => setShowAll((all) => !all)}>
          {showAll ? 'Fewer readings' : `All ${COMPOSITION_ROWS.length + 1} readings`}
        </Button>
      </CardContent>
    </Card>
  )
}
