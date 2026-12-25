/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        stage: {
          bg: '#0b0e17',
          panel: '#121727',
          card: '#181f33',
          elevated: '#1f2842',
          border: '#2c385b'
        },
        kor: {
          cyan: '#22d3ee',
          pink: '#f472b6',
          gold: '#fbbf24',
          violet: '#a78bfa'
        }
      },
      fontFamily: {
        sans: ['"Pretendard Variable"', 'Pretendard', '"Noto Sans KR"', 'system-ui', 'sans-serif'],
        display: ['"Black Han Sans"', '"Pretendard Variable"', 'sans-serif']
      },
      keyframes: {
        pickFlash: {
          '0%': { opacity: '0', transform: 'scale(0.86) translateY(14px)' },
          '15%': { opacity: '1', transform: 'scale(1.03) translateY(0)' },
          '82%': { opacity: '1', transform: 'scale(1) translateY(0)' },
          '100%': { opacity: '0', transform: 'scale(0.96) translateY(-10px)' }
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' }
        },
        pulseGlow: {
          '0%, 100%': { boxShadow: '0 0 0 0 rgba(34, 211, 238, 0.45)' },
          '50%': { boxShadow: '0 0 24px 4px rgba(34, 211, 238, 0.25)' }
        }
      },
      animation: {
        'pick-flash': 'pickFlash 2.2s cubic-bezier(0.22, 1, 0.36, 1) forwards',
        shimmer: 'shimmer 2.4s linear infinite',
        'pulse-glow': 'pulseGlow 2s ease-in-out infinite'
      }
    }
  },
  plugins: []
};
