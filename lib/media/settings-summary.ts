import { isLossyFormat } from "@/lib/image/encoders";
import type { ImageProcessOptions, VideoProcessOptions } from "@/types/media";

export type SettingsSummary = { format: string; quality: string };

/** 지금 설정으로 변환할 때 실제로 쓰이는 형식과 품질. 무시되는 값은 보여주지 않습니다. */
export function getImageSettingsSummary({ outputFormat, quality, compression }: ImageProcessOptions): SettingsSummary {
  return { format: outputFormat.toUpperCase(), quality: getImageQuality() };

  function getImageQuality() {
    if (!isLossyFormat(outputFormat)) {
      return "무손실";
    }

    return compression.mode === "targetSize" && compression.targetSizeKb !== undefined
      ? `목표 ${compression.targetSizeKb} KB`
      : String(quality);
  }
}

export function getVideoSettingsSummary({ outputFormat, targetSizeKb, crf, bitrateKbps }: VideoProcessOptions): SettingsSummary {
  return { format: outputFormat.toUpperCase(), quality: getVideoQuality() };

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
