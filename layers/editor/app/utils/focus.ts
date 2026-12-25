/**
 * Puts the focus on a sensible element after the one that had it was removed
 * (a deleted row, a removed entry): the element that now sits at the same
 * position, otherwise the last one, otherwise `fallback`. Without this the
 * focus falls back to the start of the document, and a keyboard user has to
 * find the way back.
 */
export function focusAfterRemoval(container: ParentNode | null | undefined, selector: string, index: number, fallback?: HTMLElement | null) {
  const candidates = container ? [...container.querySelectorAll<HTMLElement>(selector)] : []
  const target = candidates[Math.min(index, candidates.length - 1)] ?? fallback
  target?.focus()
}
