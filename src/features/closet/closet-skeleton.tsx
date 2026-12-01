import { Skeleton } from '@/components/ui/display'

export function ClosetSkeleton() {
  return (
    <div className="min-h-0 flex-1 overflow-hidden px-6 pt-40">
      <div className="grid grid-cols-6 gap-x-4 gap-y-8">
        {Array.from({ length: 12 }, (_, index) => (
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
