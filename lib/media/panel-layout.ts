export const MIN_LEFT_PANEL_WIDTH = 440;
export const MAX_LEFT_PANEL_WIDTH = 640;
export const DEFAULT_LEFT_PANEL_WIDTH = MAX_LEFT_PANEL_WIDTH;
export const LEFT_PANEL_WIDTH_STORAGE_KEY = "media-convert-left-panel-width";
export const INSPECTOR_OPEN_STORAGE_KEY = "media-convert-inspector-open";

export function clampLeftPanelWidth(width?: number) {
  if (!Number.isFinite(width)) {
    return DEFAULT_LEFT_PANEL_WIDTH;
  }

  return Math.min(MAX_LEFT_PANEL_WIDTH, Math.max(MIN_LEFT_PANEL_WIDTH, Math.round(width as number)));
}

export function readStoredLeftPanelWidth(storage: Storage) {
  const value = storage.getItem(LEFT_PANEL_WIDTH_STORAGE_KEY);

  // Number(null)은 0이라 그대로 넘기면 기본 폭이 아니라 최솟값이 됩니다.
  return clampLeftPanelWidth(value === null ? undefined : Number(value));
}

export function writeStoredLeftPanelWidth(storage: Storage, width: number) {
  storage.setItem(LEFT_PANEL_WIDTH_STORAGE_KEY, String(clampLeftPanelWidth(width)));
}

/**
 * 첫 화면을 그리기 전에 저장된 폭을 적용합니다. 화면이 뜬 뒤에 적용하면 새로고침할 때마다
 * 패널이 기본 폭에서 저장된 폭으로 움직입니다. 번들보다 먼저 돌아야 해서 `clampLeftPanelWidth`를 한 번 더 적습니다.
 */
export const PANEL_WIDTH_INIT_SCRIPT = `(function(){try{var w=Number(localStorage.getItem(${JSON.stringify(LEFT_PANEL_WIDTH_STORAGE_KEY)}));if(w>0)document.documentElement.style.setProperty("--source-panel-width",Math.min(${MAX_LEFT_PANEL_WIDTH},Math.max(${MIN_LEFT_PANEL_WIDTH},Math.round(w)))+"px")}catch(e){}})()`;

export function readStoredInspectorOpen(storage: Storage) {
  return storage.getItem(INSPECTOR_OPEN_STORAGE_KEY) === "true";
}

export function writeStoredInspectorOpen(storage: Storage, isOpen: boolean) {
  storage.setItem(INSPECTOR_OPEN_STORAGE_KEY, String(isOpen));
}
