/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
    "./standalone-preview.html"
  ],
  theme: {
    extend: {
      fontFamily: {
        quicksand: ['Quicksand', 'sans-serif'],
        fredoka: ['Fredoka', 'sans-serif'],
      },
      colors: {
        // Child-friendly soft pastel palette
        kidYellow: '#FEF08A',
        kidGreen: '#BBF7D0',
        kidCyan: '#A5F3FC',
        kidBlue: '#BAE6FD',
        kidIndigo: '#C7D2FE',
        kidPurple: '#E9D5FF',
        kidPink: '#FBCFE8',
        kidOrange: '#FED7AA',
      }
    },
  },
  plugins: [],
}
