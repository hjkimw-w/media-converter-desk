"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type PointerEvent, type UIEvent } from "react";
import { IMAGE_OUTPUT_FORMATS } from "@/constants/media";
import type { ApiError, ImageProcessOptions, MediaWarning, UploadedMedia } from "@/types/media";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CompareGraphic } from "@/components/ui/graphics";
import {
  DoubleChevronLeftIcon,
  DoubleChevronRightIcon,
  DownloadIcon,
  ErrorCircleIcon,
  FitScreenIcon,
  GearIcon,
  ImageIcon,
  MinusIcon,
  PlusIcon,
  VideoIcon,
  WarningIcon,
} from "@/components/ui/icons";
import { formatBytes, formatPercentChange } from "@/lib/media/format";
import { buildPreviewMetadata, type PreviewMetadataRow } from "@/lib/media/preview-metadata";
import {
  MAX_PREVIEW_ZOOM,
  MIN_PREVIEW_ZOOM,
  anchorScroll,
  parseZoomInput,
  largeStepZoom,
  stepZoom,
  wheelZoom,
} from "@/lib/media/preview-zoom";
import { MOBILE_QUERY } from "@/hooks/use-media-query";
import { usesImageQuality, type SettingsSummary } from "@/lib/media/settings-summary";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Select } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { QualityGuideButton } from "./quality-guide-banner";
import { ZoomHint } from "./zoom-hint";

type PreviewPanelProps = {
  item?: UploadedMedia;
  /** 헤더 오른쪽 끝에 놓는 버튼. 모바일 시트의 닫기 버튼에 씁니다. */
  action?: React.ReactNode;
  /** 이 파일을 변환할 때 쓰는 형식과 품질. */
  settings?: SettingsSummary;
  /** 이미지 변환 설정. `onImageOptionsChange`와 함께 주면 형식과 품질을 여기서 바로 바꿀 수 있습니다. */
  imageOptions?: ImageProcessOptions;
  onImageOptionsChange?: (options: Partial<ImageProcessOptions>) => void;
  /** 변환이 끝난 파일의 결과를 내려받을 때. 없으면 버튼을 두지 않습니다. */
  onDownload?: (id: string) => void;
};

type PreviewPaneKey = "original" | "result";

const ZOOM_CENTER = { x: 0.5, y: 0.5 };
/** Firefox는 마우스 휠을 px이 아닌 줄 수로 알립니다. */
const WHEEL_LINE_PX = 25;

