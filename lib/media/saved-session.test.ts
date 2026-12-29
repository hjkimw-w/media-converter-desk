import { beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_IMAGE_OPTIONS, DEFAULT_VIDEO_OPTIONS } from "@/constants/media";
import { groupMediaByFolder, getMediaSubfolderPath, markFilesAsFolderUpload } from "@/lib/media/folders";
import type { UploadedMedia } from "@/types/media";
import { MAX_SAVED_BYTES, createSessionSaver, type SessionState } from "./saved-session";
import { getResultKey } from "./session-database";
import { createMemoryDatabase } from "./session-database.fake";

describe("createSessionSaver", () => {
  beforeEach(() => {
    Object.defineProperty(URL, "createObjectURL", { configurable: true, value: vi.fn((file: File) => `blob:${file.name}`) });
  });

  function setup() {
    const database = createMemoryDatabase();
    const onSaved = vi.fn();
    const saver = createSessionSaver({ database, sessionId: "tab", onSaved });
    /** 새로고침한 것처럼, 저장된 내용만으로 다시 만든 상태. */
    const reload = async () => {
      const saved = await database.load("tab");

      return saved && createSessionSaver({ database, sessionId: "tab", onSaved }).restore(saved);
    };

    return { database, onSaved, reload, saver };
  }

  it("다시 불러왔을 때 파일·폴더 구조·변환 결과·설정이 그대로여야 한다", async () => {
    const { reload, saver } = setup();
    const folderFile = createFile("photo.png");
    Object.defineProperty(folderFile, "webkitRelativePath", { configurable: true, value: "Trip/day1/photo.png" });
    markFilesAsFolderUpload([folderFile], { id: "folder:Trip:1", label: "여행" });

    await saver.save(
      createState([createItem("a", { file: folderFile, result: createResult("photo.webp") }), createItem("b")], {
        archiveName: "내 결과",
        imageOptions: { ...DEFAULT_IMAGE_OPTIONS, outputFormat: "avif" },
        selectedId: "b",
      }),
    );
    const restored = await reload();

    expect(restored).toMatchObject({ archiveName: "내 결과", selectedId: "b", imageOptions: { outputFormat: "avif" } });
    expect(restored?.items.map((item) => item.id)).toEqual(["a", "b"]);
    expect(groupMediaByFolder(restored?.items ?? [])[0]).toMatchObject({ key: "folder:Trip:1", label: "여행" });
    expect(getMediaSubfolderPath(restored!.items[0].file)).toBe("day1");
    expect(restored?.items[0]).toMatchObject({ status: "completed", progress: 100, objectUrl: "blob:photo.png" });
    expect(restored?.items[0].result).toMatchObject({ outputName: "photo.webp" });
    expect(restored?.items[0].result?.blob).toBeInstanceOf(Blob);
  });

  it("예전에 저장된 기본 zip 이름은 직접 입력한 값으로 되살리지 않아야 한다", async () => {
    const { reload, saver } = setup();

    await saver.save(createState([createItem("a")], { archiveName: "converted-media-results" }));

    expect((await reload())?.archiveName).toBe("");
  });

  it("변환하던 중에 새로고침하면 다시 변환할 수 있는 상태로 돌아와야 한다", async () => {
    const { reload, saver } = setup();

    await saver.save(createState([createItem("a", { progress: 40, status: "processing" })]));

    expect((await reload())?.items[0]).toMatchObject({ status: "idle", progress: 0 });
  });

  it("이름이나 진행 상태만 바뀔 때 파일을 다시 저장하지 않아야 한다", async () => {
    const { database, saver } = setup();
    const item = createItem("a");

    await saver.save(createState([item]));
    await saver.save(createState([{ ...item, name: "새 이름.png" }]));
    await saver.save(createState([{ ...item, name: "새 이름.png", progress: 50 }]));

    expect(database.writes.flatMap(({ blobs }) => blobs)).toHaveLength(1);
    // 진행률은 저장하지 않으므로 마지막 호출은 쓰기 자체가 없어야 합니다.
    expect(database.writes).toHaveLength(2);
  });

  it("다시 변환한 결과를 저장하지 못하면 이전 이미지에 새 결과의 정보를 붙이지 않아야 한다", async () => {
    const { database, reload, saver } = setup();
    const item = createItem("a", { result: createResult("a.webp") });
    const converted = { ...item, result: createResult("a.png") };

    await saver.save(createState([item]));
    database.rejectBlob(getResultKey("a"), new DOMException("full", "QuotaExceededError"));
    await saver.save(createState([converted]));
    await saver.save(createState([converted], { archiveName: "새 이름" }));

    const [restored] = (await reload())?.items ?? [];

    expect(restored.status).toBe("idle");
    expect(restored.result).toBeUndefined();
  });

  it("항목을 지우면 저장된 파일과 결과도 지워야 한다", async () => {
    const { database, onSaved, reload, saver } = setup();

    await saver.save(createState([createItem("a", { result: createResult("a.webp") }), createItem("b")]));
    await saver.save(createState([]));

    expect(database.blobs.size).toBe(0);
    expect(await reload()).toBeUndefined();
    expect(onSaved).toHaveBeenLastCalledWith({ hasSavedFiles: false, unsavedCount: 0 });
  });

  it("한도를 넘는 파일은 건너뛰고 몇 개를 저장하지 못했는지 알려야 한다", async () => {
    const { onSaved, reload, saver } = setup();
    const huge = createFile("huge.mp4");
    Object.defineProperty(huge, "size", { value: MAX_SAVED_BYTES + 1 });

    await saver.save(createState([createItem("huge", { file: huge }), createItem("b")]));

    expect((await reload())?.items.map((item) => item.id)).toEqual(["b"]);
    expect(onSaved).toHaveBeenLastCalledWith({ hasSavedFiles: true, unsavedCount: 1 });
  });

  it("읽을 수 없는 파일이 하나 섞여 있어도 나머지는 저장해야 한다", async () => {
    const { database, onSaved, reload, saver } = setup();
    database.rejectBlob("file:bad", new DOMException("changed on disk", "NotReadableError"));

    await saver.save(createState([createItem("a"), createItem("bad"), createItem("b")]));

    expect((await reload())?.items.map((item) => item.id)).toEqual(["a", "b"]);
    expect(onSaved).toHaveBeenLastCalledWith({ hasSavedFiles: true, unsavedCount: 1 });
  });

  it("저장 공간이 차면 더 시도하지 않다가, 항목을 지우면 다시 저장해야 한다", async () => {
    const { database, onSaved, saver } = setup();
    const [first, second] = [createItem("a"), createItem("b")];
    await saver.save(createState([first]));
    database.rejectBlob("file:b", new DOMException("full", "QuotaExceededError"));

    await saver.save(createState([first, second]));
    const attempts = database.attempts;
    await saver.save(createState([first, second]));
    expect(database.attempts).toBe(attempts);
    expect(onSaved).toHaveBeenLastCalledWith({ hasSavedFiles: true, unsavedCount: 1 });

    database.rejectBlob(undefined);
    await saver.save(createState([second]));
    expect([...database.blobs.keys()]).toEqual(["file:b"]);
    expect(onSaved).toHaveBeenLastCalledWith({ hasSavedFiles: true, unsavedCount: 0 });
  });
});

function createFile(name: string) {
  return new File(["content"], name, { type: "image/png" });
}

function createItem(id: string, overrides: Partial<UploadedMedia> = {}): UploadedMedia {
  const file = overrides.file ?? createFile(`${id}.png`);

  return {
    id,
    file,
    type: "image",
    name: file.name,
    size: file.size,
    mimeType: file.type,
    objectUrl: `blob:${id}`,
    status: overrides.result ? "completed" : "idle",
    progress: 0,
    warnings: [],
    ...overrides,
  };
}

function createResult(outputName: string) {
  return { blob: new Blob(["out"]), objectUrl: "blob:old", outputName, size: 3, mimeType: "image/webp", savedBytes: 4 };
}

function createState(items: UploadedMedia[], overrides: Partial<SessionState> = {}): SessionState {
  return {
    items,
    imageOptions: DEFAULT_IMAGE_OPTIONS,
    videoOptions: DEFAULT_VIDEO_OPTIONS,
    filenameTemplate: "{name}",
    archiveName: "results",
    ...overrides,
  };
}
