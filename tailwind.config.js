/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: '#020c08', 2: '#061510', 3: '#0c2217', 4: '#112d1f' },
        mint: { DEFAULT: '#10d996', dim: 'rgba(16,217,150,0.08)' },
        sky: '#38b6ff',
        amber: '#ffb938',
        rose: '#ff4f7b',
        violet: '#9b7eff',
        sage: '#4ade80',
        sub: '#5d9476',
        muted: '#2f5c3f',
      },
      fontFamily: {
        display: ['Syne', 'sans-serif'],
        sans: ['"Plus Jakarta Sans"', 'sans-serif'],
      },
      borderColor: {
        mint: { DEFAULT: 'rgba(16,217,150,0.24)', dim: 'rgba(16,217,150,0.1)' },
      },
    },
  },
  plugins: [],
};
