import type { Keys } from 'react-hotkeys-hook'
import { useHotkeys } from 'react-hotkeys-hook'

type ShortcutOptions = {
  enabled?: boolean
  preventDefault?: boolean
  inFields?: boolean
  outsideDialogs?: boolean
}

const FIELDS = 'input, textarea, select, [contenteditable], [role=combobox]'

const dialogOpen = () => document.querySelector('[role=dialog]') !== null

const typingIn = (event: KeyboardEvent) =>
  event.target instanceof Element && event.target.closest(FIELDS) !== null

export function useShortcut(
  keys: Keys,
  run: (event: KeyboardEvent) => void,
  {
    enabled = true,
    preventDefault = false,
    inFields = false,
    outsideDialogs = false,
  }: ShortcutOptions = {},
) {
  useHotkeys(keys, (event) => run(event), {
    useKey: true,
    enabled,
    preventDefault,
    enableOnFormTags: inFields,
    enableOnContentEditable: inFields,
    ignoreEventWhen: (event) => (!inFields && typingIn(event)) || (outsideDialogs && dialogOpen()),
  })
}
