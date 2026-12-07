import type { LaundryBasic, Machine } from '#shared/fabrics/care.ts'
import {
  LAUNDRY_BASICS,
  LAUNDRY_STAGE_LABELS,
  LAUNDRY_STAGES,
  MACHINE_BASICS,
  MACHINE_LABELS,
} from '#shared/fabrics/care.ts'
import { Badge, Card, CardContent, CardHeader, CardTitle } from '@/components/ui/display'

type Habit = LaundryBasic & { fromMachine: boolean }

export function Basics({ machine }: { machine: Machine }) {
  const habits: Habit[] = [
    ...MACHINE_BASICS[machine].map((basic) => ({ ...basic, fromMachine: true })),
    ...LAUNDRY_BASICS.map((basic) => ({ ...basic, fromMachine: false })),
  ]
  return (
    <ol className="grid grid-cols-4 items-start gap-4">
      {LAUNDRY_STAGES.map((stage, index) => (
        <li key={stage}>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Badge tone="neutral" className="tabular-nums">
                  {index + 1}
                </Badge>
                {LAUNDRY_STAGE_LABELS[stage]}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="flex flex-col divide-y text-sm">
                {habits
                  .filter((habit) => habit.stage === stage)
                  .map((habit) => (
                    <li key={habit.title} className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0">
                      <span className="flex items-center justify-between gap-3 font-medium">
                        {habit.title}
                        {habit.fromMachine && (
                          <Badge tone="outline" className="shrink-0">
                            {MACHINE_LABELS[machine]}
                          </Badge>
                        )}
                      </span>
                      <span className="text-muted-foreground">{habit.text}</span>
                    </li>
                  ))}
              </ul>
            </CardContent>
          </Card>
        </li>
      ))}
    </ol>
  )
}
