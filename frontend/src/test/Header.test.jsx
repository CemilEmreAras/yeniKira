import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import Header from '../components/Header'
import { LanguageProvider } from '../context/LanguageContext'
import { CurrencyProvider } from '../context/CurrencyContext'
import { ThemeProvider } from '../context/ThemeContext'

const renderHeader = () =>
  render(
    <BrowserRouter>
      <ThemeProvider>
        <LanguageProvider>
          <CurrencyProvider>
            <Header />
          </CurrencyProvider>
        </LanguageProvider>
      </ThemeProvider>
    </BrowserRouter>
  )

describe('Header', () => {
  it('renders the logo link to the home page', () => {
    renderHeader()
    const logo = screen.getByRole('link', { name: 'HW Rental' })
    expect(logo).toHaveAttribute('href', '/')
  })

  it('renders home links in the desktop menu and the mobile tab bar', () => {
    renderHeader()
    expect(screen.getAllByText(/home/i).length).toBeGreaterThanOrEqual(2)
    expect(screen.getByRole('navigation', { name: 'App' })).toBeInTheDocument()
  })
})
