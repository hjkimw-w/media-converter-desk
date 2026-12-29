"use client";

import type { ReactNode } from "react";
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
import { SlotNumber } from "@/components/ui/slot-number";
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
  /** 바 맨 위에 놓는 내용. 모바일의 작은 미리보기에 씁니다. */
  children?: ReactNode;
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
  children,
  onConvertSelected,
  onDownloadSelected,
}: DownloadPanelProps) {
  const isConvertDisabled = conversionCount === 0 || isProcessing;
  const isDownloadDisabled = downloadableCount === 0 || isProcessing;
  const helperText = getHelperText({ convertedCount, downloadableCount, isProcessing, selectedCount });
  const hasSelection = selectedCount > 0;
  // 파란 버튼은 지금 할 일 하나에만 둡니다. 변환할 것이 남았으면 변환, 다 끝났으면 다운로드입니다.
  const isDownloadNext = conversionCount === 0 && downloadableCount > 0;

  // 세 숫자 모두 선택 개수를 넘지 못하므로 그 자릿수만큼 자리를 잡아 둡니다.
  const countWidth = `${String(selectedCount).length}ch`;

  /*
   * 한 줄로 놓을지 두 줄로 쌓을지는 내용 길이가 아니라 바 너비로만 정합니다.
   * 내용에 따라 줄이 바뀌면 고르거나 변환할 때마다 바 높이가 달라져 목록과 미리보기가 함께 밀립니다.
   */
  return (
    <section
      aria-label="변환과 다운로드"
      data-testid="download-panel"
      className={cn(
        "safe-bottom flex flex-col gap-3 bg-card pt-3 [container-type:inline-size] max-md:safe-x md:rounded-lg md:px-5 md:py-4",
        className,
      )}
    >
      {children}
      <div className="flex flex-col gap-3 [@container_(min-width:600px)]:flex-row [@container_(min-width:600px)]:items-center [@container_(min-width:600px)]:gap-6">
        <div className="flex h-6 min-w-0 items-center justify-between gap-3 [@container_(min-width:600px)]:h-12 [@container_(min-width:600px)]:flex-1 [@container_(min-width:600px)]:flex-col [@container_(min-width:600px)]:items-start [@container_(min-width:600px)]:gap-1">
          <p
            aria-live="polite"
            className="flex h-6 min-w-0 max-w-full flex-wrap items-baseline gap-2 overflow-hidden whitespace-nowrap text-sm text-muted-foreground"
            data-testid="download-selection-summary"
          >
            {hasSelection ? (
              <>
                <span className="text-base font-bold leading-6 text-ink">{selectedCount}개 선택됨</span>
                {/* 폭이 모자라면 다음 줄로 넘어가 통째로 가려집니다. 반쯤 잘린 숫자는 틀린 값으로 읽힙니다. */}
                <span>{formatBytes(selectedSize)}</span>
                <span className="sr-only [@container_(min-width:760px)]:not-sr-only">{helperText}</span>
              </>
            ) : (
              <span className="leading-6">선택된 항목 없음</span>
            )}
          </p>
          <div className="flex shrink-0 items-center gap-3 max-[359px]:gap-2" data-testid="download-status-row">
            <StatusPill countWidth={countWidth} icon={CheckCircleIcon} label="완료" tone="converted" value={convertedCount} />
            <StatusPill countWidth={countWidth} icon={ClockIcon} label="대기" tone="pending" value={pendingCount} />
            <StatusPill countWidth={countWidth} icon={ErrorCircleIcon} label="실패" tone="failed" value={failedCount} />
          </div>
        </div>
        <div
          className="grid grid-cols-2 gap-2 [@container_(min-width:600px)]:w-[340px] [@container_(min-width:600px)]:shrink-0"
          data-testid="download-action-row"
        >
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
      </div>
    </section>
  );
}

const STATUS_TONE_CLASS = {
  converted: "text-success-deep",
  pending: "text-warning-deep",
  failed: "text-destructive-deep",
};

function StatusPill({
  countWidth,
  icon: Icon,
  tone,
  value,
  label,
}: {
  countWidth: string;
  icon: IconComponent;
  tone: keyof typeof STATUS_TONE_CLASS;
  value: number;
  label: string;
}) {
  // 0인 상태까지 색을 켜 두면 실패가 난 것처럼 보입니다.
  const toneClass = value > 0 ? STATUS_TONE_CLASS[tone] : "text-faint";

  return (
    <p
      className="flex items-center gap-1 whitespace-nowrap text-sm leading-5 text-muted-foreground max-sm:text-[13px]"
      data-testid={`status-pill-${tone}`}
    >
      <Icon aria-hidden="true" className={cn("size-4 max-md:hidden", toneClass)} />
      {label}{" "}
      <SlotNumber className={cn("font-semibold", toneClass)} minWidth={countWidth} value={value} />
    </p>
  );
}

function getHelperText({
  convertedCount,
  downloadableCount,
  isProcessing,
  selectedCount,
}: Pick<DownloadPanelProps, "convertedCount" | "downloadableCount" | "isProcessing" | "selectedCount">) {
  if (isProcessing) {
    return "변환하고 있습니다.";
  }

  if (selectedCount === 0) {
    return "";
  }

  if (downloadableCount === 0) {
    return "먼저 선택 항목을 변환하세요.";
  }

  // 받을 결과가 완료 수보다 많으면, 그 차이는 이전 설정으로 만든 결과입니다.
  if (downloadableCount > convertedCount) {
    return "새 설정으로 받으려면 다시 변환하세요.";
  }

  return "변환 완료 항목만 다운로드합니다.";
}
