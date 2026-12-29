/** 이 앱의 대표 곡선. tailwind.config.mts의 `ease-soft`와 같은 값이어야 합니다. */
export const MOTION_EASING = "cubic-bezier(0.22, 1, 0.36, 1)";

/** JS로 움직여도 되는 환경인지. CSS의 모션 줄이기 규칙은 Web Animations에 닿지 않습니다. */
export function canAnimate() {
  return (
    typeof Element.prototype.animate === "function" &&
    !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  );
}