export function PreviewPanel({ item, action, settings, imageOptions, onDownload, onImageOptionsChange }: PreviewPanelProps) {
  /**
   * `anchor`는 배율이 바뀌어도 제자리에 있어야 할 지점입니다. 프레임의 왼쪽 위가 0, 오른쪽 아래가 1입니다.
   * `scroll`은 배율을 바꾸기 직전의 위치입니다. 축소한 뒤에 읽으면 브라우저가 줄어든 내용에 맞춰 이미 잘라 놓습니다.
   */
  const [{ anchor, scroll, zoom }, setView] = useState({ anchor: ZOOM_CENTER, scroll: { x: 0, y: 0 }, zoom: 100 });
  const appliedZoomRef = useRef(100);
  const previewFramesRef = useRef<Record<PreviewPaneKey, HTMLDivElement | null>>({
    original: null,
    result: null,
  });
  const panesRef = useRef<HTMLDivElement>(null);
  const setZoom = useCallback((update: (current: number) => number, nextAnchor = ZOOM_CENTER) => {
    const frame = previewFramesRef.current.original;
    const currentScroll = { x: frame?.scrollLeft ?? 0, y: frame?.scrollTop ?? 0 };

    setView((current) => ({ anchor: nextAnchor, scroll: currentScroll, zoom: update(current.zoom) }));
  }, []);
  const zoomByWheel = useCallback((event: WheelEvent) => {
    // 이미 시작된 바깥 스크롤이 이미지 위를 지나는 중이면 취소할 수 없는 이벤트로 옵니다. 이때는 그대로 스크롤되게 둡니다.
    const isBrowserScroll = !event.cancelable || Math.abs(event.deltaX) > Math.abs(event.deltaY);

    if (isBrowserScroll || event.ctrlKey || event.metaKey || window.matchMedia?.(MOBILE_QUERY).matches) {
      return;
    }

    event.preventDefault();
    const frame = event.currentTarget as HTMLDivElement;
    const { left, top } = frame.getBoundingClientRect();
    const pointer = { x: (event.clientX - left) / frame.clientWidth, y: (event.clientY - top) / frame.clientHeight };
    const delta = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? event.deltaY * WHEEL_LINE_PX : event.deltaY;

    setZoom((current) => wheelZoom(current, delta), pointer);
  }, [setZoom]);
  const syncPreviewPan = useCallback((sourceFrame: HTMLDivElement) => {
    const sourceMaxLeft = getScrollMax(sourceFrame, "x");
    const sourceMaxTop = getScrollMax(sourceFrame, "y");
    const leftRatio = sourceMaxLeft > 0 ? sourceFrame.scrollLeft / sourceMaxLeft : 0;
    const topRatio = sourceMaxTop > 0 ? sourceFrame.scrollTop / sourceMaxTop : 0;

    Object.values(previewFramesRef.current).forEach((frame) => {
      if (!frame || frame === sourceFrame) {
        return;
      }

      const targetMaxLeft = getScrollMax(frame, "x");
      const targetMaxTop = getScrollMax(frame, "y");

      frame.scrollLeft = sourceMaxLeft > 0 && targetMaxLeft > 0 ? leftRatio * targetMaxLeft : sourceFrame.scrollLeft;
      frame.scrollTop = sourceMaxTop > 0 && targetMaxTop > 0 ? topRatio * targetMaxTop : sourceFrame.scrollTop;
    });
  }, []);
  const setPreviewFrame = useCallback(
    (key: PreviewPaneKey, node: HTMLDivElement | null) => {
      previewFramesRef.current[key] = node;
      // React의 onWheel은 passive로 등록되어 페이지 스크롤을 막지 못합니다.
      node?.addEventListener("wheel", zoomByWheel, { passive: false });
      const otherFrame = previewFramesRef.current[key === "original" ? "result" : "original"];

      // 확대해서 옮겨 둔 채 변환이 끝나면, 새로 나타난 결과도 같은 곳을 보여야 합니다.
      if (node && otherFrame) {
        syncPreviewPan(otherFrame);
      }
    },
    [syncPreviewPan, zoomByWheel],
  );
  const setOriginalFrame = useCallback((node: HTMLDivElement | null) => setPreviewFrame("original", node), [setPreviewFrame]);
  const setResultFrame = useCallback((node: HTMLDivElement | null) => setPreviewFrame("result", node), [setPreviewFrame]);
  /*
   * 배율이 바뀌면 두 프레임의 스크롤을 기준 지점(버튼·단축키는 중앙, 스크롤은 마우스 위치)에 맞춰 다시 잡습니다.
   * 이미지 크기는 프레임 대비 zoom% 라 내용 길이가 배율에 정비례하므로,
   * scrollWidth를 재지 않고 배율 비만으로 정확히 보정됩니다.
   */
  useLayoutEffect(() => {
    const zooms = { fromZoom: appliedZoomRef.current, toZoom: zoom };

    appliedZoomRef.current = zoom;

    if (zooms.fromZoom === zooms.toZoom) {
      return;
    }

    Object.values(previewFramesRef.current).forEach((frame) => {
      if (!frame) {
        return;
      }

      frame.scrollLeft = anchorScroll({ ...zooms, scroll: scroll.x, viewport: frame.clientWidth, anchor: anchor.x });
      frame.scrollTop = anchorScroll({ ...zooms, scroll: scroll.y, viewport: frame.clientHeight, anchor: anchor.y });
    });
  }, [anchor, scroll, zoom]);

  /*
   * -, + 키로도 배율을 조절합니다(Shift와 함께 누르면 100%p). 마우스를 컨트롤까지 옮기지 않고
   * 확대/축소를 반복할 수 있어야 원본과 결과를 같은 지점에서 비교하기 쉽습니다.
   * 입력 칸에서는 글자를 가로채면 안 되고, Ctrl/⌘ 조합은 브라우저 확대라 넘깁니다.
   */
  const hasPreview = Boolean(item);

  useEffect(() => {
    if (!hasPreview) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || isTextEntryTarget(event.target)) {
        return;
      }

      const direction = ZOOM_SHORTCUT_DIRECTIONS[event.code] ?? ZOOM_SHORTCUT_DIRECTIONS[event.key];

      if (!direction) {
        return;
      }

      event.preventDefault();
      // Shift를 함께 누르면 큰 조정 버튼과 같은 100%p 걸음으로 움직입니다.
      const step = event.shiftKey ? largeStepZoom : stepZoom;

      setZoom((current) => step(current, direction));
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [hasPreview, setZoom]);

  if (!item) {
    return (
      <section
        data-testid="empty-preview-panel"
        className="flex min-h-0 flex-1 flex-col items-center justify-center overflow-y-auto rounded-lg bg-card p-6 text-center restoring:[&>*]:invisible"
      >
        <CompareGraphic className="mb-6" />
        <h2 className="text-xl font-bold leading-7 text-ink">미리보기</h2>
        <p className="mt-1 text-[15px] leading-6 text-body">파일을 추가하면 원본과 결과를 나란히 비교합니다.</p>
      </section>
    );
  }

  const metadata = buildPreviewMetadata(item);
  const isBusy = item.status === "pending" || item.status === "processing";
  const TypeIcon = item.type === "image" ? ImageIcon : VideoIcon;
  const zoomOut = () => setZoom((current) => stepZoom(current, -1));
  const zoomIn = () => setZoom((current) => stepZoom(current, 1));
  const zoomOutFast = () => setZoom((current) => largeStepZoom(current, -1));
  const zoomInFast = () => setZoom((current) => largeStepZoom(current, 1));
  const fitPreview = () => setZoom(() => 100);

  return (
    <section
      data-testid="preview-panel"
      className="relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg bg-card [container-type:inline-size] max-md:rounded-b-none"
    >
      {/*
        줄을 나눌지는 값 길이가 아닌 정해 둔 폭으로 정해, 설정이나 파일을 바꿔도 미리보기가 움직이지 않게 합니다.
        넓으면 모두 한 줄, 중간이면 설정과 확대 조절을 제목 아래에, 좁으면 그 둘도 나눕니다.
      */}
      <div className="flex shrink-0 flex-wrap items-center gap-x-2 gap-y-2 px-4 pt-4 sm:px-5 md:@min-[680px]:flex-nowrap md:@min-[680px]:items-start">
        <div className="flex min-w-0 flex-[1_1_100%] items-start gap-2 md:@min-[680px]:flex-1">
          <div className="min-w-0 flex-1">
            {/* 전체 이름은 아래 표에 있으므로 한 줄로 고정해, 파일을 바꿔도 미리보기 위치가 그대로이게 합니다. */}
            <h2 className="truncate text-lg font-bold leading-6 text-ink" title={item.name}>
              {item.name}
            </h2>
            <div className="mt-1 flex h-6 items-center gap-x-2 overflow-hidden whitespace-nowrap text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <TypeIcon className="size-4" />
                {item.type === "image" ? "이미지" : "영상"}
              </span>
              <span>{formatBytes(item.size)}</span>
            </div>
          </div>
          {/* 폭이 변하는 이름 칸 옆이라, 변환이 끝나 버튼이 나타나도 설정과 확대 조절은 움직이지 않습니다. */}
          {item.result && onDownload ? (
            <Button
              aria-label="결과 다운로드"
              className="px-2 max-md:-mt-2 md:self-center md:@min-[680px]:self-start"
              size="sm"
              title="결과 다운로드"
              variant="soft"
              onClick={() => onDownload(item.id)}
            >
              <DownloadIcon />
              {/* 모두 한 줄에 놓이지만 여유가 없는 폭에서는 아이콘만 남겨 파일 이름이 보일 자리를 지킵니다. */}
              <span className="md:@min-[680px]:@max-[812px]:hidden">다운로드</span>
            </Button>
          ) : null}
          {action}
        </div>
        <div className="grid w-full gap-x-2 gap-y-1.5 @min-[460px]:grid-cols-[auto_minmax(0,1fr)] md:@min-[680px]:w-auto">
          {settings ? (
            <SettingsSummaryList imageOptions={imageOptions} settings={settings} onImageOptionsChange={onImageOptionsChange} />
          ) : null}
          <PreviewZoomControls
            zoom={Math.round(zoom)}
            onFit={fitPreview}
            onZoomChange={(nextZoom) => setZoom(() => nextZoom)}
            onZoomIn={zoomIn}
            onZoomInFast={zoomInFast}
            onZoomOut={zoomOut}
            onZoomOutFast={zoomOutFast}
          />
        </div>
      </div>

      {/* 폭을 패널 기준으로 정해, 스크롤바가 생겨도 오른쪽 여백에만 놓이고 내용은 좁아지지 않습니다. */}
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-hidden overscroll-contain pb-5 pl-4 pt-3 sm:pl-5 [&>*]:w-[calc(100cqw-2rem)] sm:[&>*]:w-[calc(100cqw-2.5rem)]">
        {/* 이미지가 표와 알림을 뺀 나머지 높이만 쓰게 해, 아래 내용이 화면 밖으로 밀리지 않게 합니다. */}
        <div className="flex min-h-full shrink-0 flex-col">
          {/* basis는 0%가 아니라 0이어야 합니다. 바깥 높이가 정해져 있지 않으면 0%는 내용 크기로 풀려, 세로로 긴 이미지가 칸을 늘립니다. */}
          <div
            ref={panesRef}
            data-testid="preview-panes"
            className="grid shrink-0 gap-4 md:min-h-[300px] md:grow md:basis-0 md:auto-rows-fr md:landscape:min-h-[156px] md:landscape:grid-cols-2 xl:min-h-[156px] xl:grid-cols-2"
          >
            <PreviewPane testId="original" title="원본">
              <MediaPreview item={item} src={item.objectUrl} zoom={zoom} onFrameRef={setOriginalFrame} onPanChange={syncPreviewPan} />
            </PreviewPane>
            <PreviewPane testId="result" title="결과">
              {item.result ? (
                <MediaPreview
                  item={item}
                  src={item.result.objectUrl}
                  resultMimeType={item.result.mimeType}
                  zoom={zoom}
                  onFrameRef={setResultFrame}
                  onPanChange={syncPreviewPan}
                />
              ) : (
                <div
                  className={`${PREVIEW_FRAME_CLASS} flex-col items-center justify-center gap-3 p-6 text-center text-[15px] text-muted-foreground`}
                >
                  {isBusy ? (
                    <>
                      <p className="font-semibold text-ink">
                        변환하고 있습니다 <span className="text-link">{item.progress}%</span>
                      </p>
                      <Progress aria-label="변환 진행률" className="max-w-48" value={item.progress} />
                    </>
                  ) : item.error ? (
                    <ConversionError error={item.error} />
                  ) : (
                    <>
                      <TypeIcon className="size-10 text-faint" />
                      <p>변환하면 결과가 여기에 표시됩니다.</p>
                    </>
                  )}
                </div>
              )}
            </PreviewPane>
          </div>
          <ConversionWarnings warnings={item.result?.warnings} />
          <MetadataTable
            after={metadata.after}
            before={metadata.before}
            hasResult={Boolean(item.result)}
            sizeChange={
              item.result ? (
                <Badge className="-my-0.5" variant={item.result.size > item.size ? "warning" : "success"}>
                  {formatPercentChange(item.size, item.result.size)}
                </Badge>
              ) : null
            }
          />
        </div>
      </div>
      <ZoomHint areaRef={panesRef} />
    </section>
  );
}

