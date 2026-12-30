import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { DEFAULT_QUALITY_BY_FORMAT } from "@/constants/media";
import { QualityGuideBanner, QualityGuideButton } from "./quality-guide-banner";

describe("QualityGuideBanner", () => {
  const getRow = (format: string) => screen.getByText(format).closest("div")!;

  it("형식마다 실제 기본값과 같은 추천 품질을 알려야 한다", () => {
    render(<QualityGuideBanner selectedFormat="webp" />);

    for (const format of ["jpg", "webp", "avif"] as const) {
      expect(getRow(format.toUpperCase())).toHaveTextContent(String(DEFAULT_QUALITY_BY_FORMAT[format]));
    }

    expect(getRow("PNG")).toHaveTextContent("무손실");
  });

  it("여백이 없는 화면에서는 버튼으로 같은 내용을 열 수 있어야 한다", () => {
    render(
      <>
        <QualityGuideButton />
        <QualityGuideBanner selectedFormat="webp" />
      </>,
    );
    const target = screen.getByRole("button", { name: "형식별 추천 품질 보기" }).getAttribute("popovertarget");

    expect(target).toBeTruthy();
    expect(document.getElementById(target!)).toHaveAttribute("popover", "auto");
    expect(document.getElementById(target!)).toHaveTextContent("형식별 추천 품질");
  });

  it("창 크기가 바뀌거나 버튼이 사라지면 버튼 기준으로 떠 있던 내용을 닫아야 한다", () => {
    const view = (hasButton: boolean) => (
      <>
        <QualityGuideBanner selectedFormat="webp" />
        {hasButton ? <QualityGuideButton /> : null}
      </>
    );
    const { rerender } = render(view(true));
    // jsdom에는 팝오버를 여닫는 기능이 없습니다.
    const hidePopover = vi.fn();
    screen.getByLabelText("형식별 추천 품질").hidePopover = hidePopover;

    fireEvent(window, new Event("resize"));
    expect(hidePopover).toHaveBeenCalledTimes(1);

    rerender(view(false));
    expect(hidePopover).toHaveBeenCalledTimes(2);
  });

  it("지금 고른 형식 하나만 표시해야 한다", () => {
    render(<QualityGuideBanner selectedFormat="avif" />);
    // 닫힌 팝오버라 역할로는 찾을 수 없습니다. 넓은 화면에서 펼치는 CSS는 jsdom에 없습니다.
    const banner = within(screen.getByLabelText("형식별 추천 품질"));

    expect(banner.getAllByText("선택됨")).toHaveLength(1);
    expect(getRow("AVIF")).toHaveTextContent("선택됨");
  });
});
