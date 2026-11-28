import type { QueryKey } from '@tanstack/react-query'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from '@/components/ui/toast'
import { api, errorMessage } from '@/lib/api/client'
import { pendingDeletes } from '@/lib/pending-deletes'

type UndoableDelete = {
  id: string
  path: string
  title: string
  description?: string
  invalidate: QueryKey[]
  onRemoved?: () => void
}

export function useUndoableDelete() {
  const queryClient = useQueryClient()
  return ({ id, path, title, description, invalidate, onRemoved }: UndoableDelete) => {
    pendingDeletes.add(id)
    onRemoved?.()
    toast.undoable({
      title,
      description,
      onCommit: () => {
        api
          .delete(path)
          .catch((error: unknown) =>
            toast.error('Could not delete', { description: errorMessage(error) }),
          )
          .finally(() => {
            void Promise.all(
              invalidate.map((queryKey) => queryClient.invalidateQueries({ queryKey })),
            ).then(() => pendingDeletes.remove(id))
          })
      },
      onUndo: () => pendingDeletes.remove(id),
    })
  }
}
