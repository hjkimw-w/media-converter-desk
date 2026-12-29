import { render } from "@testing-library/react";
import { useRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ListMotion } from "./list-motion";

const ROW_HEIGHT = 50;

function List({ ids }: { ids: string[] }) {
  const listRef = useRef<HTMLDivElement>(null);

  return (
    <ListMotion layoutKey={ids.join()} listRef={listRef}>
      {ids.map((id) => (
        <div key={id} data-motion-key={id} />
      ))}
    </ListMotion>
  );
}

describe("ListMotion", () => {
  const animate = vi.fn();
  const animatedKeys = () => animate.mock.contexts.map((element) => (element as HTMLElement).dataset.motionKey);

  beforeEach(() => {
    animate.mockClear();
    Object.defineProperty(Element.prototype, "animate", { configurable: true, value: animate });
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    // 화면에 그려진 순서대로 50px씩 아래에 놓인 것처럼 흉내 냅니다.
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      const top = Array.from(this.parentElement?.children ?? []).indexOf(this) * ROW_HEIGHT;
      return { top, bottom: top + ROW_HEIGHT, height: ROW_HEIGHT } as DOMRect;
    });
  });

  afterEach(() => {
    Reflect.deleteProperty(Element.prototype, "animate");
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("행이 지워지면 아래 행이 원래 자리에서 올라와야 한다", () => {
    const { rerender } = render(<List ids={["a", "b", "c"]} />);
    animate.mockClear();

    rerender(<List ids={["a", "c"]} />);

    expect(animatedKeys()).toEqual(["c"]);
    expect(animate.mock.calls[0][0][0]).toEqual({ transform: `translateY(${ROW_HEIGHT}px)` });
  });

  it("새로 추가된 행만 나타나는 움직임을 가져야 한다", () => {
    const { rerender } = render(<List ids={["a"]} />);
    animate.mockClear();

    rerender(<List ids={["a", "b"]} />);

    expect(animatedKeys()).toEqual(["b"]);
  });

  it("순서가 그대로면 다시 그려져도 움직이지 않아야 한다", () => {
    const { rerender } = render(<List ids={["a", "b"]} />);
    animate.mockClear();

    rerender(<List ids={["a", "b"]} />);

    expect(animate).not.toHaveBeenCalled();
  });

  it("모션 줄이기를 켜면 움직이지 않아야 한다", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    const { rerender } = render(<List ids={["a", "b"]} />);

    rerender(<List ids={["b"]} />);

    expect(animate).not.toHaveBeenCalled();
  });
});
