import { fireEvent, render, screen } from "@testing-library/react";
import { useRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { useModal } from "./use-modal";

function Modal({ isOpen, onClose, name = "창" }: { isOpen: boolean; onClose: () => void; name?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  useModal({ isOpen, containerRef, onClose });

  return isOpen ? (
    <div ref={containerRef}>
      <button type="button">{name} 처음</button>
      <button type="button">{name} 끝</button>
    </div>
  ) : null;
}

describe("useModal", () => {
  it("열리면 첫 요소로 포커스를 옮기고 닫히면 원래 자리로 돌려야 한다", () => {
    const view = (isOpen: boolean) => (
      <>
        <button type="button">바깥</button>
        <Modal isOpen={isOpen} onClose={vi.fn()} />
      </>
    );
    const { rerender } = render(view(false));
    screen.getByRole("button", { name: "바깥" }).focus();

    rerender(view(true));
    expect(screen.getByRole("button", { name: "창 처음" })).toHaveFocus();

    rerender(view(false));
    expect(screen.getByRole("button", { name: "바깥" })).toHaveFocus();
  });

  it("창 안에 팝오버가 열려 있을 때 Escape를 누르면 창은 닫지 않아야 한다", () => {
    const onClose = vi.fn();
    render(<Modal isOpen onClose={onClose} />);
    const first = screen.getByRole("button", { name: "창 처음" });
    // jsdom은 팝오버를 열 수 없어 열려 있는 상태만 흉내 냅니다.
    const query = vi.spyOn(first.parentElement!, "querySelector").mockReturnValue(first);

    fireEvent.keyDown(first, { key: "Escape" });
    expect(query).toHaveBeenCalledWith(":popover-open");
    expect(onClose).not.toHaveBeenCalled();

    query.mockRestore();
    fireEvent.keyDown(first, { key: "Escape" });
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("Tab이 창 밖으로 나가지 않고 처음과 끝을 돌아야 한다", () => {
    render(<Modal isOpen onClose={vi.fn()} />);
    const first = screen.getByRole("button", { name: "창 처음" });
    const last = screen.getByRole("button", { name: "창 끝" });

    fireEvent.keyDown(first, { key: "Tab", shiftKey: true });
    expect(last).toHaveFocus();

    fireEvent.keyDown(last, { key: "Tab" });
    expect(first).toHaveFocus();
  });

  it("창 자체에 포커스가 있을 때 Shift+Tab을 눌러도 창 안에 머물러야 한다", () => {
    function FocusedModal() {
      const containerRef = useRef<HTMLDivElement>(null);
      useModal({ isOpen: true, containerRef, initialFocusRef: containerRef, onClose: vi.fn() });

      return (
        <div ref={containerRef} tabIndex={-1} data-testid="modal">
          <button type="button">하나</button>
          <button type="button">둘</button>
        </div>
      );
    }

    render(<FocusedModal />);
    expect(screen.getByTestId("modal")).toHaveFocus();

    fireEvent.keyDown(screen.getByTestId("modal"), { key: "Tab", shiftKey: true });

    expect(screen.getByRole("button", { name: "둘" })).toHaveFocus();
  });

  it("열려 있는 동안 다시 그려져도 사용자가 옮긴 포커스를 빼앗지 않아야 한다", () => {
    const { rerender } = render(<Modal isOpen onClose={() => undefined} />);
    screen.getByRole("button", { name: "창 끝" }).focus();

    rerender(<Modal isOpen onClose={() => undefined} />);

    expect(screen.getByRole("button", { name: "창 끝" })).toHaveFocus();
  });

  it("창이 겹치면 Escape는 맨 위 창만 닫아야 한다", () => {
    const onCloseBelow = vi.fn();
    const onCloseTop = vi.fn();
    render(
      <>
        <Modal isOpen name="아래" onClose={onCloseBelow} />
        <Modal isOpen name="위" onClose={onCloseTop} />
      </>,
    );

    fireEvent.keyDown(document, { key: "Escape" });

    expect(onCloseTop).toHaveBeenCalledOnce();
    expect(onCloseBelow).not.toHaveBeenCalled();
  });
});