/**
 * -, + 키를 배율 방향으로 바꿉니다.
 * 키 위치(`code`)를 먼저 보는 이유는 `+`가 Shift 조합이라 입력기(한글)나 자판 배열에 따라
 * `key`로 "+"가 오지 않는 경우가 있기 때문입니다. `code`는 배열·입력기와 무관합니다.
 * = 와 + 는 같은 키라 방향은 같고, Shift 여부로 걸음 폭(10%p / 100%p)만 갈립니다.
 * `code`가 비는 환경(가상 키보드 등)을 위해 `key` 값도 함께 담아둡니다.
 */
const ZOOM_SHORTCUT_DIRECTIONS: Record<string, 1 | -1 | undefined> = {
  Equal: 1,
  NumpadAdd: 1,
  "+": 1,
  "=": 1,
  Minus: -1,
  NumpadSubtract: -1,
  "-": -1,
};

/** 입력 중인 곳에서는 단축키가 글자를 가로채면 안 됩니다. */
function isTextEntryTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  return target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName);
}

/** 변환 실패 사유를 보여줍니다. 원인 파악에 필요한 기술 상세는 접어서 함께 제공합니다. */
function ConversionError({ error }: { error: ApiError }) {
  return (
    <div className="m-auto flex gap-2 text-left text-sm leading-5 text-destructive-deep" role="alert">
      <ErrorCircleIcon className="mt-px size-[18px] shrink-0" />
      <div className="min-w-0">
        <p className="font-semibold">{error.message}</p>
        {error.detail ? (
          <details className="mt-1">
            <summary className="cursor-pointer py-1">자세히</summary>
            <p className="break-all">{error.detail}</p>
          </details>
        ) : null}
      </div>
    </div>
  );
}

