import { describe, expect, it } from "vitest";
import { DEFAULT_IMAGE_OPTIONS, DEFAULT_VIDEO_OPTIONS } from "@/constants/media";
import { getImageSettingsSummary, getVideoSettingsSummary } from "./settings-summary";

describe("getImageSettingsSummary", () => {
  it("형식과 품질을 짧게 알려야 한다", () => {
    expect(getImageSettingsSummary(DEFAULT_IMAGE_OPTIONS)).toEqual({ format: "WEBP", quality: "80" });
  });

  it("목표 용량에 맞추는 중이면 품질 대신 목표를 알려야 한다", () => {
    const compression = { ...DEFAULT_IMAGE_OPTIONS.compression, mode: "targetSize" as const };

    expect(getImageSettingsSummary({ ...DEFAULT_IMAGE_OPTIONS, compression: { ...compression, targetSizeKb: 200 } }).quality).toBe("목표 200 KB");
    // 목표를 아직 적지 않았으면 실제 변환도 품질 값으로 합니다.
    expect(getImageSettingsSummary({ ...DEFAULT_IMAGE_OPTIONS, compression }).quality).toBe("80");
  });

  it("무손실 형식은 품질 값이 쓰이지 않으므로 무손실로 알려야 한다", () => {
    expect(getImageSettingsSummary({ ...DEFAULT_IMAGE_OPTIONS, outputFormat: "png" })).toEqual({ format: "PNG", quality: "무손실" });
  });
});

describe("getVideoSettingsSummary", () => {
  it("영상은 CRF를, 없으면 비트레이트를 품질로 알려야 한다", () => {
    expect(getVideoSettingsSummary(DEFAULT_VIDEO_OPTIONS)).toEqual({ format: "MP4", quality: "CRF 26" });
    expect(getVideoSettingsSummary({ ...DEFAULT_VIDEO_OPTIONS, crf: undefined }).quality).toBe("1600 kbps");
  });

  it("목표 용량이 있으면 그것을 먼저 알려야 한다", () => {
    expect(getVideoSettingsSummary({ ...DEFAULT_VIDEO_OPTIONS, targetSizeKb: 5000 }).quality).toBe("목표 5000 KB");
  });
});
