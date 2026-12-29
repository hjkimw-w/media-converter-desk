export type Theme = "dark" | "light";

export const THEME_STORAGE_KEY = "media-convert-board:theme";
export const SYSTEM_LIGHT_QUERY = "(prefers-color-scheme: light)";

/** 직접 고른 테마가 있으면 그것을, 없으면 시스템 값을 씁니다. */
export function resolveTheme(storedTheme: Theme | undefined, isSystemLight: boolean): Theme {
  return storedTheme ?? (isSystemLight ? "light" : "dark");
}

/** 직접 고른 테마. 고른 적이 없으면 `undefined`이고, 이때는 시스템 값을 따릅니다. */
export function readStoredTheme(storage: Pick<Storage, "getItem">): Theme | undefined {
  try {
    const value = storage.getItem(THEME_STORAGE_KEY);

    return value === "light" || value === "dark" ? value : undefined;
  } catch {
    // ignore: 프라이빗 모드 등에서 storage 접근이 막혀도 시스템 값으로 동작해야 합니다.
    return undefined;
  }
}

/** `undefined`를 넘기면 고른 값을 지워 다시 시스템 값을 따르게 합니다. */
export function writeStoredTheme(storage: Pick<Storage, "setItem" | "removeItem">, theme: Theme | undefined): void {
  try {
    if (theme) {
      storage.setItem(THEME_STORAGE_KEY, theme);
    } else {
      storage.removeItem(THEME_STORAGE_KEY);
    }
  } catch {
    // ignore: 저장 실패는 테마 적용 자체를 막지 않습니다.
  }
}

/**
 * 라이트일 때만 클래스를 붙입니다. 다크 토큰이 :root에 있으므로
 * 클래스가 없는 상태가 곧 다크입니다.
 */
export function applyTheme(root: { classList: Pick<DOMTokenList, "toggle"> }, theme: Theme): void {
  root.classList.toggle("light", theme === "light");
}

/**
 * 첫 화면을 그리기 전에 `<head>`에서 바로 실행하는 코드입니다. 번들보다 먼저 돌아야 해서
 * 위 함수를 부르지 못하고 `resolveTheme`과 같은 판단을 문자열로 한 번 더 적습니다.
 */
export const THEME_INIT_SCRIPT = `(function(){var t;try{t=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)})}catch(e){}if(t==="light"||(t!=="dark"&&window.matchMedia&&matchMedia(${JSON.stringify(SYSTEM_LIGHT_QUERY)}).matches))document.documentElement.classList.add("light")})()`;