/**
 * 변환은 성공했지만 사용자가 알아야 할 결과(목표 용량 미달, 원본 유지 등)를 보여줍니다.
 * 알림이 없어도 들어갈 높이(좁은 패널은 두 줄)를 비워 두어, 파일을 바꾸거나 변환이 끝나도 이미지 크기가 그대로이게 합니다.
 */
function ConversionWarnings({ warnings = [] }: { warnings?: MediaWarning[] }) {
  return (
    <div className="mb-3 mt-2 shrink-0 text-[13px] font-medium leading-5 text-warning-deep md:min-h-10 md:@min-[460px]:min-h-5">
      {warnings.map((warning) => (
        <p key={warning.code} className="flex gap-1.5">
          <WarningIcon className="mt-0.5 size-4 shrink-0" />
          {warning.message}
        </p>
      ))}
    </div>
  );
}

/** 고칠 수 있는 값임을 알아보도록 회색 칸 안에서 흰 상자로 띄웁니다. */
const QUICK_SETTING_CLASS =
  "h-9 rounded-xs bg-card font-bold text-link ring-1 ring-inset ring-border transition-shadow hover:ring-input focus-visible:ring-2 focus-visible:ring-ring xl:h-7 xl:text-sm";
/** 숫자·무손실·자동의 폭이 같아야 형식을 바꿔도 옆의 확대 조절이 움직이지 않습니다. */
const QUALITY_WIDTH_CLASS = "w-12 xl:w-11";

