import { useEffect, useRef } from 'react'

const FOCUSABLE = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])'
].join(',')

const focusableIn = (el) =>
  Array.from(el.querySelectorAll(FOCUSABLE)).filter(
    (n) => !n.closest('[aria-hidden="true"]') && (n.offsetParent !== null || n === document.activeElement)
  )

/**
 * Keeps keyboard focus inside a dialog while it is open.
 * - moves focus into the dialog when it opens (first field/button, or the container)
 * - Tab / Shift+Tab cycle inside it
 * - Escape calls onEscape (if given)
 * - when it closes, focus goes back to the element that opened it
 *
 * @param {boolean} active  dialog is open
 * @param {{ onEscape?: () => void, initialFocus?: 'first' | 'container' }} options
 * @returns ref to put on the dialog container
 */
export default function useFocusTrap(active, { onEscape, initialFocus = 'first' } = {}) {
  const ref = useRef(null)
  const onEscapeRef = useRef(onEscape)
  useEffect(() => {
    onEscapeRef.current = onEscape
  }, [onEscape])

  useEffect(() => {
    if (!active) return undefined
    const container = ref.current
    if (!container) return undefined

    const previouslyFocused = document.activeElement

    // Let the open animation mount the content before moving focus.
    const raf = window.requestAnimationFrame(() => {
      if (!container.contains(document.activeElement)) {
        const first = initialFocus === 'first' ? focusableIn(container)[0] : null
        if (first) first.focus({ preventScroll: true })
        else {
          if (!container.hasAttribute('tabindex')) container.setAttribute('tabindex', '-1')
          container.focus({ preventScroll: true })
        }
      }
    })

    const onKeyDown = (e) => {
      if (e.key === 'Escape' && onEscapeRef.current) {
        e.stopPropagation()
        onEscapeRef.current()
        return
      }
      if (e.key !== 'Tab') return
      const items = focusableIn(container)
      if (items.length === 0) {
        e.preventDefault()
        return
      }
      const first = items[0]
      const last = items[items.length - 1]
      if (e.shiftKey && (document.activeElement === first || !container.contains(document.activeElement))) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKeyDown, true)
    return () => {
      window.cancelAnimationFrame(raf)
      document.removeEventListener('keydown', onKeyDown, true)
      if (previouslyFocused && typeof previouslyFocused.focus === 'function' && document.contains(previouslyFocused)) {
        previouslyFocused.focus({ preventScroll: true })
      }
    }
  }, [active, initialFocus])

  return ref
}
