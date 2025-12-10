/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'bg-color': '#0f172a',
        'text-color': '#f8fafc',
        'primary-color': '#3b82f6',
        'primary-hover': '#2563eb',
        'secondary-bg': '#1e293b',
        'border-color': '#334155',
      }
    },
  },
  plugins: [],
}
