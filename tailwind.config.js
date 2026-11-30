/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        taiga: {
          950: '#0D1F1C',
          900: '#16302B',
          800: '#1F423B',
          700: '#2A574E',
          100: '#E5EFEA',
          50: '#F2F7F4',
        },
        sea: {
          900: '#132836',
          800: '#1E3A4C',
          600: '#2E5A75',
          100: '#E7F0F5',
        },
        cedar: {
          500: '#C86D3B',
          600: '#B05A2B',
          300: '#E5B89B',
          100: '#F8EFE8',
        },
        sand: {
          50: '#FAF8F4',
          100: '#F3EFE6',
          200: '#E7DFD0',
        },
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"Manrope"', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
