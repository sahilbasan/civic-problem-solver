/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: { DEFAULT: '#0F2942', 900: '#091B2C', 800: '#143556', 700: '#1B4472', 100: '#DCE7F2', 50: '#EEF3F8' },
        civic: { DEFAULT: '#1D4ED8', 600: '#2563EB', 50: '#EFF6FF', 100: '#DBEAFE' },
        resolved: { DEFAULT: '#059669', 50: '#ECFDF5' },
        pending: { DEFAULT: '#D97706', 50: '#FFFBEB' },
        critical: { DEFAULT: '#DC2626', 50: '#FEF2F2' },
        canvas: '#F8FAFC',
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Noto Sans Kannada', 'Noto Sans Devanagari', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        card: '0 1px 3px rgba(15, 41, 66, 0.04), 0 8px 24px -6px rgba(29, 78, 216, 0.07)',
        float: '0 10px 30px -5px rgba(15, 41, 66, 0.12)',
      },
    },
  },
  plugins: [],
};