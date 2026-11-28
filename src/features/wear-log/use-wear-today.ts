import { useQueryClient } from '@tanstack/react-query'
import { toLocalIsoDate } from '#shared/dates.ts'
import type { WearLogInput } from '#shared/schema.ts'
import { toast } from '@/components/ui/toast'
import { api, errorMessage } from '@/lib/api/client'
import { queryKeys, useSaveWearLog } from '@/lib/api/queries'
import { formatDate } from '@/lib/format'
import { pendingDeletes } from '@/lib/pending-deletes'

export function useLogWear() {
  const queryClient = useQueryClient()
  const saveWearLog = useSaveWearLog()

  const undo = (id: string) => {
    pendingDeletes.add(id)
    api
      .delete(`/wear-logs/${id}`)
      .catch((error: unknown) =>
        toast.error('Could not undo', { description: errorMessage(error) }),
      )
      .finally(() => {
        void queryClient
          .invalidateQueries({ queryKey: queryKeys.wearLogs })
          .then(() => pendingDeletes.remove(id))
      })
  }

  const logWear = (label: string, input: WearLogInput, onLogged?: () => void) =>
    saveWearLog.mutate(
      { input },
      {
        onSuccess: (log) => {
          onLogged?.()
          toast.undoable({
            tone: 'success',
            title:
              log.date === toLocalIsoDate()
                ? 'Logged for today'
                : `Logged for ${formatDate(log.date)}`,
            description: label,
            onUndo: () => undo(log.id),
          })
        },
      },
    )

  return { logWear, isPending: saveWearLog.isPending }
}

export function useWearToday() {
  const { logWear } = useLogWear()
  return (label: string, itemIds: string[], outfitId?: string) =>
    logWear(label, { date: toLocalIsoDate(), itemIds, outfitId })
}
