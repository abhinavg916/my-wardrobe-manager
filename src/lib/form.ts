import type { ControllerFieldState } from 'react-hook-form'

export function fieldStateProps(fieldState: ControllerFieldState) {
  return {
    invalid: fieldState.invalid,
    touched: fieldState.isTouched,
    dirty: fieldState.isDirty,
    error: fieldState.error?.message,
  }
}