/**
 * 지금 형식과 품질을 확대 조절 옆에 보여주고, 이미지면 바로 바꾸게 합니다. 전체 항목은 변환 설정 창에 있습니다.
 * 아래 설명은 형식을 바꿔도 이미지가 밀리지 않도록 가장 긴 글이 들어갈 높이를 늘 차지합니다.
 */
function SettingsSummaryList({
  settings,
  imageOptions,
  onImageOptionsChange,
}: {
  settings: SettingsSummary;
  imageOptions?: ImageProcessOptions;
  onImageOptionsChange?: (options: Partial<ImageProcessOptions>) => void;
}) {
  const noteId = useId();
  const canEdit = imageOptions !== undefined && onImageOptionsChange !== undefined;

  return (
    <>
      <div
        className={cn(
          "flex h-11 items-center gap-2 whitespace-nowrap rounded-sm bg-secondary/60 pl-3 text-sm xl:h-9",
          canEdit ? "pr-1" : "pr-3",
        )}
        title={canEdit ? "추가한 이미지 전체에 적용됩니다" : undefined}
      >
        <GearIcon className="size-4 shrink-0 text-muted-foreground" />
        <dl aria-label="변환 설정" className="flex flex-1 items-center justify-between gap-3" data-testid="settings-summary">
          <div className="flex items-center gap-1.5">
            <dt className="text-muted-foreground @min-[460px]:@max-[519px]:sr-only">형식</dt>
            <dd className="font-bold text-link [&_svg]:right-2 [&_svg]:size-4">
              {canEdit ? (
                <Select
                  aria-label="변환 형식"
                  className={cn(QUICK_SETTING_CLASS, "w-auto pl-2.5 pr-7")}
                  options={IMAGE_OUTPUT_FORMATS.map((format) => ({ value: format, label: format.toUpperCase() }))}
                  value={imageOptions.outputFormat}
                  onChange={(event) =>
                    onImageOptionsChange({ outputFormat: event.currentTarget.value as ImageProcessOptions["outputFormat"] })
                  }
                />
              ) : (
                settings.format
              )}
            </dd>
          </div>
          <div className="flex items-center gap-1.5">
            <dt className="text-muted-foreground">품질</dt>
            <dd className={cn("font-bold text-link", canEdit && ["text-center", QUALITY_WIDTH_CLASS])}>
              {canEdit && usesImageQuality(imageOptions) ? (
                <QualityInput
                  noteId={noteId}
                  quality={imageOptions.quality}
                  onChange={(quality) => onImageOptionsChange({ quality })}
                />
              ) : (
                settings.quality
              )}
            </dd>
          </div>
        </dl>
      </div>
      {/* 한 줄일 때는 버튼이 위 칸에 붙어 보여 조금 내립니다. 여백으로 밀면 이미지 칸이 줄어 스크롤이 생깁니다. */}
      <div className="flex min-h-9 items-center justify-between gap-2 pl-3 @min-[460px]:col-span-2 @min-[460px]:row-start-2 @min-[460px]:min-h-[18px] @min-[460px]:translate-y-1">
        <p className="text-[13px] leading-[18px] text-muted-foreground" id={noteId}>
          {settings.note}
        </p>
        {canEdit ? <QualityGuideButton /> : null}
      </div>
    </>
  );
}

