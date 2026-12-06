import { Plus } from 'lucide-react'
import type { ColorFamily, ColorInput } from '#shared/model/schema.ts'
import { COLOR_FAMILIES } from '#shared/model/schema.ts'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/field'
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { cn } from '@/lib/utils'
import { colorLabel, familyHex, Swatch } from '@/common/colors'
import { colorFamilyLabels } from '@/common/labels'

function FamilyGrid({
  selected,
  onPick,
  closeOnPick,
}: {
  selected?: ColorFamily
  onPick: (family: ColorFamily) => void
  closeOnPick?: boolean
}) {
  return (
    <div className="grid grid-cols-8 gap-1.5">
      {COLOR_FAMILIES.map((family) => {
        const swatch = (
          <button
            type="button"
            key={family}
            title={colorFamilyLabels[family]}
            aria-label={colorFamilyLabels[family]}
            aria-pressed={selected === family}
            onClick={() => onPick(family)}
            className={cn(
              'grid size-7 place-items-center rounded-full transition-transform hover:scale-110',
              selected === family && 'ring-2 ring-foreground ring-offset-2 ring-offset-background',
            )}
          >
            <Swatch color={{ family }} size={24} />
          </button>
        )
        return closeOnPick ? <PopoverClose key={family} render={swatch} /> : swatch
      })}
    </div>
  )
}

type ColorsFieldProps = {
  value: readonly ColorInput[]
  onChange: (colors: ColorInput[]) => void
}

export function ColorsField({ value, onChange }: ColorsFieldProps) {
  const update = (index: number, patch: Partial<ColorInput>) =>
    onChange(value.map((color, i) => (i === index ? { ...color, ...patch } : color)))
  const remove = (index: number) => onChange(value.filter((_, i) => i !== index))
  const makeMain = (index: number) =>
    onChange([value[index]!, ...value.filter((_, i) => i !== index)])

  return (
    <div className="flex flex-wrap items-center gap-2">
      {value.map((color, index) => (
        <Popover key={index}>
          <PopoverTrigger
            render={
              <button
                type="button"
                className="inline-flex h-8 items-center gap-2 rounded-full border bg-card pr-3 pl-1 text-sm font-medium transition-colors hover:bg-muted data-popup-open:bg-muted"
              />
            }
          >
            <Swatch color={color} size={22} />
            {colorLabel(color)}
            {index === 0 && <span className="text-xs font-normal text-muted-foreground">main</span>}
          </PopoverTrigger>
          <PopoverContent title="Colour" width="md">
            <div className="flex flex-col gap-4">
              <FamilyGrid
                selected={color.family}
                onPick={(family) => update(index, { family, hex: undefined })}
              />
              <div className="grid grid-cols-[1fr_auto] items-end gap-2">
                <label className="flex flex-col gap-2 text-sm font-medium">
                  Your name for it
                  <Input
                    value={color.name ?? ''}
                    onValueChange={(name) => update(index, { name })}
                    placeholder={colorFamilyLabels[color.family]}
                  />
                </label>
                <label
                  className="relative grid size-8 cursor-pointer place-items-center overflow-hidden rounded-lg border"
                  title="Exact shade"
                >
                  <Swatch color={color} size={32} className="rounded-none ring-0" />
                  <input
                    type="color"
                    aria-label="Exact shade"
                    value={color.hex ?? familyHex[color.family]}
                    onChange={(event) => update(index, { hex: event.target.value })}
                    className="absolute inset-0 cursor-pointer opacity-0"
                  />
                </label>
              </div>
              <div className="flex justify-between gap-2">
                <PopoverClose
                  render={<Button size="sm" variant="ghost" className="text-destructive" />}
                  onClick={() => remove(index)}
                >
                  Remove
                </PopoverClose>
                <div className="flex gap-2">
                  {color.hex && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => update(index, { hex: undefined })}
                    >
                      Clear shade
                    </Button>
                  )}
                  {index > 0 && (
                    <PopoverClose render={<Button size="sm" />} onClick={() => makeMain(index)}>
                      Make main
                    </PopoverClose>
                  )}
                </div>
              </div>
            </div>
          </PopoverContent>
        </Popover>
      ))}
      <Popover>
        <PopoverTrigger render={<Button size="sm" variant="ghost" icon={Plus} />}>
          {value.length === 0 ? 'Add colour' : 'Add'}
        </PopoverTrigger>
        <PopoverContent title="Add a colour" width="md">
          <FamilyGrid closeOnPick onPick={(family) => onChange([...value, { family }])} />
        </PopoverContent>
      </Popover>
    </div>
  )
}
