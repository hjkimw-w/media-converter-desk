"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { MoonIcon, SunIcon } from "@/components/ui/icons";
import { applyTheme, readStoredTheme, writeStoredTheme, type Theme } from "@/lib/theme";

type ThemeToggleProps = {
  className?: string;
};

/**
 * 다크/라이트 전환 버튼.
 *
 * 서버 렌더 시점에는 저장값을 알 수 없어 기본값(다크)으로 그리고,
 * 마운트 후 실제 값으로 맞춥니다.
 */
export function ThemeToggle({ className }: ThemeToggleProps) {
  const [theme, setTheme] = useState<Theme>("dark");

  useEffect(() => {
    setTheme(readStoredTheme(window.localStorage));
  }, []);

  const toggle = () => {
    const next: Theme = theme === "dark" ? "light" : "dark";

    setTheme(next);
    applyTheme(document.documentElement, next);
    writeStoredTheme(window.localStorage, next);
  };

  const isDark = theme === "dark";

  return (
    <Button
      aria-label={isDark ? "라이트 모드로 전환" : "다크 모드로 전환"}
      aria-pressed={isDark}
      className={className}
      size="icon"
      title={isDark ? "라이트 모드로 전환" : "다크 모드로 전환"}
      type="button"
      variant="ghost"
      onClick={toggle}
    >
      {isDark ? <MoonIcon /> : <SunIcon />}
    </Button>
  );
}