const MIN_QUALITY = 1;
const MAX_QUALITY = 100;

function QualityInput({ noteId, quality, onChange }: { noteId: string; quality: number; onChange: (quality: number) => void }) {
  // 지웠다 다시 치는 동안에는 입력한 글자를 그대로 두고, 벗어나면 실제 설정값으로 돌아갑니다.
  const [draft, setDraft] = useState<string | undefined>();

  return (
    <Input
      aria-describedby={noteId}
      aria-label="변환 품질"
      className={cn(
        QUICK_SETTING_CLASS,
        "px-0 text-center [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none",
      )}
      inputMode="numeric"
      max={MAX_QUALITY}
      min={MIN_QUALITY}
      type="number"
      value={draft ?? quality}
      onBlur={() => setDraft(undefined)}
      onChange={(event) => {
        const { value } = event.currentTarget;

        setDraft(value);

        if (value) {
          onChange(Math.min(MAX_QUALITY, Math.max(MIN_QUALITY, Math.round(Number(value)))));
        }
      }}
    />
  );
}

function PreviewZoomControls({
  zoom,
  onFit,
  onZoomChange,
  onZoomIn,
  onZoomInFast,
  onZoomOut,
  onZoomOutFast,
}: {
  zoom: number;
  onFit: () => void;
  onZoomChange: (zoom: number) => void;
  onZoomIn: () => void;
  onZoomInFast: () => void;
  onZoomOut: () => void;
  onZoomOutFast: () => void;
}) {
  // 입력 중에는 문자열을 그대로 두어 지웠다 다시 치는 흐름을 막지 않습니다.
  const [draft, setDraft] = useState<string | undefined>();
  const zoomText = draft ?? String(zoom);

  const commitDraft = () => {
    if (draft !== undefined) {
      const parsed = parseZoomInput(draft);

      if (parsed !== undefined) {
        onZoomChange(parsed);
      }
    }

    setDraft(undefined);
  };

  return (
    <div aria-label="미리보기 확대" className="flex min-w-0 flex-[1_1_290px] items-center justify-between rounded-sm bg-secondary/60" role="group">
      <Button aria-label="화면에 맞추기" className={ZOOM_BUTTON_CLASS} size="icon" title="화면에 맞추기" variant="ghost" onClick={onFit}>
        <FitScreenIcon />
      </Button>
      <Button
        aria-label="100% 축소"
        className={ZOOM_BUTTON_CLASS}
        disabled={zoom <= MIN_PREVIEW_ZOOM}
        size="icon"
        title="100% 축소 (Shift와 -)"
        variant="ghost"
        onClick={onZoomOutFast}
      >
        <DoubleChevronLeftIcon />
      </Button>
      <Button
        aria-label="축소"
        className={ZOOM_BUTTON_CLASS}
        disabled={zoom <= MIN_PREVIEW_ZOOM}
        size="icon"
        title="축소 (-)"
        variant="ghost"
        onClick={onZoomOut}
      >
        <MinusIcon />
      </Button>
      {/* 숫자와 %가 한 칸으로 보이므로 포커스 테두리도 둘을 함께 감쌉니다. */}
      <label className="flex h-9 w-16 shrink-0 cursor-text items-center justify-center rounded-xs text-base font-semibold text-ink transition-shadow duration-150 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring xl:h-8 xl:w-14 xl:text-sm">
        <Input
          aria-label="확대 비율"
          className="h-full w-auto rounded-none bg-transparent px-0 text-right text-[length:inherit] font-semibold focus-visible:ring-0 xl:h-full xl:text-[length:inherit]"
          inputMode="numeric"
          style={{ width: `calc(${Math.max(zoomText.length, 1)}ch + 2px)` }}
          value={zoomText}
          onBlur={commitDraft}
          onChange={(event) => setDraft(event.currentTarget.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.currentTarget.blur();
              return;
            }

            if (event.key === "Escape") {
              // 시트가 함께 닫히지 않도록 입력 취소만 합니다.
              event.nativeEvent.stopPropagation();
              setDraft(undefined);
              event.currentTarget.blur();
            }
          }}
        />
        <span aria-hidden="true">%</span>
      </label>
      <Button
        aria-label="확대"
        className={ZOOM_BUTTON_CLASS}
        disabled={zoom >= MAX_PREVIEW_ZOOM}
        size="icon"
        title="확대 (+)"
        variant="ghost"
        onClick={onZoomIn}
      >
        <PlusIcon />
      </Button>
      <Button
        aria-label="100% 확대"
        className={ZOOM_BUTTON_CLASS}
        disabled={zoom >= MAX_PREVIEW_ZOOM}
        size="icon"
        title="100% 확대 (Shift와 +)"
        variant="ghost"
        onClick={onZoomInFast}
      >
        <DoubleChevronRightIcon />
      </Button>
    </div>
  );
}

