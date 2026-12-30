import { describe, expect, it } from "vitest";
import { DEFAULT_IMAGE_OPTIONS, DEFAULT_VIDEO_OPTIONS } from "@/constants/media";
import { getImageSettingsSummary, getVideoSettingsSummary } from "./settings-summary";

describe("getImageSettingsSummary", () => {
  it("형식과 품질을 짧게 알려야 한다", () => {
    expect(getImageSettingsSummary(DEFAULT_IMAGE_OPTIONS)).toMatchObject({ format: "WEBP", quality: "80" });
  });

  it.each([
    ["jpg", 80],
    ["webp", 80],
    ["avif", 60],
  ] as const)("%s를 고르면 기본 품질 %i을 설명해야 한다", (outputFormat, defaultQuality) => {
    const { note } = getImageSettingsSummary({ ...DEFAULT_IMAGE_OPTIONS, outputFormat, quality: 35 });

    // 지금 값이 아니라 기본값을 알려야, 바꾼 뒤에도 원래 값을 알 수 있습니다.
    expect(note).toContain(`${outputFormat.toUpperCase()} 기본 품질 ${defaultQuality}.`);
  });

  it("목표 용량에 맞추는 중이면 품질은 자동이고 목표를 설명해야 한다", () => {
    const compression = { ...DEFAULT_IMAGE_OPTIONS.compression, mode: "targetSize" as const };
    const summary = getImageSettingsSummary({ ...DEFAULT_IMAGE_OPTIONS, compression: { ...compression, targetSizeKb: 200 } });

    expect(summary.quality).toBe("자동");
    expect(summary.note).toContain("목표 200 KB");
    // 목표를 아직 적지 않았으면 실제 변환도 품질 값으로 합니다.
    expect(getImageSettingsSummary({ ...DEFAULT_IMAGE_OPTIONS, compression }).quality).toBe("80");
  });

  it("무손실 형식은 품질 값이 쓰이지 않으므로 무손실로 알려야 한다", () => {
    const summary = getImageSettingsSummary({ ...DEFAULT_IMAGE_OPTIONS, outputFormat: "png" });

    expect(summary).toMatchObject({ format: "PNG", quality: "무손실" });
    expect(summary.note).toContain("품질 값이 없습니다");
  });
});

describe("getVideoSettingsSummary", () => {
  it("영상은 CRF를, 없으면 비트레이트를 품질로 알려야 한다", () => {
    expect(getVideoSettingsSummary(DEFAULT_VIDEO_OPTIONS)).toMatchObject({ format: "MP4", quality: "CRF 26" });
    expect(getVideoSettingsSummary(DEFAULT_VIDEO_OPTIONS).note).toContain("기본 품질 CRF 26.");
    expect(getVideoSettingsSummary({ ...DEFAULT_VIDEO_OPTIONS, crf: undefined }).quality).toBe("1600 kbps");
  });

  it("목표 용량이 있으면 그것을 먼저 알려야 한다", () => {
    expect(getVideoSettingsSummary({ ...DEFAULT_VIDEO_OPTIONS, targetSizeKb: 5000 }).quality).toBe("목표 5000 KB");
  });
});
