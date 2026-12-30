import { useEffect } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CompareGraphic } from "@/components/ui/graphics";
import { HelpIcon } from "@/components/ui/icons";
import { DEFAULT_QUALITY_BY_FORMAT } from "@/constants/media";
import { cn } from "@/lib/utils";
import type { ImageOutputFormat } from "@/types/media";

const BANNER_ID = "quality-guide-banner";

/** 용량 비교는 사진 12장을 이 앱의 추천 품질로 변환해 잰 합계입니다(JPG 242KB, WEBP 184KB, AVIF 147KB). */
const GUIDES: { format: ImageOutputFormat; quality: number | string; description: string }[] = [
  { format: "jpg", quality: DEFAULT_QUALITY_BY_FORMAT.jpg, description: "어디서나 열립니다" },
  { format: "webp", quality: DEFAULT_QUALITY_BY_FORMAT.webp, description: "JPG보다 25%쯤 작습니다" },
  { format: "avif", quality: DEFAULT_QUALITY_BY_FORMAT.avif, description: "가장 작지만 변환이 느립니다" },
  { format: "png", quality: "무손실", description: "원본 그대로지만 용량이 큽니다" },
];

/** 배너를 펼쳐 둘 여백이 없는 화면에서 같은 내용을 여는 버튼. 폭이 모자라면 아이콘만 남깁니다. */
export function QualityGuideButton() {
  // 내용은 이 버튼을 기준으로 떠 있어, 창 크기가 바뀌어 버튼이 숨거나 사라지면 화면 구석으로 밀려납니다.
  useEffect(() => {
    const closeGuide = () => document.getElementById(BANNER_ID)?.hidePopover?.();

    window.addEventListener("resize", closeGuide);

    return () => {
      window.removeEventListener("resize", closeGuide);
      closeGuide();
    };
  }, []);

  return (
    <Button
      aria-label="형식별 추천 품질 보기"
      // 글자 크기와 줄 높이는 옆 설명과 같아야 밑선이 맞습니다. 보이는 크기는 한 줄에 맞추고, 누를 수 있는 영역만 넓힙니다.
      className="relative -my-1 h-6 gap-1 rounded-xs px-2 text-[13px] leading-[18px] after:absolute after:-inset-1.5 max-[1279px]:h-7 wide-margin:hidden xl:h-6 [&_svg]:size-4"
      popoverTarget={BANNER_ID}
      size="sm"
      title="형식별 추천 품질 보기"
      type="button"
      variant="soft"
    >
      <HelpIcon />
      <span className="@max-[339px]:hidden @min-[460px]:@max-[519px]:hidden">추천 품질</span>
    </Button>
  );
}

/**
 * 형식마다 품질을 몇으로 두면 좋은지 알려줍니다.
 * 넓은 화면에서는 미리보기 오른쪽 바깥 여백에 펼쳐 두고, 그 밖에는 `QualityGuideButton`을 누르면 버튼 아래에 뜹니다.
 * 부모의 오른쪽 끝에 붙으므로 부모에 `relative`가 있어야 합니다.
 */
export function QualityGuideBanner({ selectedFormat }: { selectedFormat: ImageOutputFormat }) {
  return (
    // 원본·결과 이미지의 가운데 높이에 맞춥니다. 354px는 낮은 창에서 위의 확대 안내 말풍선과 겹치지 않는 한계입니다.
    <div className="absolute left-full top-[max(354px,calc(50dvh-170px))] ml-2.5 -translate-y-1/2">
      <aside
        aria-label="형식별 추천 품질"
        className={cn(
          "m-auto max-h-[calc(100dvh-1rem)] w-72 overflow-y-auto rounded-lg bg-card text-foreground shadow-floating open:animate-rise",
          // 버튼을 기준으로 놓지 못하는 브라우저에서는 화면 가운데에 뜹니다.
          "supports-[position-area:bottom]:inset-auto supports-[position-area:bottom]:mx-0 supports-[position-area:bottom]:my-2 supports-[position-area:bottom]:[position-area:bottom_span-left] supports-[position-area:bottom]:[position-try-fallbacks:flip-block]",
          "wide-margin:not-open:static wide-margin:not-open:my-0 wide-margin:not-open:block wide-margin:not-open:shadow-none",
        )}
        id={BANNER_ID}
        popover="auto"
      >
        <div className="flex items-center justify-between gap-3 bg-link-soft py-4 pl-5 pr-4">
          <div>
            <h2 className="text-[17px] font-bold leading-6 text-ink">형식별 추천 품질</h2>
            <p className="mt-0.5 text-[13px] leading-5 text-body">
              화질은 지키면서
              <br />
              용량을 줄이는 값입니다.
            </p>
          </div>
          <CompareGraphic className="w-24 shrink-0" />
        </div>
        <dl className="flex flex-col gap-4 px-5 py-5">
          {GUIDES.map(({ format, quality, description }) => (
            <div key={format} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3">
              <dt className="flex h-6 items-center gap-1.5 text-[15px] font-bold text-ink">
                {format.toUpperCase()}
                {format === selectedFormat ? <Badge className="px-1.5 text-xs">선택됨</Badge> : null}
              </dt>
              <dd className="row-span-2 text-lg font-bold text-link">{quality}</dd>
              <dd className="text-[13px] leading-5 text-muted-foreground">{description}</dd>
            </div>
          ))}
        </dl>
        <p className="mx-5 border-t py-3.5 text-[13px] leading-5 text-muted-foreground">값을 올리면 선명해지고 낮추면 작아집니다.</p>
      </aside>
    </div>
  );
}
