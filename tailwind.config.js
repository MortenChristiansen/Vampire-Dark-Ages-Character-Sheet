/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        eagle: ["\"Eagle Lake\"", "ui-serif", "Georgia", "serif"],
        fleur: [
          "\"Fleur De Leah\"",
          "ui-serif",
          "Georgia",
          "Times New Roman",
          "serif",
        ],
      },
    },
  },
  plugins: [],
};
