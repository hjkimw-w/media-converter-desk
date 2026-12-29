import type { Metadata, Viewport } from "next";
import { PROJECT_AUTHOR, PROJECT_NAME } from "@/constants/project";
import { THEME_STORAGE_KEY } from "@/lib/theme";
// 자체 호스팅되므로 교차 출처 격리(COEP)에 걸리지 않고, 화면에 나온 글자 조각만 내려받습니다.
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "./globals.css";

export const metadata: Metadata = {
  title: PROJECT_NAME,
  description: "Browser-first image and video conversion MVP with future server processing stubs.",
  applicationName: PROJECT_NAME,
  authors: [{ name: PROJECT_AUTHOR }],
  creator: PROJECT_AUTHOR,
};

// cover여야 env(safe-area-inset-*)가 값을 가져, 하단 바가 홈 막대에 가리지 않습니다.
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

/**
 * 첫 페인트 전에 저장된 테마를 반영해 깜빡임을 막습니다.
 * 다크가 기본이므로 라이트일 때만 클래스를 붙입니다.
 */
const themeScript = `try{if(localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)})==="light")document.documentElement.classList.add("light")}catch(e){}`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
