/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        notte: { 50: '#eef1f8', 100: '#d8deee', 200: '#b1bddd', 300: '#8093c4', 400: '#4f67a6', 500: '#2f4789', 600: '#253a7a', 700: '#1d3068', 800: '#172757', 900: '#121f4a', 950: '#0b1431' },
        elettrico: { 50: '#edf2fb', 100: '#d6e1f5', 200: '#adc3eb', 300: '#7d9edc', 400: '#5079c8', 500: '#2f5aa8', 600: '#264a8f', 700: '#1f3c75', 800: '#1a3262', 900: '#152950' },
        oro: { 50: '#faf6ec', 100: '#f2e8cc', 200: '#e5d199', 300: '#d4b766', 400: '#c4a24a', 500: '#ad8b3a', 600: '#8f7130', 700: '#725a29', 800: '#5c4824', 900: '#4b3b20' },
        terracotta: { 50: '#fcf1f0', 100: '#f8dfdc', 200: '#f0bcb6', 300: '#e48b82', 400: '#d65a4e', 500: '#c0392b', 600: '#a32f23', 700: '#86271e', 800: '#6e211b', 900: '#5b1d18' },
      },
      fontFamily: {
        sans: ['"Inter Variable"', 'Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', '"Inter Variable"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(18,31,74,.06), 0 8px 24px -12px rgba(18,31,74,.18)',
        glow: '0 0 0 1px rgba(47,90,168,.35), 0 8px 30px -8px rgba(47,90,168,.45)',
      },
      borderRadius: { '4xl': '2rem' },
      keyframes: {
        'fade-up': { '0%': { opacity: 0, transform: 'translateY(8px)' }, '100%': { opacity: 1, transform: 'none' } },
        'pulse-dot': { '0%,100%': { opacity: 1 }, '50%': { opacity: .35 } },
      },
      animation: { 'fade-up': 'fade-up .35s ease-out both', 'pulse-dot': 'pulse-dot 1.6s ease-in-out infinite' },
    },
  },
  plugins: [],
};
