import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ThemeToggle } from "./theme-toggle";
import { THEME_STORAGE_KEY } from "@/lib/theme";

describe("ThemeToggle", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove("light");
  });

  it("저장값이 없으면 다크 상태로 그려야 한다", () => {
    render(<ThemeToggle />);

    expect(screen.getByRole("button", { name: "라이트 모드로 전환" })).toHaveAttribute("aria-pressed", "true");
  });

  it("저장된 라이트 테마를 복원해야 한다", () => {
    localStorage.setItem(THEME_STORAGE_KEY, "light");

    render(<ThemeToggle />);

    expect(screen.getByRole("button", { name: "다크 모드로 전환" })).toHaveAttribute("aria-pressed", "false");
  });

  it("클릭하면 라이트로 전환하고 클래스와 저장값을 갱신해야 한다", () => {
    render(<ThemeToggle />);

    fireEvent.click(screen.getByRole("button", { name: "라이트 모드로 전환" }));

    expect(document.documentElement.classList.contains("light")).toBe(true);
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("light");
    expect(screen.getByRole("button", { name: "다크 모드로 전환" })).toBeInTheDocument();
  });

  it("다시 클릭하면 다크로 되돌아가야 한다", () => {
    render(<ThemeToggle />);

    fireEvent.click(screen.getByRole("button", { name: "라이트 모드로 전환" }));
    fireEvent.click(screen.getByRole("button", { name: "다크 모드로 전환" }));

    expect(document.documentElement.classList.contains("light")).toBe(false);
    // 시스템 값(여기서는 다크)으로 돌아왔으므로 다시 시스템을 따릅니다.
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();
  });
});

describe("ThemeToggle - 시스템 테마", () => {
  let changeSystemTheme: (isLight: boolean) => void;

  beforeEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove("light");
    let isLight = true;
    const listeners = new Set<() => void>();

    vi.stubGlobal("matchMedia", () => ({
      get matches() {
        return isLight;
      },
      addEventListener: (_: string, listener: () => void) => listeners.add(listener),
      removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
    }));
    changeSystemTheme = (next) => {
      isLight = next;
      act(() => listeners.forEach((listener) => listener()));
    };
  });

  afterEach(() => vi.unstubAllGlobals());

  it("고른 적이 없으면 시스템 값으로 시작하고 시스템이 바뀌면 따라가야 한다", () => {
    render(<ThemeToggle />);
    expect(document.documentElement).toHaveClass("light");

    changeSystemTheme(false);

    expect(document.documentElement).not.toHaveClass("light");
    expect(screen.getByRole("button", { name: "라이트 모드로 전환" })).toBeInTheDocument();
  });

  it("직접 고른 뒤에는 시스템이 바뀌어도 고른 테마를 지켜야 한다", () => {
    localStorage.setItem(THEME_STORAGE_KEY, "light");
    render(<ThemeToggle />);

    changeSystemTheme(false);

    expect(document.documentElement).toHaveClass("light");
  });
});
