/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        serif: ['"Instrument Serif"', 'Georgia', 'serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      colors: {
        obsidian: {
          950: '#07090D',
          900: '#0B0E14',
          850: '#10141C',
          800: '#151A24',
          700: '#1F2633',
          600: '#2E3748',
        },
        paper: {
          50: '#FDFCFA',
          100: '#F7F4EE',
          200: '#EDE7DC',
          300: '#DFD6C7',
          400: '#C4B8A3',
        },
        canvas: 'rgb(var(--canvas-rgb) / <alpha-value>)',
        surface: {
          DEFAULT: 'rgb(var(--surface-rgb) / <alpha-value>)',
          muted: 'rgb(var(--surface-muted-rgb) / <alpha-value>)',
        },
        gold: {
          300: '#F2D68A',
          400: '#E5BC5E',
          500: '#CFA03B',
          600: '#A97E24',
        },
      },
      animation: {
        'aurora-slow': 'aurora 18s ease-in-out infinite alternate',
        'pulse-soft': 'pulseSoft 4s ease-in-out infinite',
        'shimmer': 'shimmer 2.6s linear infinite',
      },
      keyframes: {
        aurora: {
          '0%': { transform: 'translate(0%, 0%) scale(1)' },
          '50%': { transform: 'translate(4%, -3%) scale(1.06)' },
          '100%': { transform: 'translate(-3%, 4%) scale(0.98)' },
        },
        pulseSoft: {
          '0%, 100%': { opacity: '0.55' },
          '50%': { opacity: '0.9' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
    },
  },
  plugins: [],
};
