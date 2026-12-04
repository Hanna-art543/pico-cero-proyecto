/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        unsa: { guinda: '#781D32', oscuro: '#4A0E1C', dorado: '#C59B27' }
      }
    },
  },
  plugins: [],
}