/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // BizLink CRM base palettes
        ink: '#1f1f1f',
        cream: '#f6f7ed',
        paper: '#f4f4f4',
        white: '#ffffff',

        // Dynamic surface tokens
        'surface-primary': 'var(--surface-primary)',
        'surface-secondary': 'var(--surface-secondary)',
        'surface-sidebar': 'var(--surface-sidebar)',
        'surface-card': 'var(--surface-card)',
        'surface-hover': 'var(--surface-hover)',
        'border-subtle': 'var(--border-subtle)',
        'accent-primary': 'var(--accent-primary)',

        // Dynamic theme mappings
        app: 'var(--bg-app)',
        main: 'var(--bg-card)',
        sidebar: 'var(--bg-sidebar)',
        card: 'var(--bg-card)',
        'card-hover': 'var(--bg-hover)',
        'bg-hover': 'var(--bg-hover)',
        'right-panel': 'var(--bg-card)',
        
        // Borders
        'border-default': 'var(--border-default)',
        'border-light': 'var(--border-light)',
        
        // Text Colors
        'text-primary': 'var(--text-primary)',
        'text-secondary': 'var(--text-secondary)',
        'text-muted': 'var(--text-muted)',
        'text-white': 'var(--text-white)',
        
        // Brand/Accent
        brand: 'var(--accent)',
        'brand-light': 'var(--accent-light)',
        'brand-hover': 'var(--accent-hover)',

        // Priorities
        'priority-high': 'var(--priority-high)',
        'priority-high-text': 'var(--priority-high)',
        'priority-medium': 'var(--priority-medium)',
        'priority-medium-text': 'var(--priority-medium)',
        'priority-low': 'var(--priority-low)',
        'priority-low-text': 'var(--priority-low)',

        // Statuses
        'status-todo': 'var(--bg-secondary)',
        'status-todo-text': 'var(--text-secondary)',
        'status-inprogress': 'var(--accent-light)',
        'status-inprogress-text': 'var(--accent)',
        'status-review': 'var(--status-review)',
        'status-review-text': 'var(--status-review-text)',
        'status-done': 'var(--status-done)',
        'status-done-text': 'var(--status-done-text)',
      },
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        heading: ['Manrope', 'Inter', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      boxShadow: {
        card: '0 1px 3px rgba(0,0,0,0.08), 0 1px 2px rgba(0,0,0,0.04)',
        modal: '0 20px 60px rgba(0,0,0,0.15)',
        dropdown: '0 4px 16px rgba(0,0,0,0.10)',
      },
      fontSize: {
        xs: '11px',
        sm: '13px',
        base: '14px',
        md: '16px',
        lg: '20px',
        xl: '24px',
        '2xl': '30px',
      },
      fontWeight: {
        normal: '400',
        medium: '500',
        semibold: '600',
        bold: '700',
      }
    },
  },
  plugins: [],
}
