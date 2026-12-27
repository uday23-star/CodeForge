/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'Consolas', 'monospace'],
      },
      colors: {
        surface: {
          950: '#070a10',
          900: '#0b0f17',
          850: '#111827',
          800: '#161e2e',
          700: '#1f293d',
        },
      },
    },
  },
  plugins: [],
};
