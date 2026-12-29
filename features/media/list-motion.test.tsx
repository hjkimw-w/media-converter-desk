import { render } from "@testing-library/react";
import { useRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ListMotion } from "./list-motion";

const ROW_HEIGHT = 50;

function List({ foldKey = "", ids }: { foldKey?: string; ids: string[] }) {
  const listRef = useRef<HTMLDivElement>(null);

  return (
    <ListMotion foldKey={foldKey} layoutKey={ids.join()} listRef={listRef}>
      {ids.map((id) => (
        <div key={id} data-motion-key={id} />
      ))}
    </ListMotion>
  );
}

describe("ListMotion", () => {
  const cancel = vi.fn();
  const animate = vi.fn((..._args: Parameters<Element["animate"]>) => ({ cancel }) as unknown as Animation);
  const startTransforms = () => animate.mock.calls.map(([frames]) => (frames as Keyframe[])[0].transform);
  const animatedKeys = () => animate.mock.contexts.map((element) => (element as HTMLElement).dataset.motionKey);

  beforeEach(() => {
    animate.mockClear();
    cancel.mockClear();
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
    expect(startTransforms()).toEqual([`translateY(${ROW_HEIGHT}px)`]);
  });

  it("여러 폴더를 한꺼번에 접을 때 남은 폴더가 같은 방향으로 같은 거리만 움직여야 한다", () => {
    const { rerender } = render(<List ids={["a", "a1", "b", "b1", "b2", "c", "c1", "d"]} />);
    animate.mockClear();

    rerender(<List foldKey="all" ids={["a", "b", "c", "d"]} />);

    // 원래 자리에서 출발하면 b·c·d의 거리가 50·150·200px로 달라 서로 엇갈려 보입니다.
    expect(animatedKeys()).toEqual(["b", "c", "d"]);
    expect(new Set(startTransforms()).size).toBe(1);
    expect(startTransforms()[0]).toMatch(/^translateY\(\d+px\)$/);
  });

  it("여러 폴더를 한꺼번에 펼칠 때 폴더와 파일이 모두 위에서 아래로 움직여야 한다", () => {
    const { rerender } = render(<List foldKey="all" ids={["a", "b", "c"]} />);
    animate.mockClear();

    rerender(<List ids={["a", "a1", "b", "b1", "b2", "c"]} />);

    expect(animatedKeys()).toEqual(["a1", "b", "b1", "b2", "c"]);
    startTransforms().forEach((transform) => expect(transform).toMatch(/^translateY\(-\d+px\)$/));
  });

  it("폴더 하나만 접을 때는 아래 행이 원래 자리에서 이어져 올라와야 한다", () => {
    const { rerender } = render(<List ids={["a", "a1", "b", "c"]} />);
    animate.mockClear();

    rerender(<List foldKey="a" ids={["a", "b", "c"]} />);

    expect(startTransforms()).toEqual([`translateY(${ROW_HEIGHT}px)`, `translateY(${ROW_HEIGHT}px)`]);
  });

  it("움직이는 도중에 다시 바뀌면 앞선 움직임을 멈추고 위치를 재야 한다", () => {
    const { rerender } = render(<List ids={["a", "b", "c"]} />);
    rerender(<List ids={["b", "c"]} />);
    animate.mockClear();
    cancel.mockClear();

    rerender(<List ids={["c"]} />);

    expect(cancel).toHaveBeenCalled();
    expect(cancel.mock.invocationCallOrder[0]).toBeLessThan(animate.mock.invocationCallOrder[0]);
  });

  it("새로고침한 목록을 되살릴 때는 행이 새로 나타나는 것처럼 움직이지 않아야 한다", () => {
    document.documentElement.setAttribute("data-restoring", "");

    render(<List ids={["a", "b"]} />);

    expect(animate).not.toHaveBeenCalled();
    document.documentElement.removeAttribute("data-restoring");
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
