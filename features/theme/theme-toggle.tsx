"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { MoonIcon, SunIcon } from "@/components/ui/icons";
import { SYSTEM_LIGHT_QUERY, applyTheme, readStoredTheme, resolveTheme, writeStoredTheme, type Theme } from "@/lib/theme";

type ThemeToggleProps = {
  className?: string;
};

/**
 * 다크/라이트 전환 버튼.
 *
 * 직접 고르기 전에는 시스템 값을 따르고, 시스템이 바뀌면 함께 바뀝니다.
 * 서버는 시스템 값도 저장값도 알 수 없어 다크로 그리고, 마운트 후 실제 값으로 맞춥니다.
 */
export function ThemeToggle({ className }: ThemeToggleProps) {
  const [theme, setTheme] = useState<Theme>("dark");

  useEffect(() => {
    const systemLight = window.matchMedia?.(SYSTEM_LIGHT_QUERY);
    const syncTheme = () => {
      const current = resolveTheme(readStoredTheme(window.localStorage), systemLight?.matches ?? false);

      setTheme(current);
      applyTheme(document.documentElement, current);
    };

    syncTheme();
    systemLight?.addEventListener("change", syncTheme);

    return () => systemLight?.removeEventListener("change", syncTheme);
  }, []);

  const toggle = () => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    const systemTheme = resolveTheme(undefined, window.matchMedia?.(SYSTEM_LIGHT_QUERY).matches ?? false);

    setTheme(next);
    applyTheme(document.documentElement, next);
    // 시스템과 같은 쪽을 고르면 저장하지 않아, 이후 시스템 변경을 다시 따라갑니다.
    writeStoredTheme(window.localStorage, next === systemTheme ? undefined : next);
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