/** 설정 요약과 한 줄에 놓을 폭이 모자라면 버튼 폭만 조금 줄입니다. */
const ZOOM_BUTTON_CLASS = "min-w-0 shrink hover:bg-border xl:size-9";

function PreviewPane({
  title,
  testId,
  children,
}: {
  title: string;
  testId: string;
  children: React.ReactNode;
}) {
  return (
    <div data-testid={`preview-pane-${testId}`} className="flex min-h-0 min-w-0 flex-col gap-2">
      <h3 className="shrink-0 text-sm font-semibold leading-5 text-body">{title}</h3>
      {children}
    </div>
  );
}

/** 원본·결과·변환 전 안내가 모두 같은 크기여야 변환이 끝나도 아래 내용이 밀리지 않습니다. */
const PREVIEW_FRAME_CLASS =
  "flex h-[min(46dvh,320px)] shrink-0 overflow-auto rounded-md bg-secondary md:h-auto md:min-h-0 md:flex-1 md:shrink";

function MediaPreview({
  item,
  src,
  resultMimeType,
  zoom,
  onFrameRef,
  onPanChange,
}: {
  item: UploadedMedia;
  src: string;
  resultMimeType?: string;
  zoom: number;
  onFrameRef: (node: HTMLDivElement | null) => void;
  onPanChange: (sourceFrame: HTMLDivElement) => void;
}) {
  const [isPanning, setIsPanning] = useState(false);
  const panState = useRef({
    pointerId: 0,
    startX: 0,
    startY: 0,
    scrollLeft: 0,
    scrollTop: 0,
  });
  const mediaStyle = {
    height: `${zoom}%`,
    width: `${zoom}%`,
  };
  const canPan = zoom > 100;
  const startPan = (event: PointerEvent<HTMLDivElement>) => {
    if (!canPan) {
      return;
    }

    event.preventDefault();
    panState.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      scrollLeft: event.currentTarget.scrollLeft,
      scrollTop: event.currentTarget.scrollTop,
    };
    setIsPanning(true);
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };
  const movePan = (event: PointerEvent<HTMLDivElement>) => {
    if (!isPanning || !canPan) {
      return;
    }

    const frame = event.currentTarget;
    frame.scrollLeft = panState.current.scrollLeft + (panState.current.startX - event.clientX);
    frame.scrollTop = panState.current.scrollTop + (panState.current.startY - event.clientY);
    onPanChange(frame);
  };
  const stopPan = () => setIsPanning(false);
  /*
   * 크기 전환을 두지 않습니다. 전환 중에는 내용 길이가 아직 자라지 않아
   * 중앙 기준 스크롤 보정값이 브라우저에 잘려버리고, 확대 직후 위치가 다시 어긋납니다.
   */
  const mediaClassName = "m-auto max-h-none max-w-none shrink-0 object-contain";
  const interactiveFrameProps = {
    onPointerCancel: stopPan,
    onPointerDown: startPan,
    onPointerMove: movePan,
    onPointerUp: stopPan,
    onLostPointerCapture: stopPan,
    // 스크롤바나 트랙패드로 옮겨도 원본과 결과가 같은 곳을 보게 합니다.
    onScroll: (event: UIEvent<HTMLDivElement>) => onPanChange(event.currentTarget),
  };

  if (item.type === "image" || resultMimeType?.startsWith("image/")) {
    return (
      <div
        data-testid="media-preview-frame"
        data-zoomable
        ref={onFrameRef}
        className={`${PREVIEW_FRAME_CLASS} ${canPan ? "cursor-grab active:cursor-grabbing" : ""}`}
        {...interactiveFrameProps}
      >
        <img
          alt={item.name}
          className={mediaClassName}
          src={src}
          style={mediaStyle}
          draggable={false}
        />
      </div>
    );
  }

  return (
    <div
      data-testid="media-preview-frame"
      data-zoomable
      ref={onFrameRef}
      className={`${PREVIEW_FRAME_CLASS} ${canPan ? "cursor-grab active:cursor-grabbing" : ""}`}
      {...interactiveFrameProps}
    >
      <video
        className={mediaClassName}
        controls
        muted
        playsInline
        src={src}
        style={mediaStyle}
      >
        <VideoIcon />
      </video>
    </div>
  );
}

