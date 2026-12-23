/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        lavender: {
          50: '#F8F6FE',
          100: '#F1ECFD',
          200: '#E5DCFB',
          300: '#D0C1F7',
          400: '#B098F0',
          500: '#8A6BE8',
          600: '#6F4CE0',
          700: '#5A38C7',
          800: '#492EA2',
          900: '#37237B',
        },
        ink: {
          DEFAULT: '#1E1930',
          muted: '#6B6382',
          subtle: '#938BA8',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 4px 20px -4px rgba(111, 76, 224, 0.08), 0 1px 4px rgba(30, 25, 48, 0.04)',
        card: '0 8px 28px -8px rgba(111, 76, 224, 0.12), 0 2px 6px rgba(30, 25, 48, 0.04)',
        glow: '0 10px 30px -6px rgba(111, 76, 224, 0.35)',
      },
    },
  },
  plugins: [],
};
