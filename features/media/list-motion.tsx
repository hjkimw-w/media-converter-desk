"use client";

import { Component, type ReactNode, type RefObject } from "react";
import { MOTION_EASING, canAnimate } from "@/lib/motion";

const MOVE_DURATION_MS = 240;
const ENTER_STAGGER_MS = 30;
const MAX_STAGGERED_ROWS = 6;
// shortcut: 이보다 많으면 위치를 재는 비용이 커져 움직임을 생략합니다. 목록을 가상화하면 없앨 수 있습니다.
const MAX_ANIMATED_ROWS = 200;

type ListMotionProps = {
  children: ReactNode;
  className?: string;
  listRef: RefObject<HTMLDivElement | null>;
  /** 화면에 보이는 행의 구성. 이 값이 바뀔 때만 위치를 재고 움직입니다. */
  layoutKey: string;
};

type RowPositions = Map<string, number>;

/**
 * 행이 추가·삭제·이동하거나 폴더가 접힐 때, 남은 행이 순간이동하지 않고 제자리로 미끄러지게 합니다.
 * 움직일 행에는 `data-motion-key`를 붙입니다.
 *
 * 클래스 컴포넌트인 이유: DOM이 바뀌기 직전 위치가 필요한데, 훅에는 getSnapshotBeforeUpdate가 없습니다.
 */
export class ListMotion extends Component<ListMotionProps> {
  componentDidMount() {
    this.animateFrom(new Map());
  }

  getSnapshotBeforeUpdate(previous: ListMotionProps): RowPositions | null {
    return previous.layoutKey === this.props.layoutKey || !canAnimate() ? null : measureRows(this.getRows());
  }

  componentDidUpdate(_previousProps: ListMotionProps, _previousState: unknown, before: RowPositions | null) {
    if (before) {
      this.animateFrom(before);
    }
  }

  render() {
    return (
      <div className={this.props.className} ref={this.props.listRef}>
        {this.props.children}
      </div>
    );
  }

  private getRows() {
    return Array.from(this.props.listRef.current?.querySelectorAll<HTMLElement>("[data-motion-key]") ?? []);
  }

  private animateFrom(before: RowPositions) {
    const rows = this.getRows();

    if (rows.length > MAX_ANIMATED_ROWS || !canAnimate()) {
      return;
    }

    // 움직이기 시작하면 위치가 달라지므로 모두 잰 다음 한꺼번에 움직입니다.
    const after = measureRows(rows);
    let enteringCount = 0;

    rows.forEach((row) => {
      const key = row.dataset.motionKey ?? "";
      const top = after.get(key) ?? 0;
      const previousTop = before.get(key);
      const isOnScreen = top < window.innerHeight && top > -window.innerHeight;

      if (!isOnScreen) {
        return;
      }

      if (previousTop === undefined) {
        row.animate([{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], {
          delay: Math.min(enteringCount, MAX_STAGGERED_ROWS) * ENTER_STAGGER_MS,
          duration: MOVE_DURATION_MS,
          easing: MOTION_EASING,
          fill: "backwards",
        });
        enteringCount += 1;
        return;
      }

      const distance = previousTop - top;

      if (Math.abs(distance) >= 1 && Math.abs(distance) < window.innerHeight) {
        row.animate([{ transform: `translateY(${distance}px)` }, { transform: "none" }], {
          duration: MOVE_DURATION_MS,
          easing: MOTION_EASING,
        });
      }
    });
  }
}

function measureRows(rows: HTMLElement[]): RowPositions {
  return new Map(rows.map((row) => [row.dataset.motionKey ?? "", row.getBoundingClientRect().top]));
}
