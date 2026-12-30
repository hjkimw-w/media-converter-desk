import { DEFAULT_QUALITY_BY_FORMAT, DEFAULT_VIDEO_OPTIONS } from "@/constants/media";
import { isLossyFormat } from "@/lib/image/encoders";
import type { ImageOutputFormat, ImageProcessOptions, VideoProcessOptions } from "@/types/media";

export type SettingsSummary = {
  format: string;
  quality: string;
  /** 고른 형식의 기본 품질이 어떤 값인지 알려주는 한 줄. */
  note: string;
};

/** 비교는 사진 12장을 이 앱의 기본 품질로 변환해 용량과 SSIM을 잰 결과입니다. */
const IMAGE_QUALITY_NOTES: Record<ImageOutputFormat, string> = {
  jpg: `JPG 기본 품질 ${DEFAULT_QUALITY_BY_FORMAT.jpg}. 낮출수록 작아지지만 글자 주변이 번집니다.`,
  png: "PNG는 무손실이라 품질 값이 없습니다. 원본 화질 그대로입니다.",
  webp: `WEBP 기본 품질 ${DEFAULT_QUALITY_BY_FORMAT.webp}. JPG 80과 화질이 비슷하고 용량은 더 작습니다.`,
  avif: `AVIF 기본 품질 ${DEFAULT_QUALITY_BY_FORMAT.avif}. WEBP 80과 화질이 비슷하고 용량은 더 작습니다.`,
};

/** 품질 숫자가 실제 변환에 쓰이는지 여부. 무손실이거나 목표 용량에 맞출 때는 쓰이지 않습니다. */
export function usesImageQuality({ outputFormat, compression }: ImageProcessOptions): boolean {
  return isLossyFormat(outputFormat) && !(compression.mode === "targetSize" && compression.targetSizeKb !== undefined);
}

/** 지금 설정으로 변환할 때 실제로 쓰이는 형식과 품질. 무시되는 값은 보여주지 않습니다. */
export function getImageSettingsSummary(options: ImageProcessOptions): SettingsSummary {
  const { outputFormat, quality, compression } = options;
  const format = outputFormat.toUpperCase();

  if (isLossyFormat(outputFormat) && !usesImageQuality(options)) {
    return {
      format,
      quality: "자동",
      note: `목표 ${compression.targetSizeKb} KB에 맞춰 품질을 정합니다. 변환 설정에서 바꿉니다.`,
    };
  }

  return { format, quality: isLossyFormat(outputFormat) ? String(quality) : "무손실", note: IMAGE_QUALITY_NOTES[outputFormat] };
}

export function getVideoSettingsSummary({ outputFormat, targetSizeKb, crf, bitrateKbps }: VideoProcessOptions): SettingsSummary {
  return {
    format: outputFormat.toUpperCase(),
    quality: getVideoQuality(),
    note: `기본 품질 CRF ${DEFAULT_VIDEO_OPTIONS.crf}. 낮을수록 화질이 좋고 용량은 커집니다.`,
  };

  function getVideoQuality() {
    if (targetSizeKb) {
      return `목표 ${targetSizeKb} KB`;
    }

    if (crf !== undefined) {
      return `CRF ${crf}`;
    }

    return bitrateKbps === undefined ? "기본값" : `${bitrateKbps} kbps`;
  }
}
