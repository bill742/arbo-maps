import type { Config } from "tailwindcss";
import tailwindcssAnimate from "tailwindcss-animate";

export default {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: "class",
  plugins: [tailwindcssAnimate],
  theme: {
    extend: {
      screens: {
        lg: "976px",
        md: "768px",
        sm: "480px",
        xl: "1440px",
      },
    },
  },
} satisfies Config;
