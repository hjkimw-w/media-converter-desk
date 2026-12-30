import { useEffect, useRef, type RefObject } from "react";

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, video[controls], [tabindex]:not([tabindex="-1"])';

/** 열린 순서대로 쌓습니다. 겹쳐 있을 때 키 입력은 맨 위 창만 받습니다. */
const openModals: symbol[] = [];

type UseModalOptions = {
  isOpen: boolean;
  containerRef: RefObject<HTMLElement | null>;
  /** 열릴 때 포커스를 받을 요소. 없으면 첫 번째 조작 요소입니다. */
  initialFocusRef?: RefObject<HTMLElement | null>;
  onClose: () => void;
};

/**
 * 모달·시트의 공통 동작: Escape로 닫기, Tab을 창 안에 가두기, 뒤 화면 스크롤 막기,
 * 열릴 때 포커스를 옮기고 닫히면 원래 자리로 돌려놓기.
 */
export function useModal({ isOpen, containerRef, initialFocusRef, onClose }: UseModalOptions) {
  // 변환 진행률로 부모가 다시 그려질 때마다 effect가 돌면 사용자가 옮긴 포커스를 빼앗습니다.
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    const container = containerRef.current;

    if (!isOpen || !container) {
      return;
    }

    const id = Symbol();
    const previouslyFocused = document.activeElement;
    const previousOverflow = document.documentElement.style.overflow;
    const getFocusable = () => Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));

    const handleKeyDown = (event: KeyboardEvent) => {
      if (openModals.at(-1) !== id) {
        return;
      }

      if (event.key === "Escape") {
        // 창 안에서 연 팝오버는 브라우저가 같은 Escape로 닫습니다. 창까지 한 번에 닫히지 않게 합니다.
        if (!container.querySelector(":popover-open")) {
          onCloseRef.current();
        }

        return;
      }

      if (event.key !== "Tab") {
        return;
      }

      const focusable = getFocusable();
      const active = document.activeElement;
      const isLeaving = event.shiftKey
        ? active === focusable[0] || active === container
        : active === focusable.at(-1);

      if (isLeaving || !container.contains(active)) {
        event.preventDefault();
        (event.shiftKey ? focusable.at(-1) : focusable[0])?.focus();
      }
    };

    openModals.push(id);
    document.documentElement.style.overflow = "hidden";
    (initialFocusRef?.current ?? getFocusable()[0])?.focus({ preventScroll: true });
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      openModals.splice(openModals.indexOf(id), 1);
      document.documentElement.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);

      if (previouslyFocused instanceof HTMLElement) {
        previouslyFocused.focus({ preventScroll: true });
      }
    };
  }, [isOpen, containerRef, initialFocusRef]);
}
