import { createContext, useContext, useState, useEffect } from 'react'

const ThemeContext = createContext()

export function ThemeProvider({ children }) {
  // Şimdilik Dark/Light mod geçişi devre dışı (her zaman Light mod zorlanır)
  const [theme] = useState('light')
  /*
  const [theme, setTheme] = useState(() => {
    // 1. Önce localStorage kontrolü
    if (typeof window !== 'undefined') {
      const savedTheme = localStorage.getItem('hwrental_theme')
      if (savedTheme === 'dark' || savedTheme === 'light') {
        return savedTheme
      }
      // 2. Sistem tercihi kontrolü
      if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        return 'dark'
      }
    }
    return 'light'
  })
  */

  useEffect(() => {
    const root = document.documentElement
    root.classList.remove('dark')
    root.style.colorScheme = 'light'
    try {
      localStorage.setItem('hwrental_theme', 'light')
    } catch {
      // localStorage erişimi engellenmişse hata vermesin
    }
  }, [theme])

  const toggleTheme = () => {
    // Şimdilik yorum satırına alındı
    // setTheme(prev => (prev === 'dark' ? 'light' : 'dark'))
  }

  const value = {
    theme,
    setTheme: () => {},
    toggleTheme,
    isDark: false
  }

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  const context = useContext(ThemeContext)
  if (context === undefined) {
    return {
      theme: 'light',
      isDark: false,
      setTheme: () => {},
      toggleTheme: () => {}
    }
  }
  return context
}
