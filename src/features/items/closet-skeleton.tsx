import { Skeleton } from '@/components/ui/display'

export function ClosetSkeleton() {
  return (
    <div className="mx-auto max-w-6xl px-8 pt-24">
      <div className="grid grid-cols-[repeat(auto-fill,minmax(12rem,1fr))] gap-x-4 gap-y-12">
        {Array.from({ length: 10 }, (_, index) => (
          <div key={index} className="flex flex-col gap-2.5">
            <Skeleton className="aspect-[2/3]" />
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        ))}
      </div>
    </div>
  )
}
