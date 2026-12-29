"use client";

import { Component, type ReactNode, type RefObject } from "react";
import { MOTION_EASING, canAnimate } from "@/lib/motion";

const MOVE_DURATION_MS = 240;
const ENTER_STAGGER_MS = 30;
const MAX_STAGGERED_ROWS = 6;
/** 여러 폴더를 한꺼번에 여닫을 때 모두가 함께 움직이는 거리. */
const SETTLE_DISTANCE_PX = 16;
// shortcut: 이보다 많으면 위치를 재는 비용이 커져 움직임을 생략합니다. 목록을 가상화하면 없앨 수 있습니다.
const MAX_ANIMATED_ROWS = 200;

type ListMotionProps = {
  children: ReactNode;
  className?: string;
  /** 접힌 폴더의 구성. 폴더를 여닫은 것인지, 행이 추가·삭제된 것인지 구분합니다. */
  foldKey: string;
  listRef: RefObject<HTMLDivElement | null>;
  /** 행의 구성과 순서. 이 값이나 `foldKey`가 바뀔 때만 위치를 재고 움직입니다. */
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
  private animations: Animation[] = [];

  componentDidMount() {
    this.animateFrom(new Map(), false);
  }

  getSnapshotBeforeUpdate(previous: ListMotionProps): RowPositions | null {
    const isUnchanged = previous.layoutKey === this.props.layoutKey && previous.foldKey === this.props.foldKey;

    return isUnchanged || !canAnimate() ? null : measureRows(this.getRows());
  }

  componentDidUpdate(previous: ListMotionProps, _previousState: unknown, before: RowPositions | null) {
    if (before) {
      this.animateFrom(before, previous.foldKey !== this.props.foldKey);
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

  private animateFrom(before: RowPositions, isFolding: boolean) {
    const rows = this.getRows();

    // 앞선 움직임이 남아 있으면 도착할 자리가 아니라 지나는 자리를 재게 됩니다.
    this.animations.forEach((animation) => animation.cancel());
    this.animations = [];

    if (rows.length > MAX_ANIMATED_ROWS || !canAnimate()) {
      return;
    }

    // 움직이기 시작하면 위치가 달라지므로 모두 잰 다음 한꺼번에 움직입니다.
    const after = measureRows(rows);
    const distances = new Map(
      [...after].flatMap(([key, top]) => {
        const distance = (before.get(key) ?? top) - top;

        return Math.abs(distance) < 1 ? [] : [[key, distance] as const];
      }),
    );
    /*
     * 여러 폴더를 한꺼번에 여닫으면 폴더마다 갈 거리가 다릅니다. 각자 원래 자리에서 출발하면
     * 빠르기가 제각각이고, 스크롤까지 당겨지면 위아래로 엇갈려 흔들려 보입니다.
     * 이때는 새 자리 근처에서 모두 같은 방향으로 같은 거리만 움직입니다.
     */
    const isScattered = isFolding && new Set([...distances.values()].map(Math.round)).size > 1;
    const settleDistance = rows.length < before.size ? SETTLE_DISTANCE_PX : -SETTLE_DISTANCE_PX;
    let enteringCount = 0;

    rows.forEach((row) => {
      const key = row.dataset.motionKey ?? "";
      const top = after.get(key) ?? 0;
      const isOnScreen = top < window.innerHeight && top > -window.innerHeight;

      if (!isOnScreen) {
        return;
      }

      if (!before.has(key)) {
        // 펼친 폴더의 파일은 폴더 아래로 내려오고, 새로 추가한 파일은 아래에서 차례로 올라옵니다.
        this.play(row, { opacity: 0, transform: `translateY(${isFolding ? -SETTLE_DISTANCE_PX : 10}px)` }, {
          delay: isFolding ? 0 : Math.min(enteringCount, MAX_STAGGERED_ROWS) * ENTER_STAGGER_MS,
          fill: "backwards",
        });
        enteringCount += 1;
        return;
      }

      const distance = distances.has(key) && isScattered ? settleDistance : distances.get(key);

      if (distance !== undefined && Math.abs(distance) < window.innerHeight) {
        this.play(row, { transform: `translateY(${distance}px)` });
      }
    });
  }

  private play(row: HTMLElement, from: Keyframe, options?: KeyframeAnimationOptions) {
    const to = { ...from, transform: "none", ...("opacity" in from && { opacity: 1 }) };

    this.animations.push(row.animate([from, to], { duration: MOVE_DURATION_MS, easing: MOTION_EASING, ...options }));
  }
}

function measureRows(rows: HTMLElement[]): RowPositions {
  return new Map(rows.map((row) => [row.dataset.motionKey ?? "", row.getBoundingClientRect().top]));
}
