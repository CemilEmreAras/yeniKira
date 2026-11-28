/** @type {import('tailwindcss').Config} */
// HW Rental tasarım sistemi: marka renkleri index.css'teki CSS değişkenlerinden gelir.
// Rengi değiştirmek için sadece --brand / --brand-2 değerlerini değiştirmeniz yeterli.
const withVar = (v) => `rgb(var(${v}) / <alpha-value>)`
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: withVar('--brand'),
          2: withVar('--brand-2'),
          50: '#EEF3FF', 100: '#DCE5FF', 200: '#BACBFF', 300: '#8DA8FF', 400: '#5E80FF',
          500: '#2F5BFF', 600: '#1F45E6', 700: '#1836B8', 800: '#152D8F', 900: '#13276F', 950: '#0B1640',
        },
        ink: {
          DEFAULT: '#070B17', 900: '#0A1020', 800: '#0F1830', 700: '#16213F',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'Segoe UI', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      screens: {
        'tablet': '765px', 'mid': '924px', 'search': '1120px', 'wide': '1800px',
      },
      spacing: { '13': '3.25rem', '15': '3.75rem', '25': '6.25rem' },
    },
  },
  plugins: [],
}
