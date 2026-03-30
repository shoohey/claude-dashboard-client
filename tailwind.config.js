/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/renderer/**/*.{ts,tsx,html}'],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#1e3a5f',
          light: '#2a4a73',
          dark: '#152d4a',
        },
        surface: {
          DEFAULT: '#f5f7fa',
          white: '#ffffff',
        },
        text: {
          primary: '#1a1a2e',
          secondary: '#4a5568',
        },
        border: {
          DEFAULT: '#e2e8f0',
        },
      },
    },
  },
  plugins: [],
};
