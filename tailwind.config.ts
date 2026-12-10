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
          DEFAULT: "#0A1330",
          900: "#0A1330",
          800: "#13204A",
          700: "#1D2F66",
          50: "#EEF1F7",
        },
        canvas: "#F5F7FA",
        surface: "#FFFFFF",
        ink: "#1F2937",
        muted: "#6B7280",
        line: "#D8DEE6",
        teal: {
          DEFAULT: "#0E7C86",
          hover: "#0B666E",
          light: "#E6F4F5",
        },
        success: {
          DEFAULT: "#2E7D32",
          light: "#EBF5EC",
        },
        warning: {
          DEFAULT: "#B7791F",
          light: "#FDF6E9",
        },
        danger: {
          DEFAULT: "#B42318",
          light: "#FCECEB",
        },
      },
      fontFamily: {
        serif: ["var(--font-serif)", "Georgia", "serif"],
        sans: ["var(--font-sans)", "system-ui", "-apple-system", "sans-serif"],
      },
      borderRadius: {
        DEFAULT: "6px",
        sm: "4px",
        md: "6px",
        lg: "6px",
      },
      spacing: {
        "1": "4px",
        "2": "8px",
        "3": "12px",
        "4": "16px",
        "5": "20px",
        "6": "24px",
        "8": "32px",
        "10": "40px",
        "12": "48px",
        "16": "64px",
        "20": "80px",
      },
      boxShadow: {
        subtle: "0 1px 2px 0 rgba(10, 19, 48, 0.05)",
      },
    },
  },
  plugins: [],
};

export default config;
