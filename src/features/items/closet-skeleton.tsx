import { Skeleton } from '@/components/ui/display'

export function ClosetSkeleton() {
  return (
    <div className="mx-auto max-w-6xl px-8 pt-24">
      <div className="grid grid-cols-[repeat(auto-fill,minmax(11.5rem,1fr))] gap-x-5 gap-y-7">
        {Array.from({ length: 10 }, (_, index) => (
          <div key={index} className="flex flex-col gap-2.5">
            <Skeleton className="aspect-[4/5] rounded-2xl" />
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        ))}
      </div>
    </div>
  )
}
