import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { THEME_INIT_SCRIPT, THEME_STORAGE_KEY, applyTheme, readStoredTheme, resolveTheme, writeStoredTheme } from "./theme";

function mockSystemTheme(prefersLight: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: prefersLight && query.includes("light") }));
}

describe("resolveTheme", () => {
  it("직접 고른 테마가 없으면 시스템 값을 따라야 한다", () => {
    expect(resolveTheme(undefined, true)).toBe("light");
    expect(resolveTheme(undefined, false)).toBe("dark");
  });

  it("직접 고른 테마가 있으면 시스템 값보다 먼저 써야 한다", () => {
    expect(resolveTheme("dark", true)).toBe("dark");
    expect(resolveTheme("light", false)).toBe("light");
  });
});

describe("readStoredTheme", () => {
  it("직접 고른 테마를 읽어야 한다", () => {
    expect(readStoredTheme({ getItem: () => "light" })).toBe("light");
  });

  it("저장값이 없거나 알 수 없으면 고른 적이 없는 것으로 봐야 한다", () => {
    expect(readStoredTheme({ getItem: () => null })).toBeUndefined();
    expect(readStoredTheme({ getItem: () => "sepia" })).toBeUndefined();
  });

  it("storage 접근이 막혀도 예외 없이 고른 적이 없는 것으로 봐야 한다", () => {
    const storage = {
      getItem: () => {
        throw new Error("blocked");
      },
    };

    expect(readStoredTheme(storage)).toBeUndefined();
  });
});

describe("writeStoredTheme", () => {
  it("선택한 테마를 저장해야 한다", () => {
    const setItem = vi.fn();

    writeStoredTheme({ setItem, removeItem: vi.fn() }, "light");

    expect(setItem).toHaveBeenCalledWith("media-convert-board:theme", "light");
  });

  it("시스템 값으로 돌아가면 저장값을 지워야 한다", () => {
    const removeItem = vi.fn();

    writeStoredTheme({ setItem: vi.fn(), removeItem }, undefined);

    expect(removeItem).toHaveBeenCalledWith("media-convert-board:theme");
  });

  it("저장이 실패해도 예외를 밖으로 던지지 않아야 한다", () => {
    const setItem = vi.fn(() => {
      throw new Error("quota");
    });

    expect(() => writeStoredTheme({ setItem, removeItem: vi.fn() }, "dark")).not.toThrow();
  });
});

describe("applyTheme", () => {
  it("라이트일 때만 light 클래스를 붙여야 한다", () => {
    const toggle = vi.fn();

    applyTheme({ classList: { toggle } }, "light");
    expect(toggle).toHaveBeenCalledWith("light", true);

    applyTheme({ classList: { toggle } }, "dark");
    expect(toggle).toHaveBeenLastCalledWith("light", false);
  });
});

describe("THEME_INIT_SCRIPT", () => {
  const isLightAfterScript = () => {
    document.documentElement.className = "";
    new Function(THEME_INIT_SCRIPT)();
    return document.documentElement.classList.contains("light");
  };

  beforeEach(() => localStorage.clear());
  afterEach(() => {
    vi.unstubAllGlobals();
    document.documentElement.className = "";
  });

  it("첫 화면을 그리기 전에 시스템 값을 반영해야 한다", () => {
    mockSystemTheme(true);
    expect(isLightAfterScript()).toBe(true);

    mockSystemTheme(false);
    expect(isLightAfterScript()).toBe(false);
  });

  it("직접 고른 테마가 시스템 값과 달라도 고른 쪽을 반영해야 한다", () => {
    mockSystemTheme(true);
    localStorage.setItem(THEME_STORAGE_KEY, "dark");

    expect(isLightAfterScript()).toBe(false);
  });

  it("저장소를 읽을 수 없어도 시스템 값을 반영해야 한다", () => {
    mockSystemTheme(true);
    vi.stubGlobal("localStorage", {
      getItem: () => {
        throw new Error("blocked");
      },
    });

    expect(isLightAfterScript()).toBe(true);
  });
});
