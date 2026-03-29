/** Short vibration for primary actions (mobile). No-op when unsupported. */
export function hapticLight(): void {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    navigator.vibrate(12)
  }
}

export function hapticSuccess(): void {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    navigator.vibrate([10, 40, 15])
  }
}
