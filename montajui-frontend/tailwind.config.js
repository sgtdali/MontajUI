/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './public/index.html',
    './src/**/*.{js,jsx,ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        accent: {
      DEFAULT: '#e9ebef', // örnek: açık gri
      foreground: '#0f172a', // örnek: koyu lacivert metin
        },
        inventory: {
          bg: '#f4f4f6',
          panel: '#ffffff',
          primary: '#111111',
          text: {
            main: '#13141a',
            muted: '#70737f',
            soft: '#9a9dad',
          },
          border: {
            subtle: '#e0e0e3',
            strong: '#d0d0d5',
          },
        },
      },
      borderRadius: {
        'inventory-lg': '16px',
        'inventory-md': '12px',
        'inventory-pill': '999px',
      },
      boxShadow: {
        inventory: '0 8px 24px rgba(15, 20, 35, 0.06)',
      },
      fontFamily: {
        inventory: [
          'system-ui',
          '-apple-system',
          'BlinkMacSystemFont',
          '"SF Pro Text"',
          '"Segoe UI"',
          'sans-serif',
        ],
      },
    },
  },
  plugins: [],
}
