import type { UploadedMedia } from "@/types/media";
import { ChevronRightIcon } from "@/components/ui/icons";
import { MediaThumbnail } from "@/features/media/batch-file-list";
import { formatBytes, formatPercentChange } from "@/lib/media/format";

type QuickPreviewProps = {
  item: UploadedMedia;
  onOpen: () => void;
};

/** 모바일 하단에 늘 떠 있는 작은 미리보기. 목록을 어디까지 내렸든 고른 파일의 결과를 확인하고 크게 열 수 있습니다. */
export function QuickPreview({ item, onOpen }: QuickPreviewProps) {
  const { metadata, result } = item;
  const width = result?.width ?? metadata?.width;
  const height = result?.height ?? metadata?.height;

  return (
    // 가로로 눕힌 휴대폰은 화면이 낮아, 목록이 보이도록 숨깁니다. 행을 누르면 같은 미리보기가 열립니다.
    <button
      className="flex w-full items-center gap-3 rounded-md bg-secondary p-2 pr-3 text-left transition-transform duration-150 ease-soft active:scale-[0.98] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring [@media(max-height:480px)]:hidden"
      type="button"
      onClick={onOpen}
    >
      {/* 파일 이름을 바로 옆에 적으므로 썸네일의 대체 텍스트까지 읽으면 같은 말이 반복됩니다. */}
      <span aria-hidden="true" className="shrink-0">
        <MediaThumbnail item={item} src={result?.objectUrl} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-semibold leading-5 text-ink">{item.name}</span>
        <span className="mt-0.5 flex h-5 flex-wrap gap-x-2 overflow-hidden text-[13px] leading-5 text-muted-foreground">
          {result ? (
            <>
              <span>
                {formatBytes(item.size)} → <span className="font-semibold text-ink">{formatBytes(result.size)}</span>
              </span>
              <span className="font-semibold text-success-deep">{formatPercentChange(item.size, result.size)}</span>
            </>
          ) : (
            <span>{formatBytes(item.size)}</span>
          )}
          {width && height ? (
            <span>
              {width} x {height}
            </span>
          ) : null}
        </span>
      </span>
      <span className="sr-only">미리보기 열기</span>
      <ChevronRightIcon className="size-5 shrink-0 -rotate-90 text-muted-foreground" />
    </button>
  );
}
