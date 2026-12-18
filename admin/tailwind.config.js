import animate from 'tailwindcss-animate';

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{vue,js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#FFF1EA',
          100: '#FFE3D6',
          200: '#FFC9B2',
          300: '#FFAE8D',
          400: '#FF9A62',
          500: '#FF7A45',
          600: '#F2632B',
          700: '#CC4E1D',
        },
        ink: {
          900: '#1F2329',
          600: '#646A73',
          400: '#8F959E',
          300: '#BBBFC4',
        },
        line: '#EDEDED',
        page: '#F5F6F8',
      },
      borderRadius: {
        card: '12px',
      },
      boxShadow: {
        card: '0 2px 8px rgba(31,35,41,.06)',
      },
    },
  },
  plugins: [animate],
};
