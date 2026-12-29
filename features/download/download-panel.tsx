"use client";

import { Button } from "@/components/ui/button";
import {
  CheckCircleIcon,
  ClockIcon,
  ConvertIcon,
  DownloadIcon,
  ErrorCircleIcon,
  SpinnerIcon,
  type IconComponent,
} from "@/components/ui/icons";
import { formatBytes } from "@/lib/media/format";
import { cn } from "@/lib/utils";

type DownloadPanelProps = {
  className?: string;
  selectedCount: number;
  selectedSize: number;
  convertedCount: number;
  pendingCount: number;
  failedCount: number;
  conversionCount: number;
  downloadableCount: number;
  isProcessing: boolean;
  onConvertSelected: () => void;
  onDownloadSelected: () => void;
};

export function DownloadPanel({
  className,
  selectedCount,
  selectedSize,
  convertedCount,
  pendingCount,
  failedCount,
  conversionCount,
  downloadableCount,
  isProcessing,
  onConvertSelected,
  onDownloadSelected,
}: DownloadPanelProps) {
  const isConvertDisabled = conversionCount === 0 || isProcessing;
  const isDownloadDisabled = downloadableCount === 0 || isProcessing;
  const helperText = getHelperText(selectedCount, downloadableCount, isProcessing);
  const hasSelection = selectedCount > 0;
  // 파란 버튼은 지금 할 일 하나에만 둡니다. 변환할 것이 남았으면 변환, 다 끝났으면 다운로드입니다.
  const isDownloadNext = conversionCount === 0 && downloadableCount > 0;

  return (
    <section
      aria-label="변환과 다운로드"
      data-testid="download-panel"
      className={cn(
        "safe-bottom bg-card pt-4 max-md:safe-x md:flex md:flex-wrap md:items-center md:justify-between md:gap-x-6 md:gap-y-3 md:rounded-lg md:px-5 md:py-4",
        className,
      )}
    >
      <div
        className={cn(
          "flex min-w-0 flex-wrap items-center justify-between gap-x-6 gap-y-1 max-md:mb-3 md:flex-1 md:justify-start",
          // 모바일에서 고른 것이 없으면 0뿐인 숫자 대신 목록에 자리를 줍니다.
          !hasSelection && "max-md:hidden",
        )}
      >
        <div aria-live="polite" className={cn(!hasSelection && "sr-only")} data-testid="download-selection-summary">
          {hasSelection ? (
            <>
              <p className="flex items-baseline gap-2 whitespace-nowrap">
                <span className="text-base font-bold leading-6 text-ink">{selectedCount}개 선택됨</span>
                <span className="text-sm text-muted-foreground">{formatBytes(selectedSize)}</span>
              </p>
              <p className="text-sm leading-5 text-muted-foreground max-md:sr-only">{helperText}</p>
            </>
          ) : (
            <span>선택된 항목 없음</span>
          )}
        </div>
        <div className="flex items-center gap-3" data-testid="download-status-row">
          <StatusPill icon={CheckCircleIcon} label="완료" tone="converted" value={convertedCount} />
          <StatusPill icon={ClockIcon} label="대기" tone="pending" value={pendingCount} />
          <StatusPill icon={ErrorCircleIcon} label="실패" tone="failed" value={failedCount} />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 md:w-[340px] md:shrink-0" data-testid="download-action-row">
        <Button
          className="px-3"
          disabled={isConvertDisabled}
          variant={isDownloadNext ? "secondary" : "default"}
          onClick={onConvertSelected}
        >
          {isProcessing ? (
            <>
              <SpinnerIcon className="animate-spin" />
              변환 중
            </>
          ) : (
            <>
              <ConvertIcon />
              {conversionCount > 0 ? `${conversionCount}개 변환하기` : "변환하기"}
            </>
          )}
        </Button>
        <Button
          className="px-3"
          disabled={isDownloadDisabled}
          variant={isDownloadNext ? "default" : "secondary"}
          onClick={onDownloadSelected}
        >
          <DownloadIcon />
          {downloadableCount > 0 ? `${downloadableCount}개 다운로드` : "다운로드"}
        </Button>
      </div>
    </section>
  );
}

const STATUS_ICON_CLASS = {
  converted: "text-success",
  pending: "text-warning",
  failed: "text-destructive",
};

function StatusPill({
  icon: Icon,
  tone,
  value,
  label,
}: {
  icon: IconComponent;
  tone: keyof typeof STATUS_ICON_CLASS;
  value: number;
  label: string;
}) {
  return (
    <p
      className="flex items-center gap-1 whitespace-nowrap text-sm font-medium text-body"
      data-testid={`status-pill-${tone}`}
    >
      {/* 0인 상태까지 색을 켜 두면 실패가 난 것처럼 보입니다. */}
      <Icon aria-hidden="true" className={cn("size-4", value > 0 ? STATUS_ICON_CLASS[tone] : "text-faint")} />
      {label} {value}
    </p>
  );
}

function getHelperText(selectedCount: number, downloadableCount: number, isProcessing: boolean) {
  if (isProcessing) {
    return "변환하고 있습니다.";
  }

  if (selectedCount === 0) {
    return "";
  }

  if (downloadableCount === 0) {
    return "먼저 선택 항목을 변환하세요.";
  }

  return "변환 완료 항목만 다운로드합니다.";
}
