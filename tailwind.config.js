/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './src/renderer/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: '#06080f',
        glass: 'rgba(14, 18, 30, 0.62)',
        accent: {
          cyan: '#22d3ee',
          violet: '#a855f7',
          emerald: '#10b981',
          amber: '#f59e0b',
        },
      },
      fontFamily: {
        sans: ['"Segoe UI Variable"', '"Segoe UI"', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['"Cascadia Code"', 'Consolas', 'monospace'],
      },
      boxShadow: {
        glow: '0 0 32px -6px var(--accent-glow, rgba(34, 211, 238, 0.35))',
        glass: '0 16px 40px rgba(0, 0, 0, 0.45)',
      },
    },
  },
  plugins: [],
};
