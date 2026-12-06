import type { ClothTip } from '#shared/wardrobe/style-brief.ts'
import { STYLE_BRIEF, clothTips } from '#shared/wardrobe/style-brief.ts'
import { Tooltip } from '@/components/ui/tooltip'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/display'
import { cn } from '@/lib/utils'

function TipList({
  label,
  tips,
  muted = false,
}: {
  label: string
  tips: readonly string[]
  muted?: boolean
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-xs text-muted-foreground">{label}</span>
      <ul
        className={cn(
          'flex flex-col gap-1.5 text-xs leading-5',
          muted ? 'text-muted-foreground' : 'text-foreground',
        )}
      >
        {tips.map((tip) => (
          <li key={tip}>{tip}</li>
        ))}
      </ul>
    </div>
  )
}

function Cloths({
  label,
  tips,
  muted = false,
}: {
  label: string
  tips: readonly ClothTip[]
  muted?: boolean
}) {
  return (
    <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-xs leading-5">
      <span className="w-12 text-xs text-muted-foreground">{label}</span>
      {tips.map((tip) => (
        <Tooltip key={tip.textile} content={tip.text}>
          <span
            className={cn(
              'underline decoration-border decoration-dotted underline-offset-4',
              muted && 'text-muted-foreground',
            )}
          >
            {tip.label}
          </span>
        </Tooltip>
      ))}
    </p>
  )
}

function ClothRow({ title, where }: { title: string; where: 'upper' | 'lower' }) {
  const { best, worst } = clothTips(where)
  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        <Cloths label="Wear" tips={best} />
        <Cloths label="Skip" tips={worst} muted />
      </CardContent>
    </Card>
  )
}

export function StyleBrief() {
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-6 gap-4">
        {STYLE_BRIEF.map((entry) => (
          <Card key={entry.id} size="sm">
            <CardHeader>
              <CardDescription>{entry.area}</CardDescription>
              <CardTitle>{entry.aim}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <TipList label="Wear" tips={entry.wear} />
              <TipList label="Skip" tips={entry.skip} muted />
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-4">
        <ClothRow title="Cloth up top" where="upper" />
        <ClothRow title="Cloth below" where="lower" />
      </div>
    </div>
  )
}
