import type { Config } from "tailwindcss";

// The colours live in app/globals.css, once for day and once for night
export default {
  content: ["./app/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        page: "var(--page)",
        surface: "var(--surface)",
        line: "var(--line)",
        ink: "var(--ink)",
        muted: "var(--muted)",
        field: "var(--field)",
        "on-field": "var(--on-field)",
        "field-input": "var(--field-input)",
        accent: "var(--accent)",
        "on-accent": "var(--on-accent)",
        dock: "var(--dock)",
        "on-dock": "var(--on-dock)",
        lamp: "#FFCF24",
        night: "#1C1714",
        danger: "var(--danger)",
      },
      fontFamily: {
        sans: ["var(--font-body)", "Hiragino Sans", "Noto Sans JP", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "Hiragino Sans", "Noto Sans JP", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
} satisfies Config;
