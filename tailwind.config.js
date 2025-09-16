/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Nunito', 'sans-serif'],
      },
      animation: {
        'pulse-glow': 'pulse-glow 2s ease-in-out infinite',
      },
      keyframes: {
        'pulse-glow': {
          '0%, 100%': {
            transform: 'scale(1)',
            filter: 'drop-shadow(0 0 3px rgba(251, 191, 36, 0.4))'
          },
          '50%': {
            transform: 'scale(1.05)',
            filter: 'drop-shadow(0 0 8px rgba(251, 191, 36, 0.8))'
          },
        },
      },
    },
  },
  plugins: [],
}
