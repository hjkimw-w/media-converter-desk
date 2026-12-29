/** 이 앱의 대표 곡선. tailwind.config.mts의 `ease-soft`와 같은 값이어야 합니다. */
export const MOTION_EASING = "cubic-bezier(0.22, 1, 0.36, 1)";

/**
 * 지금 JS로 움직여도 되는지. CSS의 모션 줄이기 규칙은 Web Animations에 닿지 않습니다.
 * 새로고침한 목록을 되살리는 동안에도 움직이지 않습니다. 새로 추가된 것이 아니기 때문입니다.
 */
export function canAnimate() {
  return (
    typeof Element.prototype.animate === "function" &&
    !document.documentElement.hasAttribute("data-restoring") &&
    !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  );
}
