import { createContext, useContext, useEffect } from 'react'

const ThemeContext = createContext({
  theme: 'light',
  toggleTheme: () => {},
  setTheme: () => {},
})

export function ThemeProvider({ children }) {
  const theme = 'light'

  useEffect(() => {
    const root = document.documentElement
    const body = document.body
    root.classList.add('light')
    root.classList.remove('dark')
    body.classList.add('light')
    body.classList.remove('dark')
    try {
      localStorage.setItem('hr_theme', 'light')
    } catch {
      // ignore storage errors
    }
  }, [])

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme: () => {}, setTheme: () => {} }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  const context = useContext(ThemeContext)
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider')
  }
  return context
}
