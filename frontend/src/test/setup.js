import { afterEach } from 'vitest'
import { cleanup } from '@testing-library/react'
import '@testing-library/jest-dom'
import { MotionGlobalConfig } from 'framer-motion'

// Animations add nothing to these tests and their cancellation throws AbortError in the test DOM.
MotionGlobalConfig.skipAnimations = true

// Newer Node versions define a global `localStorage` that is unusable without
// --localstorage-file, and it hides the test DOM's own storage. Provide a simple
// in-memory Storage so components that read localStorage/sessionStorage can render.
const memoryStorage = () => {
  let data = {}
  return {
    getItem: (k) => (Object.prototype.hasOwnProperty.call(data, k) ? data[k] : null),
    setItem: (k, v) => { data[k] = String(v) },
    removeItem: (k) => { delete data[k] },
    clear: () => { data = {} },
    key: (i) => Object.keys(data)[i] ?? null,
    get length() { return Object.keys(data).length }
  }
}

for (const name of ['localStorage', 'sessionStorage']) {
  let usable = false
  try { usable = typeof globalThis[name]?.getItem === 'function' } catch { usable = false }
  if (!usable) {
    const storage = memoryStorage()
    Object.defineProperty(globalThis, name, { value: storage, configurable: true, writable: true })
    if (typeof window !== 'undefined' && window !== globalThis) {
      Object.defineProperty(window, name, { value: storage, configurable: true, writable: true })
    }
  }
}

// Cleanup after each test
afterEach(() => {
  cleanup()
})