function getScrollMax(frame: HTMLDivElement, axis: "x" | "y") {
  return axis === "x"
    ? Math.max(0, frame.scrollWidth - frame.clientWidth)
    : Math.max(0, frame.scrollHeight - frame.clientHeight);
}

/** 원본과 결과를 같은 줄에 놓아 무엇이 달라졌는지 바로 견줄 수 있게 합니다. */
function MetadataTable({
  before,
  after,
  hasResult,
  sizeChange,
}: {
  before: PreviewMetadataRow[];
  after: PreviewMetadataRow[];
  hasResult: boolean;
  /** 결과 용량 옆에 붙이는 증감 라벨. */
  sizeChange: React.ReactNode;
}) {
  return (
    <table aria-label="원본과 결과 파일 정보" className="w-full shrink-0 table-fixed text-left text-sm leading-5">
      <thead className="text-[13px]">
        <tr>
          <th className="w-[72px] pb-2 font-semibold text-ink" scope="col">
            항목
          </th>
          <th className="pb-2 pr-3 font-semibold text-body" scope="col">
            원본
          </th>
          <th className="pb-2 font-semibold text-link" scope="col">
            결과
          </th>
        </tr>
      </thead>
      {/* 화면이 낮으면 줄 간격을 줄여, 표가 이미지 자리를 뺏거나 아래로 잘리지 않게 합니다. */}
      <tbody className="[--row-gap:4px] md:[@media(max-height:800px)]:[--row-gap:2px]">
        {before.map((row, index) => (
          <tr key={row.label} className="align-top">
            <th className="py-(--row-gap) text-[13px] font-semibold text-ink" scope="row">
              {row.label}
            </th>
            <td className="break-words py-(--row-gap) pr-3 text-body [word-break:break-word]">{row.value}</td>
            <td
              className={`break-words py-(--row-gap) [word-break:break-word] ${hasResult ? "font-semibold text-ink" : "text-muted-foreground"}`}
            >
              {row.label === "용량" ? (
                // 좁으면 라벨이 아래 줄로 내려갑니다. 그 자리를 미리 비워 두어 변환이 끝나도 이미지 높이가 그대로이게 합니다.
                <span className="flex flex-wrap content-start items-center gap-x-2 gap-y-1 @max-[560px]:min-h-11">
                  {after[index]?.value ?? "-"}
                  {sizeChange}
                </span>
              ) : (
                (after[index]?.value ?? "-")
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
