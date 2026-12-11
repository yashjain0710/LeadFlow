/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: "#635BFF",
          dark: "#4F46E5",
          50: "#F4F3FF",
          100: "#EBE9FE",
          600: "#635BFF",
          700: "#4F46E5",
        },
        ink: {
          DEFAULT: "#171923",
          muted: "#71778A",
        },
        surface: {
          DEFAULT: "#FFFFFF",
          bg: "#F7F8FC",
          border: "#E8EAF1",
        },
        success: "#16A36A",
        warning: "#E9A23B",
        danger: "#E05252",
      },
      fontFamily: {
        sans: ["var(--font-geist-sans)", "Inter", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(23, 25, 35, 0.04), 0 0 0 1px rgba(232, 234, 241, 0.8)",
        popover: "0 8px 24px rgba(23, 25, 35, 0.08), 0 0 0 1px rgba(232, 234, 241, 0.8)",
      },
      borderRadius: {
        xl: "12px",
      },
    },
  },
  plugins: [],
};
