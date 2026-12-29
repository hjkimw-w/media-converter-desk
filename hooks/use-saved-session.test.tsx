import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { RESTORE_INIT_SCRIPT } from "@/lib/media/restore-script";
import { createMemoryDatabase } from "@/lib/media/session-database.fake";
import { useMediaStore } from "@/stores/media-store";
import type { UploadedMedia } from "@/types/media";
import { useSavedSession } from "./use-saved-session";

describe("useSavedSession", () => {
  const isRestoringBeforePaint = () => {
    document.documentElement.removeAttribute("data-restoring");
    new Function(RESTORE_INIT_SCRIPT)();
    return document.documentElement.hasAttribute("data-restoring");
  };

  beforeEach(() => {
    sessionStorage.clear();
    document.documentElement.removeAttribute("data-restoring");
    Object.defineProperty(URL, "createObjectURL", { configurable: true, value: vi.fn(() => "blob:restored") });
    Object.defineProperty(URL, "revokeObjectURL", { configurable: true, value: vi.fn() });
    useMediaStore.setState({ items: [], selectedId: undefined });
  });

  it("파일을 추가하고 새로고침해도 목록이 그대로 남아야 한다", async () => {
    const database = createMemoryDatabase();
    const firstVisit = renderHook(() => useSavedSession(database));

    expect(isRestoringBeforePaint()).toBe(false);
    act(() => useMediaStore.getState().addItems([createItem("a")]));
    act(() => useMediaStore.getState().addItems([createItem("b")]));
    await waitFor(() => expect(database.blobs.size).toBe(2));
    firstVisit.unmount();
    expect(useMediaStore.getState().items).toEqual([]);

    expect(isRestoringBeforePaint()).toBe(true);
    renderHook(() => useSavedSession(database));

    await waitFor(() => expect(useMediaStore.getState().items.map((item) => item.id)).toEqual(["a", "b"]));
    await waitFor(() => expect(document.documentElement).not.toHaveAttribute("data-restoring"));
  });

  it("되살리는 동안 추가한 파일이 저장된 파일을 지우지 않아야 한다", async () => {
    const database = createMemoryDatabase();
    const firstVisit = renderHook(() => useSavedSession(database));
    act(() => useMediaStore.getState().addItems([createItem("a")]));
    await waitFor(() => expect(database.blobs.size).toBe(1));
    firstVisit.unmount();

    renderHook(() => useSavedSession(database));
    act(() => useMediaStore.getState().addItems([createItem("late")]));

    await waitFor(() => expect(useMediaStore.getState().items.map((item) => item.id)).toEqual(["a", "late"]));
    await waitFor(() => expect([...database.blobs.keys()]).toEqual(["file:a", "file:late"]));
  });

  it("저장된 내용을 읽지 못해도 빈 화면으로 시작해 계속 쓸 수 있어야 한다", async () => {
    const database = { ...createMemoryDatabase(), load: () => Promise.reject(new Error("blocked")) };
    sessionStorage.setItem("media-convert-board:session", "old");
    expect(isRestoringBeforePaint()).toBe(true);

    renderHook(() => useSavedSession(database));

    await waitFor(() => expect(document.documentElement).not.toHaveAttribute("data-restoring"));
    expect(useMediaStore.getState().items).toEqual([]);
  });

  it("파일을 모두 지우면 다음 새로고침은 되살릴 것이 없다고 봐야 한다", async () => {
    const database = createMemoryDatabase();
    renderHook(() => useSavedSession(database));
    act(() => useMediaStore.getState().addItems([createItem("a")]));
    await waitFor(() => expect(sessionStorage).toHaveLength(1));
    expect(isRestoringBeforePaint()).toBe(true);

    act(() => useMediaStore.getState().removeItem("a"));

    await waitFor(() => expect(sessionStorage).toHaveLength(0));
    expect(isRestoringBeforePaint()).toBe(false);
  });
});

function createItem(id: string): UploadedMedia {
  const file = new File(["content"], `${id}.png`, { type: "image/png" });

  return {
    id,
    file,
    type: "image",
    name: file.name,
    size: file.size,
    mimeType: file.type,
    objectUrl: `blob:${id}`,
    status: "idle",
    progress: 0,
    warnings: [],
  };
}
