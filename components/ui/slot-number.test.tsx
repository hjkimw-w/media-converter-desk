import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SlotNumber, rollSlots } from "./slot-number";

/** 화면에 보이는 숫자. 위치를 10으로 나눈 나머지가 그 칸의 숫자입니다. */
const digits = (positions: number[]) => positions.map((position) => ((position % 10) + 10) % 10);

describe("rollSlots", () => {
  it("숫자가 늘 때 9에서 0으로 넘어가도 앞으로 굴러야 한다", () => {
    expect(rollSlots([19, 1], 19, 20)).toEqual([20, 2]);
  });

  it("숫자가 줄 때 뒤로 굴러야 한다", () => {
    expect(rollSlots([20, 2], 20, 19)).toEqual([19, 1]);
  });

  it("한 번에 크게 바뀌어도 두 바퀴 안에서 맞는 숫자에 멈춰야 한다", () => {
    const positions = rollSlots([0], 0, 257);

    expect(digits(positions)).toEqual([7, 5, 2]);
    positions.forEach((position) => expect(position).toBeLessThan(20));
  });

  it("여러 번 바뀌어도 항상 현재 숫자와 일치해야 한다", () => {
    const values = [0, 7, 200, 199, 10, 9, 1234, 0];
    let positions = [0];

    values.slice(1).forEach((value, index) => {
      positions = rollSlots(positions, values[index], value);
      expect(Number([...digits(positions)].reverse().join(""))).toBe(value);
    });
  });
});

describe("SlotNumber", () => {
  it("스크린 리더에는 굴러가는 칸이 아니라 현재 숫자 하나만 전해야 한다", () => {
    const { container, rerender } = render(<SlotNumber value={9} />);
    rerender(<SlotNumber value={12} />);

    expect(container).toHaveTextContent(/^12$/);
    expect(screen.getByText("12").nextElementSibling).toHaveAttribute("aria-hidden", "true");
    expect(container.querySelectorAll(".slot-digit")).toHaveLength(2);
  });
});
