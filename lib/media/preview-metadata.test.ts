import { describe, expect, it } from "vitest";
import { buildPreviewMetadata } from "./preview-metadata";
import type { UploadedMedia } from "@/types/media";

describe("buildPreviewMetadata", () => {
  it("returns before and after metadata rows for converted images", () => {
    const metadata = buildPreviewMetadata(createImageItem(true));
    const labels = ["파일 이름", "용량", "형식", "MIME", "해상도", "투명도", "변화"];

    expect(metadata.before).toEqual([
      { label: "파일 이름", value: "sample.png" },
      { label: "용량", value: "4.0 KB (4,096 bytes)" },
      { label: "형식", value: "PNG" },
      { label: "MIME", value: "image/png" },
      { label: "해상도", value: "640 x 480" },
      { label: "투명도", value: "있음" },
      { label: "변화", value: "원본" },
    ]);
    expect(metadata.after).toEqual([
      { label: "파일 이름", value: "sample-320x240.webp" },
      { label: "용량", value: "1.1 KB (1,153 bytes)" },
      { label: "형식", value: "WEBP" },
      { label: "MIME", value: "image/webp" },
      { label: "해상도", value: "320 x 240" },
      { label: "투명도", value: "알 수 없음" },
      { label: "변화", value: "71.9% 감소" },
    ]);
    expect(metadata.before.map((row) => row.label)).toEqual(labels);
    expect(metadata.after.map((row) => row.label)).toEqual(labels);
  });

  it("keeps the same after metadata order before conversion", () => {
    const metadata = buildPreviewMetadata(createImageItem(false));

    expect(metadata.after.map((row) => row.label)).toEqual(metadata.before.map((row) => row.label));
    expect(metadata.after).toEqual([
      { label: "파일 이름", value: "변환 후 표시" },
      { label: "용량", value: "-" },
      { label: "형식", value: "-" },
      { label: "MIME", value: "-" },
      { label: "해상도", value: "-" },
      { label: "투명도", value: "-" },
      { label: "변화", value: "-" },
    ]);
  });

  it("keeps the same metadata order for converted videos", () => {
    const metadata = buildPreviewMetadata(createVideoItem());
    const labels = ["파일 이름", "용량", "형식", "MIME", "해상도", "길이", "FPS", "오디오", "변화"];

    expect(metadata.before.map((row) => row.label)).toEqual(labels);
    expect(metadata.after.map((row) => row.label)).toEqual(labels);
    expect(metadata.before).toContainEqual({ label: "길이", value: "0:12" });
    expect(metadata.after).toContainEqual({ label: "길이", value: "0:12" });
    expect(metadata.before).toContainEqual({ label: "형식", value: "MP4" });
    expect(metadata.after).toContainEqual({ label: "형식", value: "WEBM" });
  });
});

function createImageItem(withResult: boolean) {
  return {
    id: "image",
    file: new File(["x".repeat(4096)], "sample.png", { type: "image/png" }),
    type: "image",
    name: "sample.png",
    size: 4096,
    mimeType: "image/png",
    objectUrl: "blob:sample",
    metadata: {
      width: 640,
      height: 480,
      format: "png",
      hasAlpha: true,
    },
    status: withResult ? "completed" : "idle",
    progress: withResult ? 100 : 0,
    result: withResult
      ? {
          blob: new Blob(["x".repeat(1153)], { type: "image/webp" }),
          objectUrl: "blob:result",
          outputName: "sample-320x240.webp",
          size: 1153,
          mimeType: "image/webp",
          width: 320,
          height: 240,
        }
      : undefined,
    warnings: [],
  } as UploadedMedia;
}

function createVideoItem() {
  return {
    id: "video",
    file: new File(["x"], "clip.mp4", { type: "video/mp4" }),
    type: "video",
    name: "clip.mp4",
    size: 2048,
    mimeType: "video/mp4",
    objectUrl: "blob:clip",
    metadata: {
      width: 1920,
      height: 1080,
      duration: 12,
      fps: 30,
      hasAudio: true,
    },
    status: "completed",
    progress: 100,
    result: {
      blob: new Blob(["x"], { type: "video/webm" }),
      objectUrl: "blob:result",
      outputName: "clip.webm",
      size: 1024,
      mimeType: "video/webm",
      width: 1280,
      height: 720,
      duration: 12,
      savedBytes: 0,
    },
    warnings: [],
  } as UploadedMedia;
}
