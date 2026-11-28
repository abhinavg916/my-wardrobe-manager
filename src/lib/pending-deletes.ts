import { useSyncExternalStore } from 'react'

const pending = new Set<string>()
const listeners = new Set<() => void>()
let snapshot: ReadonlySet<string> = new Set()

function emit() {
  snapshot = new Set(pending)
  for (const listener of listeners) listener()
}

export const pendingDeletes = {
  add(id: string) {
    pending.add(id)
    emit()
  },
  remove(id: string) {
    pending.delete(id)
    emit()
  },
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function usePendingDeletes(): ReadonlySet<string> {
  return useSyncExternalStore(subscribe, () => snapshot)
}
