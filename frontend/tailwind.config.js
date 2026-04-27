/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Geist', 'sans-serif'],
        mono: ['Geist Mono', 'monospace'],
      },
      colors: {
        notion: {
          bg: '#ffffff',
          sidebar: '#f7f7f5',
          border: '#e9e9e7',
          text: '#1a1a1a',
          muted: '#9b9b9b',
          hover: '#f1f1ef',
          dark: '#0a0a0a',
        }
      },
      backdropBlur: {
        xs: '2px',
      }
    },
  },
  plugins: [],
}