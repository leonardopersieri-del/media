/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        notte: { 50: '#eef2fa', 100: '#d9e1f2', 200: '#b3c2e3', 300: '#7f97c9', 400: '#4d6aa8', 500: '#2d4a87', 600: '#1e3669', 700: '#152852', 800: '#0e1c3c', 900: '#0a1430', 950: '#060c1f' },
        elettrico: { 50: '#e8f7ff', 100: '#c9edff', 200: '#93dbff', 300: '#55c4ff', 400: '#1fa8ff', 500: '#008cf0', 600: '#006fcc', 700: '#0058a5', 800: '#064b88', 900: '#0b3f70' },
        oro: { 50: '#fbf7ec', 100: '#f5ebcc', 200: '#ead595', 300: '#ddb95a', 400: '#d1a033', 500: '#b8862a', 600: '#966822', 700: '#764f20', 800: '#62411f', 900: '#53371e' },
        terracotta: { 50: '#fcf4f1', 100: '#f8e5dd', 200: '#f0c7b7', 300: '#e5a187', 400: '#d77657', 500: '#c45a3a', 600: '#a8462d', 700: '#8b3927', 800: '#723226', 900: '#5f2d24' },
      },
      fontFamily: {
        sans: ['"Inter Variable"', 'Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', '"Inter Variable"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(10,20,48,.06), 0 8px 24px -12px rgba(10,20,48,.18)',
        glow: '0 0 0 1px rgba(31,168,255,.35), 0 8px 30px -8px rgba(31,168,255,.45)',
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
