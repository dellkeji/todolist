/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{vue,js,ts,jsx,tsx}"
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#409EFF',
          light: '#66B1FF',
          dark: '#3A8EE6'
        },
        success: '#67C23A',
        danger: '#F56C6C',
        warning: '#E6A23C',
        bg: {
          DEFAULT: '#F5F7FA',
          card: '#FFFFFF',
          // 暗色模式 - 增强对比度
          dark: '#121212',
          'dark-card': '#1E1E1E'
        },
        text: {
          primary: '#303133',
          regular: '#606266',
          secondary: '#909399',
          // 暗色模式 - 增强对比度
          'dark-primary': '#F5F5F5',
          'dark-regular': '#D4D4D4',
          'dark-secondary': '#A0A0A0'
        },
        border: {
          DEFAULT: '#EBEEF5',
          dark: '#3D3D3D'
        }
      },
      fontFamily: {
        sans: ['PingFang SC', 'Microsoft YaHei', 'sans-serif']
      },
      animation: {
        'fade-in': 'fadeIn 0.3s ease-in-out',
        'slide-up': 'slideUp 0.3s ease-out',
        'scale-in': 'scaleIn 0.2s ease-out'
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' }
        },
        slideUp: {
          '0%': { transform: 'translateY(10px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' }
        },
        scaleIn: {
          '0%': { transform: 'scale(0.95)', opacity: '0' },
          '100%': { transform: 'scale(1)', opacity: '1' }
        }
      }
    }
  },
  plugins: []
}
