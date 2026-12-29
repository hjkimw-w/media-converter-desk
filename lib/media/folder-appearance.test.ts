import { describe, expect, it } from "vitest";
import { FOLDER_TINT_HUES, assignFolderTints, getFolderGuides } from "./folder-appearance";

describe("assignFolderTints", () => {
  it("폴더마다 서로 다른 색을 줘야 한다", () => {
    const tints = assignFolderTints(["a", "b", "c"], new Map());

    expect(new Set(tints.values()).size).toBe(3);
  });

  it("순서를 바꾸거나 앞 폴더를 지워도 남은 폴더의 색은 그대로여야 한다", () => {
    const before = assignFolderTints(["a", "b", "c"], new Map());
    const after = assignFolderTints(["c", "b"], before);

    expect(after.get("b")).toBe(before.get("b"));
    expect(after.get("c")).toBe(before.get("c"));
    expect(after.has("a")).toBe(false);
  });

  it("새 폴더에는 지금 가장 덜 쓰인 색을 줘야 한다", () => {
    const before = assignFolderTints(["a", "b", "c"], new Map());
    const afterRemoval = assignFolderTints(["b", "c"], before);

    expect(assignFolderTints(["b", "c", "d"], afterRemoval).get("d")).toBe(before.get("a"));
  });

  it("색보다 폴더가 많아도 빠짐없이 색을 줘야 한다", () => {
    const keys = Array.from({ length: FOLDER_TINT_HUES.length + 2 }, (_, index) => String(index));
    const tints = assignFolderTints(keys, new Map());

    expect(keys.every((key) => FOLDER_TINT_HUES.includes(tints.get(key) ?? -1))).toBe(true);
  });
});

describe("getFolderGuides", () => {
  it("형제 가운데 마지막 폴더에서만 선이 안쪽으로 꺾여야 한다", () => {
    expect(getFolderGuides(["banners", "components"])).toEqual([
      { depth: 1, isLast: false, openLevels: [] },
      { depth: 1, isLast: true, openLevels: [] },
    ]);
  });

  it("안쪽 폴더 옆으로 바깥 폴더의 선이 끊기지 않고 지나가야 한다", () => {
    const guides = getFolderGuides(["a", "a/x", "a/y", "b"]);

    expect(guides[0].isLast).toBe(false);
    expect(guides[1]).toEqual({ depth: 2, isLast: false, openLevels: [1] });
    expect(guides[2]).toEqual({ depth: 2, isLast: true, openLevels: [1] });
    expect(guides[3].isLast).toBe(true);
  });

  it("바깥 폴더가 마지막이면 안쪽 폴더 옆에 선을 남기지 않아야 한다", () => {
    expect(getFolderGuides(["a", "a/x"])[1]).toEqual({ depth: 2, isLast: true, openLevels: [] });
  });

  it("3단계보다 깊으면 3단계 자리에 맞춰야 한다", () => {
    const guides = getFolderGuides(["a", "a/b", "a/b/c", "a/b/c/d"]);

    expect(guides.map(({ depth }) => depth)).toEqual([1, 2, 3, 3]);
    expect(guides[2].isLast).toBe(false);
  });

  it("폴더 바로 아래 파일 옆에도 안쪽 폴더로 내려가는 선을 이어야 한다", () => {
    expect(getFolderGuides(["", "a", "a/x", "b"]).map(({ childLevel }) => childLevel)).toEqual([1, 2, undefined, undefined]);
    // 3단계부터는 같은 자리에 놓이므로 안쪽으로 새 선을 내지 않습니다.
    expect(getFolderGuides(["a/b/c", "a/b/c/d"])[0].childLevel).toBeUndefined();
  });

  it("하위 폴더가 없으면 빈 결과여야 한다", () => {
    expect(getFolderGuides([])).toEqual([]);
  });
});
