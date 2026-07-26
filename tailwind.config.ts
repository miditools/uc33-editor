import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Novation-Components-inspired dark palette
        base: {
          900: '#12121f',
          800: '#1a1a2e',
          700: '#20203a',
          600: '#2a2a45',
          500: '#353552',
        },
        accent: {
          DEFAULT: '#00d4ff',
          soft: '#00d4ff33',
          purple: '#7c3aed',
        },
      },
      fontFamily: {
        sans: [
          'Inter',
          'system-ui',
          '-apple-system',
          'Segoe UI',
          'Roboto',
          'sans-serif',
        ],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      boxShadow: {
        glow: '0 0 0 1px #00d4ff55, 0 0 16px #00d4ff33',
      },
    },
  },
  plugins: [],
} satisfies Config;
