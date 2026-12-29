import { useState, type CSSProperties } from "react";
import { cn } from "@/lib/utils";

const DIGITS = 10;

/**
 * 자릿수별 슬롯 위치를 다음 숫자까지 굴립니다. 위치를 10으로 나눈 나머지가 보이는 숫자입니다.
 *
 * 숫자로 바로 옮기지 않고 위치를 쌓는 이유: 19에서 20이 될 때 일의 자리가 9→0으로 되감기지 않고
 * 한 칸만 앞으로 구르게 하기 위해서입니다. 크게 바뀔 때는 두 바퀴 안에서 멈춥니다.
 *
 * @param positions 일의 자리부터 담은 현재 위치
 */
export function rollSlots(positions: number[], from: number, to: number) {
  const slotCount = Math.max(positions.length, String(to).length);

  return Array.from({ length: slotCount }, (_, place) => {
    const steps = Math.floor(to / DIGITS ** place) - Math.floor(from / DIGITS ** place);
    const cappedSteps = Math.abs(steps) <= DIGITS ? steps : (steps % DIGITS) + Math.sign(steps) * DIGITS;

    return (positions[place] ?? 0) + cappedSteps;
  });
}

type SlotNumberProps = {
  className?: string;
  /** 자릿수가 늘어도 옆 내용이 밀리지 않도록 잡아 둘 폭. */
  minWidth?: string;
  /** 0 이상의 정수. */
  value: number;
};

/** 바뀔 때 슬롯처럼 굴러가는 숫자. */
export function SlotNumber({ className, minWidth, value }: SlotNumberProps) {
  const [slots, setSlots] = useState(() => ({ positions: rollSlots([], 0, value), value }));

  if (slots.value !== value) {
    setSlots({ positions: rollSlots(slots.positions, slots.value, value), value });
  }

  const digits = String(value).split("").map(Number);

  return (
    <span className={cn("relative inline-flex", className)} style={{ minWidth }}>
      <span className="sr-only">{value}</span>
      <span aria-hidden="true" className="inline-flex">
        {digits.map((digit, index) => {
          const place = digits.length - 1 - index;

          return (
            <span
              key={place}
              className="slot-digit"
              style={{ "--digit": digit, "--slot": slots.positions[place] } as CSSProperties}
            />
          );
        })}
      </span>
    </span>
  );
}
