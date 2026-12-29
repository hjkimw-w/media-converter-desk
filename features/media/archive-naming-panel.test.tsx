import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ArchiveNameField, ArchiveNamingPanel } from "./archive-naming-panel";

describe("ArchiveNamingPanel", () => {
  it("edits the zip archive base name and previews the final filename", () => {
    const onArchiveNameChange = vi.fn();

    render(<ArchiveNamingPanel archiveName="campaign export" onArchiveNameChange={onArchiveNameChange} />);

    expect(screen.getByText("결과 zip 이름")).toBeInTheDocument();
    expect(screen.getByText("campaign export.zip")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("결과 zip 이름"), {
      target: { value: "client-delivery" },
    });

    expect(onArchiveNameChange).toHaveBeenCalledWith("client-delivery");
  });

  it("이름을 비워 두면 기본 이름을 안내 문구와 미리보기로 알려야 한다", () => {
    render(<ArchiveNamingPanel archiveName="" onArchiveNameChange={vi.fn()} />);

    expect(screen.getByPlaceholderText("converted-media-results")).toHaveValue("");
    expect(screen.getByText("converted-media-results.zip")).toBeInTheDocument();
  });
});

describe("ArchiveNameField", () => {
  it("입력한 이름을 그대로 전달해야 한다", () => {
    const onArchiveNameChange = vi.fn();

    render(<ArchiveNameField archiveName="trip" onArchiveNameChange={onArchiveNameChange} />);
    const input = screen.getByRole("textbox", { name: "결과 zip 이름" });

    expect(input).toHaveValue("trip");
    fireEvent.change(input, { target: { value: "trip-2026" } });
    expect(onArchiveNameChange).toHaveBeenCalledWith("trip-2026");
  });
});
