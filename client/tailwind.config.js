/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        gov: {
          saffron: '#FF9933',
          navy: '#002B49',
          green: '#138808',
          blue: '#1A56DB',
          light: '#F8FAFC',
          card: '#FFFFFF',
          border: '#E2E8F0',
        },
      },
    },
  },
  plugins: [],
}

