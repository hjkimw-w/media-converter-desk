import { beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_IMAGE_OPTIONS } from "@/constants/media";
import { useMediaStore } from "./media-store";
import type { ImageProcessOptions, UploadedMedia } from "@/types/media";

describe("useMediaStore", () => {
  beforeEach(() => {
    Object.defineProperty(URL, "revokeObjectURL", {
      configurable: true,
      value: vi.fn(),
    });
    useMediaStore.setState({
      items: [],
      selectedId: undefined,
    });
  });

  it("normalizes result size from the downloadable blob size", () => {
    const blob = new Blob(["actual-download-bytes"], { type: "image/webp" });
    const item = {
      id: "sample",
      file: new File(["x"], "sample.png", { type: "image/png" }),
      type: "image",
      name: "sample.png",
      size: 1024,
      mimeType: "image/png",
      objectUrl: "blob:sample",
      status: "idle",
      progress: 0,
      warnings: [],
    } as UploadedMedia;

    useMediaStore.setState({ items: [item], selectedId: "sample" });
    useMediaStore.getState().setResult("sample", {
      blob,
      objectUrl: "blob:result",
      outputName: "sample.webp",
      size: 1,
      mimeType: "image/webp",
      savedBytes: 0,
    });

    expect(useMediaStore.getState().items[0].result?.size).toBe(blob.size);
  });

  it("keeps a renamed converted item downloadable with the renamed filename", () => {
    const blob = new Blob(["converted"], { type: "image/webp" });
    const item = {
      id: "sample",
      file: new File(["x"], "sample.png", { type: "image/png" }),
      type: "image",
      name: "sample.png",
      size: 1024,
      mimeType: "image/png",
      objectUrl: "blob:sample",
      metadata: {
        width: 640,
        height: 480,
        format: "png",
        hasAlpha: true,
      },
      status: "completed",
      progress: 100,
      result: {
        blob,
        objectUrl: "blob:result",
        outputName: "sample.webp",
        size: blob.size,
        mimeType: "image/webp",
        width: 320,
        height: 240,
        savedBytes: 0,
      },
      warnings: [],
    } as UploadedMedia;

    useMediaStore.setState({ items: [item], selectedId: "sample" });
    useMediaStore.getState().updateItemName("sample", "client-delivery.png");

    const renamedItem = useMediaStore.getState().items[0];

    expect(renamedItem.name).toBe("client-delivery.png");
    expect(renamedItem.result?.outputName).toBe("client-delivery.webp");
  });
});

describe("updateImageOptions", () => {
  beforeEach(() => {
    useMediaStore.setState({ imageOptions: DEFAULT_IMAGE_OPTIONS });
  });

  const update = (options: Partial<ImageProcessOptions>) => {
    useMediaStore.getState().updateImageOptions(options);

    return useMediaStore.getState().imageOptions.quality;
  };

  it("품질을 고치지 않았을 때 형식을 바꾸면 그 형식의 추천 품질로 바뀌어야 한다", () => {
    expect(update({ outputFormat: "avif" })).toBe(60);
    expect(update({ outputFormat: "jpg" })).toBe(80);
  });

  it("품질을 쓰지 않는 PNG를 거쳐도 다음 형식의 추천 품질을 찾아야 한다", () => {
    update({ outputFormat: "avif" });
    update({ outputFormat: "png" });

    expect(update({ outputFormat: "webp" })).toBe(80);
  });

  it("직접 고친 품질은 형식을 바꿔도 그대로여야 한다", () => {
    update({ quality: 72 });

    expect(update({ outputFormat: "avif" })).toBe(72);
    expect(update({ outputFormat: "png" })).toBe(72);
    expect(update({ outputFormat: "jpg" })).toBe(72);
  });

  it("같은 형식에서 다른 설정만 바꾸면 품질을 건드리지 않아야 한다", () => {
    expect(update({ backgroundColor: "#000000" })).toBe(80);
  });
});
