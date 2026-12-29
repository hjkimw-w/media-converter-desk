export const MIN_PREVIEW_ZOOM = 50;
export const MAX_PREVIEW_ZOOM = 1000;
/** -, + 버튼의 한 걸음. 미세 조정용입니다. */
export const PREVIEW_ZOOM_STEP = 10;
/** 큰 조정 버튼의 한 걸음. 100%p씩 움직입니다. */
export const PREVIEW_ZOOM_LARGE_STEP = 100;

export function clampZoom(value: number): number {
  if (!Number.isFinite(value)) {
    return MIN_PREVIEW_ZOOM;
  }

  return Math.min(MAX_PREVIEW_ZOOM, Math.max(MIN_PREVIEW_ZOOM, Math.round(value)));
}

/** -, + 버튼: 고정 폭으로 한 단계씩 움직입니다. */
export function stepZoom(current: number, direction: 1 | -1): number {
  return clampZoom(current + direction * PREVIEW_ZOOM_STEP);
}

/**
 * 큰 조정 버튼: 100%p씩 움직입니다.
 * 미세 조정(10%p)보다 열 배 크게 움직여 긴 이동을 빠르게 끝냅니다.
 */
export function largeStepZoom(current: number, direction: 1 | -1): number {
  return clampZoom(current + direction * PREVIEW_ZOOM_LARGE_STEP);
}

/** 이만큼(px) 굴리면 배율이 두 배가 됩니다. 마우스 휠 한 칸은 보통 100px입니다. */
const WHEEL_DELTA_PER_DOUBLING = 500;

/**
 * 스크롤로 확대·축소: 지금 배율에 비례해 움직여, 크게 확대한 상태에서도 같은 빠르기로 느껴지게 합니다.
 * 트랙패드는 한 번에 1%보다 적게 움직이므로, 정수로 반올림하지 않고 소수 둘째 자리까지 남겨 쌓이게 합니다.
 */
export function wheelZoom(current: number, delta: number): number {
  const next = current * 2 ** (-delta / WHEEL_DELTA_PER_DOUBLING);

  return Math.min(MAX_PREVIEW_ZOOM, Math.max(MIN_PREVIEW_ZOOM, Math.round(next * 100) / 100));
}

/**
 * 배율이 바뀔 때 기준 지점이 계속 같은 곳을 가리키도록 스크롤 위치를 다시 계산합니다.
 * 보정하지 않으면 스크롤이 0에 남아 확대할수록 좌상단 여백만 보이고,
 * 사용자가 매번 드래그해서 이미지를 찾아와야 합니다.
 *
 * @param scroll 현재 스크롤 오프셋(px)
 * @param viewport 보이는 영역의 길이(px)
 * @param anchor 제자리에 둘 지점. 보이는 영역의 시작이 0, 끝이 1이고 기본은 중앙입니다.
 * @returns 보정된 스크롤 오프셋(px). 브라우저가 상한은 알아서 자르므로 하한만 막습니다.
 */
export function anchorScroll({
  scroll,
  viewport,
  fromZoom,
  toZoom,
  anchor = 0.5,
}: {
  scroll: number;
  viewport: number;
  fromZoom: number;
  toZoom: number;
  anchor?: number;
}): number {
  const point = viewport * anchor;
  // 100%보다 작으면 이미지가 가운데 놓여 양쪽에 여백이 생깁니다.
  const getMargin = (zoom: number) => Math.max(0, (viewport * (1 - zoom / 100)) / 2);

  return Math.max(0, (scroll + point - getMargin(fromZoom)) * (toZoom / fromZoom) + getMargin(toZoom) - point);
}

/**
 * 사용자가 직접 입력한 값을 배율로 바꿉니다.
 * 숫자가 아니면 `undefined`를 돌려 호출부가 입력 중 상태를 유지하게 합니다.
 */
export function parseZoomInput(raw: string): number | undefined {
  const digits = raw.replace(/[^\d]/g, "");

  if (digits === "") {
    return undefined;
  }

  return clampZoom(Number(digits));
}
