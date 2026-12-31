import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './lib/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: { DEFAULT: 'rgb(var(--paper-rgb) / <alpha-value>)', muted: 'rgb(var(--paper-muted-rgb) / <alpha-value>)' },
        ink: 'rgb(var(--ink-rgb) / <alpha-value>)',
        stone: 'rgb(var(--stone-rgb) / <alpha-value>)',
        hairline: 'rgb(var(--hairline-rgb) / <alpha-value>)',
        forest: 'rgb(var(--forest-rgb) / <alpha-value>)',
        sage: 'rgb(var(--sage-rgb) / <alpha-value>)',
        terracotta: 'rgb(var(--terracotta-rgb) / <alpha-value>)',
        success: 'rgb(var(--success-rgb) / <alpha-value>)',
        warning: 'rgb(var(--warning-rgb) / <alpha-value>)',
        error: 'rgb(var(--error-rgb) / <alpha-value>)',
        indigo: 'rgb(var(--indigo-rgb) / <alpha-value>)',
        violet: 'rgb(var(--violet-rgb) / <alpha-value>)',
        cyan: 'rgb(var(--cyan-rgb) / <alpha-value>)',
        emerald: 'rgb(var(--emerald-rgb) / <alpha-value>)',
        amber: 'rgb(var(--amber-rgb) / <alpha-value>)',
        rose: 'rgb(var(--rose-rgb) / <alpha-value>)',
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'ui-sans-serif', 'system-ui'],
        display: ['var(--font-display)', 'ui-sans-serif', 'system-ui'],
        serif: ['var(--font-display)', 'ui-sans-serif', 'system-ui'],
      },
      borderRadius: { card: '1.5rem', '4xl': '2rem' },
      boxShadow: {
        card: '0 22px 52px -30px rgba(67, 56, 202, 0.26), 0 3px 10px rgba(30, 41, 90, 0.07)',
        glow: '0 0 48px -16px rgba(99, 102, 241, 0.55)',
      },
      keyframes: {
        'blob-drift': {
          '0%, 100%': { transform: 'translate3d(0, 0, 0) scale(1)' },
          '50%': { transform: 'translate3d(4%, -5%, 0) scale(1.08)' },
        },
        'soft-pulse': { '0%, 100%': { opacity: '0.6' }, '50%': { opacity: '1' } },
      },
      animation: {
        'blob-drift': 'blob-drift 22s ease-in-out infinite',
        'soft-pulse': 'soft-pulse 3s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};

export default config;
