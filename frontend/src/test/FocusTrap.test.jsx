import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { useState } from 'react'
import { Sheet } from '../components/booking/kit'

function Demo({ onClose }) {
  const [open, setOpen] = useState(false)
  return (
    <div>
      <button type="button" onClick={() => setOpen(true)}>Open filters</button>
      <Sheet open={open} onClose={() => { onClose(); setOpen(false) }} title="Filters">
        <button type="button">Apply</button>
      </Sheet>
    </div>
  )
}

describe('Bottom sheet keyboard focus', () => {
  it('moves focus inside, closes on Escape and returns focus to the opener', async () => {
    const onClose = vi.fn()
    render(<Demo onClose={onClose} />)
    const opener = screen.getByText('Open filters')
    opener.focus()
    fireEvent.click(opener)

    const dialog = await screen.findByRole('dialog')
    await waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true))

    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(document.activeElement).toBe(opener))
  })

  it('keeps Tab inside the sheet', async () => {
    render(<Demo onClose={() => {}} />)
    fireEvent.click(screen.getByText('Open filters'))
    const dialog = await screen.findByRole('dialog')
    await waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true))

    const apply = screen.getByText('Apply')
    apply.focus()
    fireEvent.keyDown(document, { key: 'Tab' })
    expect(dialog.contains(document.activeElement)).toBe(true)
  })
})
