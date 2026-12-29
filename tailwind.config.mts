import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./features/**/*.{ts,tsx}",
    "./hooks/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
          soft: "hsl(var(--error-soft))",
          deep: "hsl(var(--error-deep))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        // 글자 계단 — ink(제목) → body(본문) → muted-foreground(보조) → faint(플레이스홀더)
        ink: "hsl(var(--ink))",
        body: "hsl(var(--body))",
        faint: "hsl(var(--faint))",
        // 의미색은 모두 DEFAULT(아이콘·글자) / soft(옅은 면) / deep(옅은 면 위 글자) 세 벌입니다.
        link: {
          DEFAULT: "hsl(var(--link))",
          deep: "hsl(var(--link-deep))",
          soft: "hsl(var(--link-soft))",
        },
        success: {
          DEFAULT: "hsl(var(--success))",
          deep: "hsl(var(--success-deep))",
          soft: "hsl(var(--success-soft))",
        },
        warning: {
          DEFAULT: "hsl(var(--warning))",
          soft: "hsl(var(--warning-soft))",
          deep: "hsl(var(--warning-deep))",
        },
      },
      fontFamily: {
        sans: ["Pretendard Variable", "Pretendard", "system-ui", "sans-serif"],
      },
      borderRadius: {
        // 안쪽으로 갈수록 작아집니다: 패널 lg → 행·카드 md → 버튼·입력 sm → 작은 조각 xs
        xs: "0.5rem",
        sm: "0.75rem",
        md: "1rem",
        lg: "1.5rem",
      },
      boxShadow: {
        // 화면 위로 떠 있는 것(시트·모달·고정 바)에만 씁니다. 패널은 면 색으로 구분합니다.
        floating: "0 -2px 24px rgb(0 0 0 / 0.12), 0 12px 40px rgb(0 0 0 / 0.18)",
      },
      transitionTimingFunction: {
        // 이 앱의 대표 곡선. lib/motion.ts의 MOTION_EASING과 같은 값이어야 합니다.
        soft: "cubic-bezier(0.22, 1, 0.36, 1)",
      },
      keyframes: {
        fade: { from: { opacity: "0" } },
        rise: { from: { opacity: "0", transform: "translateY(12px)" } },
        sheet: { from: { transform: "translateY(100%)" } },
        pop: { from: { opacity: "0", transform: "scale(0.6)" }, "60%": { transform: "scale(1.12)" } },
        shimmer: { from: { transform: "translateX(-100%)" }, to: { transform: "translateX(100%)" } },
        // 고양이는 대부분 가만히 있다가 한 번씩만 움직여, 작업하는 눈을 끌지 않습니다.
        blink: { "0%, 94%, 100%": { transform: "scaleY(1)" }, "97%": { transform: "scaleY(0.1)" } },
        tail: { "0%, 60%, 100%": { transform: "rotate(0)" }, "70%, 90%": { transform: "rotate(7deg)" }, "80%": { transform: "rotate(-4deg)" } },
      },
      animation: {
        fade: "fade 200ms ease-out",
        rise: "rise 240ms cubic-bezier(0.22, 1, 0.36, 1)",
        sheet: "sheet 300ms cubic-bezier(0.22, 1, 0.36, 1)",
        pop: "pop 300ms cubic-bezier(0.22, 1, 0.36, 1)",
        shimmer: "shimmer 1.6s ease-in-out infinite",
        blink: "blink 5s ease-in-out infinite",
        tail: "tail 7s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
