import { render, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { describe, expect, it, vi } from "vitest";
import { DownloadPanel } from "./download-panel";

function renderPanel(props: Partial<ComponentProps<typeof DownloadPanel>> = {}) {
  const onConvertSelected = vi.fn();
  const onDownloadSelected = vi.fn();

  render(
    <DownloadPanel
      conversionCount={0}
      convertedCount={0}
      downloadableCount={0}
      failedCount={0}
      isProcessing={false}
      pendingCount={0}
      selectedCount={0}
      selectedSize={0}
      onConvertSelected={onConvertSelected}
      onDownloadSelected={onDownloadSelected}
      {...props}
    />,
  );

  return { onConvertSelected, onDownloadSelected };
}

describe("DownloadPanel", () => {
  it("선택한 항목의 상태를 보여주고 변환과 다운로드를 따로 실행해야 한다", () => {
    const { onConvertSelected, onDownloadSelected } = renderPanel({
      conversionCount: 3,
      convertedCount: 2,
      downloadableCount: 2,
      failedCount: 1,
      pendingCount: 2,
      selectedCount: 5,
      selectedSize: 1024,
    });

    expect(screen.getByText("5개 선택됨")).toBeInTheDocument();
    expect(screen.getByText("1.0 KB")).toBeInTheDocument();
    expect(screen.getByTestId("status-pill-converted")).toHaveTextContent("완료 2");
    expect(screen.getByTestId("status-pill-pending")).toHaveTextContent("대기 2");
    expect(screen.getByTestId("status-pill-failed")).toHaveTextContent("실패 1");

    screen.getByRole("button", { name: "3개 변환하기" }).click();
    screen.getByRole("button", { name: "2개 다운로드" }).click();

    expect(onConvertSelected).toHaveBeenCalledOnce();
    expect(onDownloadSelected).toHaveBeenCalledOnce();
  });

  it("변환 결과가 없으면 다운로드를 막고 먼저 할 일을 알려야 한다", () => {
    renderPanel({ conversionCount: 3, pendingCount: 3, selectedCount: 3, selectedSize: 2048 });

    expect(screen.getByText("먼저 선택 항목을 변환하세요.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "3개 변환하기" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "다운로드" })).toBeDisabled();
  });

  it("설정이 바뀌어 이전 결과만 있으면 다시 변환해야 새 설정이 적용됨을 알려야 한다", () => {
    renderPanel({ conversionCount: 2, downloadableCount: 2, pendingCount: 2, selectedCount: 2 });

    expect(screen.getByText("새 설정으로 받으려면 다시 변환하세요.")).toBeInTheDocument();
  });

  it("선택이 없으면 안내 문구 없이 두 버튼을 모두 막아야 한다", () => {
    renderPanel();

    expect(screen.queryByText("0개 선택됨")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "변환하기" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "다운로드" })).toBeDisabled();
  });

  it("선택이 없어도 선택 개수와 상태의 자리를 비우지 않아야 한다", () => {
    renderPanel();

    // 고르는 순간 글자가 새로 끼어들면 바 높이와 버튼 위치가 움직입니다.
    expect(screen.getByText("선택된 항목 없음").closest(".sr-only")).toBeNull();
    expect(screen.getByTestId("status-pill-converted")).toHaveTextContent("완료 0");
  });

  it("변환 중에 숫자 자릿수가 늘어도 옆 항목이 밀리지 않아야 한다", () => {
    renderPanel({ convertedCount: 9, pendingCount: 91, selectedCount: 100 });

    // 세 숫자 모두 선택 개수를 넘지 못하므로 그 자릿수만큼 미리 비워 둡니다.
    expect(screen.getByText("9").parentElement).toHaveStyle({ minWidth: "3ch" });
    expect(screen.getByText("91").parentElement).toHaveStyle({ minWidth: "3ch" });
  });

  it("지금 할 일 하나만 파란 버튼으로 강조해야 한다", () => {
    renderPanel({ conversionCount: 1, downloadableCount: 1, selectedCount: 2 });

    expect(screen.getByRole("button", { name: "1개 변환하기" })).toHaveClass("bg-primary");
    expect(screen.getByRole("button", { name: "1개 다운로드" })).not.toHaveClass("bg-primary");
  });

  it("변환할 것이 없고 받을 결과만 있으면 다운로드를 강조해야 한다", () => {
    renderPanel({ downloadableCount: 2, convertedCount: 2, selectedCount: 2 });

    expect(screen.getByRole("button", { name: "2개 다운로드" })).toHaveClass("bg-primary");
    expect(screen.getByRole("button", { name: "변환하기" })).not.toHaveClass("bg-primary");
  });

  it("변환 중에는 진행 중임을 알리고 다시 누르지 못하게 해야 한다", () => {
    renderPanel({ conversionCount: 2, isProcessing: true, selectedCount: 2 });

    expect(screen.getByRole("button", { name: "변환 중" })).toBeDisabled();
  });
});
