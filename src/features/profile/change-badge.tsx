import { Badge } from '@/components/ui/display'

function distanceTone(now: number, target: number) {
  const share = Math.abs(target - now) / Math.max(Math.abs(target), 1)
  if (share <= 0.02) return 'success'
  if (share <= 0.1) return 'warning'
  return 'serious'
}

export function Change({ now, target, unit }: { now?: number; target?: number; unit: string }) {
  if (now === undefined || target === undefined) return null
  if (now === target) return <Badge tone="success">On target</Badge>
  const difference = Math.round((target - now) * 100) / 100
  return (
    <Badge tone={distanceTone(now, target)} className="tabular-nums">
      {difference > 0 ? '+' : '−'}
      {Math.abs(difference)}
      {unit && ` ${unit}`}
    </Badge>
  )
}
