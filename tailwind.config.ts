import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      colors: {
        // Deep emerald — Taskze-inspired. Used for the primary brand surfaces
        // (sidebar logo, hero stat card, primary CTAs, active nav row).
        brand: {
          50:  "hsl(155 50% 96%)",
          100: "hsl(155 45% 90%)",
          200: "hsl(155 40% 80%)",
          300: "hsl(155 38% 64%)",
          400: "hsl(155 42% 44%)",
          500: "hsl(155 50% 32%)",
          600: "hsl(155 55% 26%)",
          700: "hsl(155 60% 20%)",
          800: "hsl(155 65% 15%)",
        },
      },
      boxShadow: {
        // Softer shadows so cards feel weightless on the cream background.
        card: "0 1px 2px 0 rgb(15 23 42 / 0.03), 0 1px 3px 0 rgb(15 23 42 / 0.04)",
        pop:  "0 8px 24px -8px rgb(15 23 42 / 0.10), 0 2px 4px -2px rgb(15 23 42 / 0.04)",
        ring: "0 0 0 4px rgb(255 255 255 / 0.6), 0 4px 16px -4px rgb(15 23 42 / 0.08)",
      },
      borderRadius: {
        lg: "12px",
        xl: "16px",
        "2xl": "20px",
        "3xl": "28px",
      },
    },
  },
  plugins: [],
};
export default config;
