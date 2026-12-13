import { Link } from '@tanstack/react-router'
import { ExternalLink } from 'lucide-react'
import type { BrandLine, Confidence, LabelSource, Worth } from '#shared/brands/labels.ts'
import { CONFIDENCE_LABELS, LINE_KIND_LABELS, WORTH_LABELS } from '#shared/brands/labels.ts'
import { Badge } from '@/components/ui/display'
import { HoverCard } from '@/components/ui/hover-card'
import { cn } from '@/lib/utils'

const worthTones = { yes: 'success', sometimes: 'warning' } as const

export function WorthTag({ worth }: { worth: Worth }) {
  return worth === 'no' ? (
    <span className="text-muted-foreground">{WORTH_LABELS.no}</span>
  ) : (
    <Badge tone={worthTones[worth]}>{WORTH_LABELS[worth]}</Badge>
  )
}

export function ConfidenceWord({ confidence }: { confidence: Confidence }) {
  return (
    <span className={cn(confidence !== 'verified' && 'text-muted-foreground')}>
      {CONFIDENCE_LABELS[confidence]}
    </span>
  )
}

const hostOf = (url: string) => new URL(url).hostname.replace(/^www\d?\./, '')

export function SourceLinks({ sources }: { sources: readonly LabelSource[] }) {
  return (
    <ul className="flex flex-col gap-1.5">
      {sources.map((source) => (
        <li key={source.url}>
          <a
            href={source.url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex max-w-full items-center gap-1 underline decoration-1 underline-offset-4 hover:no-underline"
          >
            <span className="truncate">{source.label}</span>
            <ExternalLink size={13} className="shrink-0" />
          </a>
          <span className="block text-xs text-muted-foreground">{hostOf(source.url)}</span>
        </li>
      ))}
    </ul>
  )
}

export function SourceHosts({ sources }: { sources: readonly LabelSource[] }) {
  const onePerSite = sources.filter(
    (source, index) =>
      sources.findIndex((other) => hostOf(other.url) === hostOf(source.url)) === index,
  )
  return (
    <span className="text-xs whitespace-nowrap">
      {onePerSite.map((source, index) => (
        <span key={source.url}>
          {index > 0 && ' · '}
          <a
            href={source.url}
            target="_blank"
            rel="noreferrer"
            title={source.label}
            className="underline decoration-1 underline-offset-4 hover:no-underline"
          >
            {hostOf(source.url)}
          </a>
        </span>
      ))}
    </span>
  )
}

export function LineSummary({ line }: { line: BrandLine }) {
  return (
    <div className="flex flex-col gap-3 text-sm">
      <p>{line.means}</p>
      <p className="text-muted-foreground">{line.spot}</p>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs">
        <span className="inline-flex items-center gap-1.5">
          Worth it <WorthTag worth={line.worthIt} />
        </span>
        <ConfidenceWord confidence={line.confidence} />
        {!line.inIndia && <span className="text-muted-foreground">Not sold in India</span>}
      </div>
    </div>
  )
}

export function LineLink({ line, brandId }: { line: BrandLine; brandId: string }) {
  return (
    <HoverCard
      trigger={
        <Link
          to="/brands/$brandId"
          params={{ brandId }}
          search={{ line: line.name }}
          className="underline decoration-muted-foreground/40 decoration-dotted underline-offset-4 hover:decoration-foreground"
        >
          {line.name}
          <span className="text-muted-foreground"> · {LINE_KIND_LABELS[line.kind]}</span>
        </Link>
      }
    >
      <LineSummary line={line} />
    </HoverCard>
  )
}
