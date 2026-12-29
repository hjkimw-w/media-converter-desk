import type { Metadata, Viewport } from "next";
import { PROJECT_AUTHOR, PROJECT_NAME } from "@/constants/project";
import { RESTORE_INIT_SCRIPT } from "@/lib/media/restore-script";
import { PANEL_WIDTH_INIT_SCRIPT } from "@/lib/media/panel-layout";
import { THEME_INIT_SCRIPT } from "@/lib/theme";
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

const PRE_PAINT_SCRIPT = [THEME_INIT_SCRIPT, PANEL_WIDTH_INIT_SCRIPT, RESTORE_INIT_SCRIPT].join(";");

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko" suppressHydrationWarning>
      <head>
        {/* 첫 페인트 전에 테마·목록 너비·되살릴 파일 유무를 정해 깜빡임과 움직임을 막습니다. */}
        <script dangerouslySetInnerHTML={{ __html: PRE_PAINT_SCRIPT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
