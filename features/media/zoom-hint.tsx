"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { MagnifierIcon } from "@/components/ui/icons";
import { MOBILE_QUERY } from "@/hooks/use-media-query";
import { cn } from "@/lib/utils";

const SEEN_STORAGE_KEY = "media-convert-board:zoom-hint-seen";
/** 확대 버튼 쪽으로 지나가는 것과 이미지를 보려고 머무는 것을 가르는 시간. */
const DWELL_MS = 400;
/** 한 번 읽기에는 충분하고 이미지를 오래 가리지는 않는 시간. */
const VISIBLE_MS = 2200;
const CURSOR_GAP = 14;
const EDGE_GAP = 4;
/** 그림자를 말풍선보다 좁혀 바로 아래에만 맺히게 합니다. 옆으로 번지면 떠 보이지 않고 이미지가 뿌옇게 보입니다. */
const BUBBLE_CLASS =
  "absolute flex items-center gap-1.5 whitespace-nowrap rounded-sm bg-card py-1.5 pl-2 pr-2.5 text-[13px] font-semibold leading-5 text-ink shadow-[0_1px_2px_rgb(15_23_42/0.06),0_10px_20px_-8px_rgb(15_23_42/0.24)] ring-1 ring-border/60";
const TAIL_CLASS = "absolute size-2.5 rotate-45 border-border/60 bg-card";

/**
 * 마우스가 이미지에 머물면 스크롤로 확대할 수 있다고 커서 위에서 잠깐 알립니다.
 * 거듭 뜨면 비교를 방해하므로 탭마다 한 번만 보여주고, 이미 스크롤로 확대해 봤다면 띄우지 않습니다.
 * 같은 일을 하는 확대 버튼에 이름이 있으므로 스크린 리더에는 읽어 주지 않습니다.
 * 부모 안에서 자리를 잡으므로 부모에 `relative`가 있어야 합니다.
 *
 * @param areaRef 안내할 영역. 이 안의 `data-zoomable` 요소 위에서만 나타납니다.
 */
export function ZoomHint({ areaRef }: { areaRef: RefObject<HTMLElement | null> }) {
  const bubbleRef = useRef<HTMLDivElement>(null);
  const tailRef = useRef<HTMLSpanElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const area = areaRef.current;

    if (!area || hasSeenHint()) {
      return;
    }

    const listeners = new AbortController();
    let isShown = false;
    let timer: number | undefined;

    const cancelTimer = () => {
      window.clearTimeout(timer);
      timer = undefined;
    };
    /** 안내가 할 일을 마쳤습니다. 이 탭에서는 더 지켜보지 않습니다. */
    const finish = () => {
      cancelTimer();
      listeners.abort();
      markHintSeen();
      setIsVisible(false);
    };
    // 뜨기 전에 벗어났다면 본 것이 아니므로, 다음에 머물 때 보여줍니다.
    const dismiss = () => (isShown ? finish() : cancelTimer());
    const show = () => {
      isShown = true;
      setIsVisible(true);
      timer = window.setTimeout(finish, VISIBLE_MS);
    };
    const followCursor = (event: PointerEvent) => {
      const isDragging = event.buttons !== 0;

      if (isDragging || event.pointerType !== "mouse" || window.matchMedia?.(MOBILE_QUERY).matches) {
        return;
      }

      if (!(event.target as Element).closest("[data-zoomable]")) {
        dismiss();
        return;
      }

      timer ??= window.setTimeout(show, DWELL_MS);

      if (bubbleRef.current && tailRef.current) {
        placeAboveCursor(bubbleRef.current, tailRef.current, event);
      }
    };
    // 이미지가 스크롤을 가로챘다면 실제로 확대한 것이라, 이미 아는 기능을 안내하지 않습니다.
    const handleWheel = (event: WheelEvent) => (event.defaultPrevented ? finish() : dismiss());

    area.addEventListener("pointermove", followCursor, listeners);
    area.addEventListener("pointerdown", dismiss, listeners);
    area.addEventListener("pointerleave", dismiss, listeners);
    area.addEventListener("wheel", handleWheel, { passive: true, signal: listeners.signal });

    return () => {
      cancelTimer();
      listeners.abort();
    };
  }, [areaRef]);

  return (
    <div
      ref={bubbleRef}
      aria-hidden="true"
      data-testid="zoom-hint"
      data-visible={isVisible}
      className={cn(
        BUBBLE_CLASS,
        "pointer-events-none left-0 top-0 origin-bottom transition-[opacity,scale] duration-200 ease-soft",
        isVisible ? "opacity-85" : "scale-90 opacity-0",
      )}
    >
      <MagnifierIcon className="size-[18px] text-link" />
      스크롤로 확대·축소
      <span ref={tailRef} className={cn(TAIL_CLASS, "-bottom-[5px] left-1/2 -ml-[5px] border-b border-r")} />
    </div>
  );
}

/**
 * 미리보기 오른쪽 바깥 여백에 늘 보이는 같은 안내. 이미지를 가리지 않아 사라지지 않습니다.
 * 여백은 내용의 최대 너비(1760px)보다 화면이 넓어야 생기므로, 말풍선이 들어갈 만큼 남는 너비부터 보입니다.
 * 부모의 오른쪽 끝에 붙으므로 부모에 `relative`가 있어야 합니다.
 */
export function ZoomMarginHint() {
  return (
    <p
      className={cn(
        BUBBLE_CLASS,
        // 108px은 미리보기 패널 위에서 이미지까지의 거리입니다.
        "left-full top-[108px] ml-2.5 max-[2048px]:hidden",
      )}
      data-testid="zoom-margin-hint"
    >
      <MagnifierIcon className="size-[18px] text-link" />
      스크롤로 확대·축소
      <span className={cn(TAIL_CLASS, "-left-[5px] top-1/2 -mt-[5px] border-b border-l")} />
    </p>
  );
}

function hasSeenHint() {
  try {
    return window.sessionStorage.getItem(SEEN_STORAGE_KEY) !== null;
  } catch {
    // ignore: 저장소가 막혀 있으면 새로고침할 때 한 번 더 보일 뿐입니다.
    return false;
  }
}

function markHintSeen() {
  try {
    window.sessionStorage.setItem(SEEN_STORAGE_KEY, "1");
  } catch {
    // ignore: 위와 같습니다.
  }
}

/** 움직일 때마다 다시 그리지 않도록 스타일을 직접 씁니다. 패널 끝에서는 말풍선만 멈추고 꼬리는 커서를 계속 가리킵니다. */
function placeAboveCursor(bubble: HTMLElement, tail: HTMLElement, { clientX, clientY }: PointerEvent) {
  const { left, top, width } = bubble.parentElement!.getBoundingClientRect();
  const cursorX = clientX - left;
  const minCenter = bubble.offsetWidth / 2 + EDGE_GAP;
  const center = Math.min(Math.max(cursorX, minCenter), width - minCenter);

  bubble.style.translate = `calc(${center}px - 50%) calc(${clientY - top - CURSOR_GAP}px - 100%)`;
  tail.style.translate = `${cursorX - center}px`;
}
