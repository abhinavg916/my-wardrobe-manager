import type { ReactNode } from 'react'
import type { Control } from 'react-hook-form'
import { Controller } from 'react-hook-form'
import type {
  BodyStats,
  ClothingSizes,
  Composition,
  GarmentFit,
  TopSize,
} from '#shared/model/schema.ts'
import { TOP_SIZES } from '#shared/model/schema.ts'
import { euWaist } from '#shared/profile/sizes.ts'
import { NumberField } from '@/components/ui/number-field'
import { Select } from '@/components/ui/select'
import { readOnly } from '@/lib/read-only'
import type { ProfileValues } from './form-values'

export type MeasureName =
  | `body.${keyof BodyStats}`
  | `goalBody.${keyof BodyStats}`
  | `garmentFit.${keyof GarmentFit}`
  | `targetGarmentFit.${keyof GarmentFit}`
  | `composition.${keyof Composition}`
  | `goalComposition.${keyof Composition}`

export type SizeName = `sizes.${keyof ClothingSizes}` | `targetSizes.${keyof ClothingSizes}`

export function RowLabel({ label, unit }: { label: string; unit?: string }) {
  return (
    <>
      {label}
      {unit && <span className="ml-1.5 text-xs text-muted-foreground">{unit}</span>}
    </>
  )
}

export function Measure({
  control,
  name,
  step,
  signed = false,
  locked = false,
}: {
  control: Control<ProfileValues>
  name: MeasureName
  step: number
  signed?: boolean
  locked?: boolean
}) {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field }) =>
        locked ? (
          <span className="tabular-nums">{field.value?.toLocaleString()}</span>
        ) : (
          <NumberField
            value={field.value ?? null}
            onValueChange={(next) => field.onChange(next ?? undefined)}
            onBlur={field.onBlur}
            min={signed ? undefined : 0}
            step={step}
            disabled={readOnly}
            className="w-20"
          />
        )
      }
    />
  )
}

function EuWaist({ value }: { value: unknown }) {
  return typeof value === 'number' ? (
    <span className="text-xs whitespace-nowrap text-muted-foreground">{euWaist(value)}</span>
  ) : null
}

function SizeText({ kind, value }: { kind: keyof ClothingSizes; value: ReactNode }) {
  return (
    <span className="flex items-center gap-2 tabular-nums">
      {typeof value === 'number' ? value.toLocaleString() : value}
      {kind === 'waistIn' && <EuWaist value={value} />}
    </span>
  )
}

export function SizeInput({
  control,
  name,
  kind,
  locked = false,
}: {
  control: Control<ProfileValues>
  name: SizeName
  kind: keyof ClothingSizes
  locked?: boolean
}) {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field }) =>
        locked ? (
          <SizeText kind={kind} value={field.value} />
        ) : kind === 'top' ? (
          <div className="w-20">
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
          <div className="flex items-center gap-2">
            <NumberField
              value={(field.value as number | undefined) ?? null}
              onValueChange={(next) => field.onChange(next ?? undefined)}
              onBlur={field.onBlur}
              min={0}
              step={kind === 'shoeUk' || kind === 'footCm' ? 0.5 : 1}
              disabled={readOnly}
              className="w-20"
            />
            {kind === 'waistIn' && <EuWaist value={field.value} />}
          </div>
        )
      }
    />
  )
}
