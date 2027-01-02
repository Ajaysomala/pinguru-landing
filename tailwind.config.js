/** @type {import('tailwindcss').Config} */
/*
 * PinGuru "clear" design tokens (redesign/clear, stage A).
 * The palette lives as CSS variables in src/styles/base.css; the values
 * below mirror them for Tailwind utilities. Legacy token names
 * (primary/accent/canvas/surface/sidebar/chart/neon) are kept and remapped
 * to the clear palette so existing page markup keeps working while later
 * stages restyle each screen. Light only: darkMode stays class-based so
 * `dark:` variants can never trigger from the OS setting, and index.html
 * forces the light class before paint.
 */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: ['class', '[data-theme="dark"]'],
  theme: {
    extend: {
      fontSize: {
        /* Body is 17px and nothing goes below 15px. */
        '2xs': ['0.9375rem', { lineHeight: '1.35rem' }],
        xs:    ['0.9375rem', { lineHeight: '1.35rem' }],
        sm:    ['0.9375rem', { lineHeight: '1.45rem' }],
        base:  ['1.0625rem', { lineHeight: '1.6rem' }],
        lg:    ['1.1875rem', { lineHeight: '1.7rem' }],
        xl:    ['1.375rem', { lineHeight: '1.85rem' }],
        '2xl': ['1.625rem', { lineHeight: '2rem' }],
        '3xl': ['2rem', { lineHeight: '2.3rem' }],
        '4xl': ['2.5rem', { lineHeight: '2.75rem' }],
      },
      colors: {
        /* Clear tokens (mirror the CSS variables in base.css) */
        ink: {
          DEFAULT: '#0E1433',
          soft: '#434A6B',
        },
        brand: {
          DEFAULT: '#1F3FE0',
          dark: '#142A9C',
          tint: '#E9EEFF',
          mid: '#B9C7FF',
        },
        'grey-tint': '#F1F3FB',
        line: '#E3E7F4',
        control: '#747B99',
        live: {
          DEFAULT: '#0B6B4B',
          tint: '#DDF5EA',
        },
        'amber-tint': '#FFF1D6',
        'pink-tint': '#FFE9EF',
        error: {
          DEFAULT: '#B3261E',
          tint: '#FDECEA',
        },
        /* Legacy names remapped to the clear palette */
        neon: {
          violet: '#1F3FE0',
          purple: '#1F3FE0',
          pink:   '#142A9C',
          cyan:   '#1F3FE0',
          sky:    '#B9C7FF',
        },
        canvas:   'var(--canvas-1, #FFFFFF)',
        surface:  'var(--color-card, #FFFFFF)',
        primary: {
          DEFAULT: '#1F3FE0',
          hover:   '#142A9C',
          light:   '#E9EEFF',
        },
        accent: {
          DEFAULT: '#1F3FE0',
          hover:   '#142A9C',
          light:   '#E9EEFF',
        },
        sidebar:  'var(--color-sidebar, #FFFFFF)',
        success:  '#0B6B4B',
        danger:   '#B3261E',
        warning:  '#935F00',
        chart: {
          indigo: '#1F3FE0',
          teal:   '#B9C7FF',
          amber:  '#D98E04',
          pink:   '#D94F70',
        }
      },
      fontFamily: {
        sans:    ['Figtree', 'system-ui', 'sans-serif'],
        display: ['"Bricolage Grotesque"', 'Figtree', 'system-ui', 'sans-serif'],
        mono:    ['ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      spacing: {
        '4.5': '1.125rem',
      },
      borderRadius: {
        card: '28px',
        inner: '16px',
        xl:   '16px',
        '2xl':'24px',
        '3xl':'32px',
      },
      boxShadow: {
        /* Flat: tints and space separate things, not shadows. The modal
           keeps one soft shadow so the sheet reads above the page. */
        xs:   'none',
        '2xs': 'none',
        card:  'none',
        glass: 'none',
        'glass-light': 'none',
        modal: '0 16px 40px rgba(14, 20, 51, 0.16)',
        btn:   'none',
        glow:  'none',
        'glow-violet': 'none',
        'glow-pink':   'none',
        'glow-cyan':   'none',
      },
      backgroundImage: {
        /* Legacy names, now flat colour. */
        'neon-gradient': 'linear-gradient(#1F3FE0, #1F3FE0)',
        'neon-btn': 'linear-gradient(#1F3FE0, #1F3FE0)',
        aurora: 'none',
      },
      animation: {
        'slide-in':   'slideIn 0.25s ease-out',
        'fade-in':    'fadeIn 0.2s ease-out',
        'fade-up':    'fadeIn 0.2s ease-out both',
        'scale-in':   'fadeIn 0.2s ease-out both',
        'page-enter': 'fadeIn 0.2s ease-out both',
        'pulse-soft': 'pulseSoft 2s ease-in-out infinite',
        'aurora-drift': 'none',
        float:        'none',
        'float-slow': 'none',
        shimmer:      'skeletonPulse 1.6s ease-in-out infinite',
        'spin-slow':  'spin 2.4s linear infinite',
      },
      keyframes: {
        slideIn: {
          '0%':   { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(0)' },
        },
        fadeIn: {
          '0%':   { opacity: '0' },
          '100%': { opacity: '1' },
        },
        pulseSoft: {
          '0%, 100%': { opacity: '1' },
          '50%':      { opacity: '0.55' },
        },
        skeletonPulse: {
          '0%, 100%': { opacity: '1' },
          '50%':      { opacity: '0.55' },
        },
      }
    }
  },
  plugins: []
}
