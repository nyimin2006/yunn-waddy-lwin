export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        display: ['Cormorant Garamond', 'Georgia', 'serif'],
        serif: ['Cormorant Garamond', 'Georgia', 'serif'],
        sans: ['Plus Jakarta Sans', 'Noto Sans Myanmar', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        myanmar: ['Noto Sans Myanmar', 'Plus Jakarta Sans', 'sans-serif'],
        hand: ['Caveat', 'Cormorant Garamond', 'cursive'],
      },
    },
  },
  plugins: [],
};
