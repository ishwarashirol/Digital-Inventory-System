import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          950: "#040814",
          900: "#081023",
          850: "#0c1732",
          800: "#101e3f",
          700: "#172b59",
        },
        brand: {
          blue: "#3b82f6",
          cyan: "#38bdf8",
          indigo: "#6366f1",
        },
      },
      boxShadow: {
        glow: "0 0 30px rgba(59, 130, 246, 0.18)",
        card: "0 14px 40px rgba(2, 6, 23, 0.55)",
      },
    },
  },
  plugins: [],
};

export default config;
