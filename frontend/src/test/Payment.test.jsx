import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { HelmetProvider } from 'react-helmet-async'
import '../i18n/config'

vi.mock('../services/api', () => ({
  initQnbPayment: vi.fn()
}))

import { initQnbPayment } from '../services/api'
import QNBPaymentForm from '../components/QNBPaymentForm'
import PaymentResult from '../pages/PaymentResult'

const fillCard = () => {
  fireEvent.change(screen.getByLabelText(/cardholder/i), { target: { value: 'Ada Test' } })
  fireEvent.change(screen.getByLabelText(/card number/i), { target: { value: '4543600000000001' } })
  fireEvent.change(screen.getByLabelText(/expiry/i), { target: { value: '0530' } })
  fireEvent.change(screen.getByLabelText(/cvc/i), { target: { value: '123' } })
}

describe('QNB payment form', () => {
  it('shows the amount rounded to 2 decimals', () => {
    render(<QNBPaymentForm reservationData={{}} totalAmount={123.456} currency="EUR" />)
    expect(screen.getAllByText(/€123\.46/).length).toBeGreaterThan(0)
  })

  it('explains a server-side price change instead of showing a raw error', async () => {
    const err = new Error('The price has changed.')
    err.code = 'PRICE_CHANGED'
    err.dueNow = 30
    err.currency = 'EUR'
    initQnbPayment.mockRejectedValueOnce(err)

    render(<QNBPaymentForm reservationData={{}} totalAmount={26.4} currency="EUR" />)
    fillCard()
    fireEvent.submit(screen.getByRole('button', { name: /pay/i }).closest('form'))

    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('€30.00'))
    expect(screen.getByRole('alert')).not.toHaveTextContent('status code')
  })
})

describe('Payment failure page', () => {
  it('never prints text taken from the URL', () => {
    render(
      <HelmetProvider>
        <MemoryRouter initialEntries={['/payment-fail?oid=HW1&reason=Call%20+1-555-SCAM%20now&code=DECLINED']}>
          <Routes><Route path="/payment-fail" element={<PaymentResult />} /></Routes>
        </MemoryRouter>
      </HelmetProvider>
    )
    expect(document.body.textContent).not.toContain('SCAM')
  })
})
