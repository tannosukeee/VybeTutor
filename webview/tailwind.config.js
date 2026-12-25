// The theme colors are CSS variables. color-mix lets Tailwind apply opacity to
// them, which classes such as border-vybe-error/20 need.
const color = (name) =>
  `color-mix(in srgb, var(${name}) calc(<alpha-value> * 100%), transparent)`;

/** @type {import('tailwindcss').Config} */
export default {
  content: ["./src/**/*.{ts,tsx}", "./index.html"],
  theme: {
    extend: {
      colors: {
        vybe: {
          bg: color("--vybe-bg"),
          panel: color("--vybe-panel"),
          "panel-2": color("--vybe-panel-2"),
          card: color("--vybe-card"),
          "card-raised": color("--vybe-card-raised"),
          text: color("--vybe-text"),
          muted: color("--vybe-muted"),
          border: color("--vybe-border"),
          "border-muted": color("--vybe-border-muted"),
          // Cal Poly accents
          "poly-green": color("--vybe-poly-green"),
          "mustang-gold": color("--vybe-mustang-gold"),
          "stadium-gold": color("--vybe-stadium-gold"),
          "poly-canyon": color("--vybe-poly-canyon"),
          "farmers-green": color("--vybe-farmers-green"),
          "dexter-green": color("--vybe-dexter-green"),
          // Status
          success: color("--vybe-success"),
          "success-deep": color("--vybe-success-deep"),
          warning: color("--vybe-warning"),
          error: color("--vybe-error"),
          "error-bg": color("--vybe-error-bg"),
        },
      },
      fontFamily: {
        mono: "var(--vybe-mono)",
      },
    },
  },
  plugins: [],
};
