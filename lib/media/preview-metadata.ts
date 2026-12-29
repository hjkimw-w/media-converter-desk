import type { ImageMetadata, UploadedMedia, VideoMetadata } from "@/types/media";
import { formatBytesWithExact, formatDuration, formatPercentChange } from "@/lib/media/format";

export type PreviewMetadataRow = {
  label: string;
  value: string;
};

export function buildPreviewMetadata(item: UploadedMedia) {
  return {
    before: buildBeforeMetadata(item),
    after: buildAfterMetadata(item),
  };
}

function buildBeforeMetadata(item: UploadedMedia): PreviewMetadataRow[] {
  if (item.type === "image" && item.metadata) {
    const metadata = item.metadata as ImageMetadata;

    return buildImageRows({
      fileName: item.name,
      fileSize: formatBytesWithExact(item.size),
      format: normalizeFormat(metadata.format) || formatFromNameOrMime(item.name, item.mimeType),
      mime: item.mimeType || "알 수 없음",
      dimensions: formatDimensions(metadata.width, metadata.height),
      alpha: formatAlpha(metadata.hasAlpha),
      change: "원본",
    });
  }

  if (item.type === "video" && item.metadata) {
    const metadata = item.metadata as VideoMetadata;

    return buildVideoRows({
      fileName: item.name,
      fileSize: formatBytesWithExact(item.size),
      format: formatFromNameOrMime(item.name, item.mimeType),
      mime: item.mimeType || "알 수 없음",
      dimensions: formatDimensions(metadata.width, metadata.height),
      duration: formatDuration(metadata.duration),
      fps: metadata.fps ? String(metadata.fps) : "알 수 없음",
      audio: formatAudio(metadata.hasAudio),
      change: "원본",
    });
  }

  return buildFallbackRows(item);
}

function buildAfterMetadata(item: UploadedMedia): PreviewMetadataRow[] {
  if (!item.result) {
    return buildPlaceholderRows(item.type);
  }

  if (item.type === "image") {
    return buildImageRows({
      fileName: item.result.outputName,
      fileSize: formatBytesWithExact(item.result.size),
      format: formatFromNameOrMime(item.result.outputName, item.result.mimeType),
      mime: item.result.mimeType || "알 수 없음",
      dimensions: formatDimensions(item.result.width, item.result.height),
      alpha: "알 수 없음",
      change: formatPercentChange(item.size, item.result.size),
    });
  }

  const sourceVideoMetadata = item.metadata as VideoMetadata | undefined;

  return buildVideoRows({
    fileName: item.result.outputName,
    fileSize: formatBytesWithExact(item.result.size),
    format: formatFromNameOrMime(item.result.outputName, item.result.mimeType),
    mime: item.result.mimeType || "알 수 없음",
    dimensions: formatDimensions(item.result.width, item.result.height),
    duration: formatDuration(item.result.duration ?? sourceVideoMetadata?.duration),
    fps: sourceVideoMetadata?.fps ? String(sourceVideoMetadata.fps) : "알 수 없음",
    audio: formatAudio(sourceVideoMetadata?.hasAudio),
    change: formatPercentChange(item.size, item.result.size),
  });
}

function buildImageRows(values: {
  fileName: string;
  fileSize: string;
  format: string;
  mime: string;
  dimensions: string;
  alpha: string;
  change: string;
}): PreviewMetadataRow[] {
  return [
    { label: "파일 이름", value: values.fileName },
    { label: "용량", value: values.fileSize },
    { label: "형식", value: values.format },
    { label: "MIME", value: values.mime },
    { label: "해상도", value: values.dimensions },
    { label: "투명도", value: values.alpha },
    { label: "변화", value: values.change },
  ];
}

function buildVideoRows(values: {
  fileName: string;
  fileSize: string;
  format: string;
  mime: string;
  dimensions: string;
  duration: string;
  fps: string;
  audio: string;
  change: string;
}): PreviewMetadataRow[] {
  return [
    { label: "파일 이름", value: values.fileName },
    { label: "용량", value: values.fileSize },
    { label: "형식", value: values.format },
    { label: "MIME", value: values.mime },
    { label: "해상도", value: values.dimensions },
    { label: "길이", value: values.duration },
    { label: "FPS", value: values.fps },
    { label: "오디오", value: values.audio },
    { label: "변화", value: values.change },
  ];
}

function buildPlaceholderRows(mediaType: UploadedMedia["type"]): PreviewMetadataRow[] {
  if (mediaType === "video") {
    return buildVideoRows({
      fileName: "변환 후 표시",
      fileSize: "-",
      format: "-",
      mime: "-",
      dimensions: "-",
      duration: "-",
      fps: "-",
      audio: "-",
      change: "-",
    });
  }

  return buildImageRows({
    fileName: "변환 후 표시",
    fileSize: "-",
    format: "-",
    mime: "-",
    dimensions: "-",
    alpha: "-",
    change: "-",
  });
}

function buildFallbackRows(item: UploadedMedia): PreviewMetadataRow[] {
  if (item.type === "video") {
    return buildVideoRows({
      fileName: item.name,
      fileSize: formatBytesWithExact(item.size),
      format: formatFromNameOrMime(item.name, item.mimeType),
      mime: item.mimeType || "알 수 없음",
      dimensions: "-",
      duration: "-",
      fps: "-",
      audio: "-",
      change: "원본",
    });
  }

  return buildImageRows({
    fileName: item.name,
    fileSize: formatBytesWithExact(item.size),
    format: formatFromNameOrMime(item.name, item.mimeType),
    mime: item.mimeType || "알 수 없음",
    dimensions: "-",
    alpha: "-",
    change: "원본",
  });
}

function formatDimensions(width?: number, height?: number) {
  if (!width || !height) {
    return "-";
  }

  return `${width} x ${height}`;
}

function normalizeFormat(format?: string) {
  return format?.replace(/^\./, "").toUpperCase() ?? "";
}

function formatFromNameOrMime(name?: string, mimeType?: string) {
  const extension = name?.split(".").pop();
  const mimeFormat = mimeType?.split("/").pop();

  return normalizeFormat(extension || mimeFormat) || "알 수 없음";
}

function formatAlpha(hasAlpha?: boolean) {
  if (hasAlpha === undefined) {
    return "알 수 없음";
  }

  return hasAlpha ? "있음" : "없음";
}

function formatAudio(hasAudio?: boolean) {
  if (hasAudio === undefined) {
    return "알 수 없음";
  }

  return hasAudio ? "있음" : "없음";
}
