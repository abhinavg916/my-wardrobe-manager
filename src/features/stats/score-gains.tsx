import { Link } from '@tanstack/react-router'
import { ArrowRight } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Score, ScorePart } from '#shared/scores/score.ts'
import { scoreGains } from '#shared/scores/score.ts'
import {
  Badge,
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Progress,
  SectionTitle,
  toneFill,
  toneText,
} from '@/components/ui/display'
import { formatScore } from '@/common/score-badge'
import { scoreTone } from '@/common/tones'
import { cn } from '@/lib/utils'

const SHOWN = 3
const MIN_GAIN = 0.05

const footerLink =
  'inline-flex items-center gap-1.5 text-sm font-medium underline-offset-4 hover:underline [&_svg]:size-3.5'

function partAction(part: ScorePart): ReactNode {
  const label = (text: string) => (
    <>
      {text}
      <ArrowRight aria-hidden />
    </>
  )
  switch (part.key) {
    case 'essentials':
    case 'occasions':
    case 'shoes':
      return (
        <Link to="/stylist" search={{ view: 'gaps' }} className={footerLink}>
          {label('See the gaps')}
        </Link>
      )
    case 'flattering':
      return (
        <Link to="/stylist" search={{ view: 'build' }} className={footerLink}>
          {label('Dressing your build')}
        </Link>
      )
    case 'rotation':
    case 'evenness':
    case 'novelty':
      return (
        <Link to="/" className={footerLink}>
          {label("Today's look")}
        </Link>
      )
    default:
      return part.focus ? (
        <Link to="/closet" search={part.focus} className={footerLink}>
          {label('Open in the closet')}
        </Link>
      ) : null
  }
}

function GainCard({ part, gain }: { part: ScorePart; gain: number }) {
  const value = (part.value ?? 0) * 10
  const action = partAction(part)
  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle>{part.label}</CardTitle>
        {part.note && <CardDescription>{part.note}</CardDescription>}
        <CardAction>
          <Badge tone="success" className="tabular-nums">
            +{formatScore(gain)}
          </Badge>
        </CardAction>
      </CardHeader>
      <CardContent className="grid grid-cols-[minmax(0,1fr)_2rem] items-center gap-3">
        <Progress value={value * 10} color={toneFill[scoreTone(value)]} aria-label={part.label} />
        <span className={cn('text-right tabular-nums', toneText[scoreTone(value)])}>
          {formatScore(value)}
        </span>
      </CardContent>
      {action && <CardFooter className="mt-auto">{action}</CardFooter>}
    </Card>
  )
}

export function ScoreGains({ score }: { score: Score }) {
  const gains = scoreGains(score)
    .filter(({ gain }) => gain >= MIN_GAIN)
    .slice(0, SHOWN)
  if (gains.length === 0) return null
  return (
    <section>
      <SectionTitle
        action={
          <span className="text-sm text-muted-foreground">What full marks on each would add</span>
        }
      >
        Raise the score
      </SectionTitle>
      <div className="grid grid-cols-3 gap-4">
        {gains.map(({ part, gain }) => (
          <GainCard key={part.key} part={part} gain={gain} />
        ))}
      </div>
    </section>
  )
}
