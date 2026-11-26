/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        base: "#08090c",
        panel: "#0e1016",
        panel2: "#13161f",
        line: "#1e2330",
        ink: "#e6e8ee",
        muted: "#8a90a2",
        accent: "#6d8bff",
        accent2: "#9b6dff",
        good: "#3ddc97",
        warn: "#f5b759",
        bad: "#ff6b6b",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      boxShadow: {
        glow: "0 0 0 1px rgba(109,139,255,0.15), 0 8px 40px -12px rgba(109,139,255,0.35)",
      },
      keyframes: {
        pulse2: { "0%,100%": { opacity: "1" }, "50%": { opacity: "0.35" } },
        slidein: { from: { opacity: "0", transform: "translateY(6px)" }, to: { opacity: "1", transform: "none" } },
      },
      animation: {
        pulse2: "pulse2 1.4s ease-in-out infinite",
        slidein: "slidein 0.25s ease-out",
      },
    },
  },
  plugins: [],
};