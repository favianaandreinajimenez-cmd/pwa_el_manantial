module.exports = {
  content: ["./public/**/*.{html,js}"],
  theme: {
    extend: {
      // Traslada aquí los colores, fuentes y demás valores
      // personalizados que ahora están en las páginas HTML.
    },
  },
  plugins: [
    require("@tailwindcss/forms"),
    require("@tailwindcss/container-queries"),
  ],
};
