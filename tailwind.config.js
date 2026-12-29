/** @type {import('tailwindcss').Config} */
/*
 * PinGuru glass-neon design tokens (see pinguru-redesign-spec.md).
 * Legacy token names (primary/accent/canvas/surface/sidebar/chart) are kept
 * and remapped to the neon palette so existing page markup keeps working;
 * new code should prefer the neon/glass tokens or the shared classes in
 * src/styles/base.css (.glass, .neon-btn, .chip, ...).
 */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: ['class', '[data-theme="dark"]'],
  theme: {
    extend: {
      fontSize: {
        '2xs': ['0.75rem', { lineHeight: '1.05rem' }],
        xs:    ['0.8125rem', { lineHeight: '1.25rem' }],
        sm:    ['0.9375rem', { lineHeight: '1.4rem' }],
        base:  ['1.025rem', { lineHeight: '1.6rem' }],
        lg:    ['1.15rem', { lineHeight: '1.75rem' }],
        xl:    ['1.3rem', { lineHeight: '1.85rem' }],
        '2xl': ['1.6rem', { lineHeight: '2.1rem' }],
        '3xl': ['2rem', { lineHeight: '2.4rem' }],
        '4xl': ['2.5rem', { lineHeight: '2.8rem' }],
      },
      colors: {
        neon: {
          violet: '#7C3AED',
          purple: '#8B5CF6',
          pink:   '#EC4899',
          cyan:   '#06B6D4',
          sky:    '#22D3EE',
        },
        canvas:   'var(--canvas-1, #05060F)',
        surface:  'var(--color-card, #0D0F24)',
        primary: {
          DEFAULT: '#7C3AED',
          hover:   '#6D28D9',
          light:   'rgba(124, 58, 237, 0.16)',
        },
        accent: {
          DEFAULT: '#06B6D4',
          hover:   '#0891B2',
          light:   'rgba(6, 182, 212, 0.15)',
        },
        sidebar:  'var(--color-sidebar, #07081A)',
        success:  '#34D399',
        danger:   '#FB7185',
        warning:  '#FBBF24',
        chart: {
          indigo: '#8B5CF6',
          teal:   '#22D3EE',
          amber:  '#FBBF24',
          pink:   '#EC4899',
        }
      },
      fontFamily: {
        sans:    ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
        display: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
        mono:    ['JetBrains Mono', 'monospace'],
      },
      spacing: {
        '4.5': '1.125rem',
      },
      borderRadius: {
        card: '24px',
        inner: '16px',
        xl:   '18px',
        '2xl':'24px',
      },
      boxShadow: {
        xs:   '0 1px 2px rgba(2, 4, 20, 0.18)',
        '2xs': '0 1px 1px rgba(2, 4, 20, 0.14)',
        card:  '0 24px 60px rgba(2, 4, 20, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.10)',
        glass: '0 24px 60px rgba(2, 4, 20, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.12)',
        'glass-light': '0 24px 50px rgba(90, 70, 220, 0.16), inset 0 1px 0 rgba(255, 255, 255, 0.8)',
        modal: '0 32px 80px rgba(2, 4, 20, 0.65), 0 0 0 1px rgba(255, 255, 255, 0.10)',
        btn:   '0 10px 30px rgba(124, 58, 237, 0.45), 0 4px 14px rgba(236, 72, 153, 0.30)',
        glow:  '0 0 24px rgba(6, 182, 212, 0.35)',
        'glow-violet': '0 0 32px rgba(124, 58, 237, 0.45)',
        'glow-pink':   '0 0 32px rgba(236, 72, 153, 0.40)',
        'glow-cyan':   '0 0 32px rgba(34, 211, 238, 0.40)',
      },
      backgroundImage: {
        'neon-gradient': 'linear-gradient(120deg, #7C3AED 0%, #EC4899 52%, #06B6D4 100%)',
        'neon-btn': 'linear-gradient(120deg, #6D28D9 0%, #DB2777 55%, #0E7490 115%)',
        aurora: 'radial-gradient(60% 50% at 12% 0%, rgba(124,58,237,0.35), transparent 70%), radial-gradient(50% 45% at 92% 12%, rgba(236,72,153,0.28), transparent 70%), radial-gradient(55% 50% at 50% 108%, rgba(6,182,212,0.26), transparent 70%)',
      },
      animation: {
        'slide-in':   'slideIn 0.25s ease-out',
        'fade-in':    'fadeIn 0.2s ease-out',
        'fade-up':    'fadeUp 0.35s cubic-bezier(0.22, 1, 0.36, 1) both',
        'scale-in':   'scaleIn 0.22s cubic-bezier(0.22, 1, 0.36, 1) both',
        'page-enter': 'pageEnter 0.32s cubic-bezier(0.22, 1, 0.36, 1) both',
        'pulse-soft': 'pulseSoft 2s ease-in-out infinite',
        'aurora-drift': 'auroraDrift 26s ease-in-out infinite alternate',
        float:        'floatY 6s ease-in-out infinite',
        'float-slow': 'floatY 9s ease-in-out infinite',
        shimmer:      'shimmer 1.6s linear infinite',
        'spin-slow':  'spin 2.4s linear infinite',
      },
      keyframes: {
        slideIn: {
          '0%':   { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(0)' },
        },
        fadeIn: {
          '0%':   { opacity: '0', transform: 'translateY(4px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        fadeUp: {
          '0%':   { opacity: '0', transform: 'translateY(14px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        scaleIn: {
          '0%':   { opacity: '0', transform: 'scale(0.95) translateY(8px)' },
          '100%': { opacity: '1', transform: 'scale(1) translateY(0)' },
        },
        pageEnter: {
          '0%':   { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        pulseSoft: {
          '0%, 100%': { opacity: '1' },
          '50%':      { opacity: '0.6' },
        },
        auroraDrift: {
          '0%':   { transform: 'translate3d(-2%, -1%, 0) scale(1)', opacity: '0.9' },
          '50%':  { transform: 'translate3d(2%, 2%, 0) scale(1.06)', opacity: '1' },
          '100%': { transform: 'translate3d(1%, -2%, 0) scale(1.03)', opacity: '0.92' },
        },
        floatY: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%':      { transform: 'translateY(-10px)' },
        },
        shimmer: {
          '0%':   { backgroundPosition: '-200% center' },
          '100%': { backgroundPosition: '200% center' },
        },
      }
    }
  },
  plugins: []
}
