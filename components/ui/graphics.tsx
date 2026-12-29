import { cn } from "@/lib/utils";

/*
 * 화면에 쓰는 그림. 모두 "큰 원본 카드에서 작은 결과 카드로"라는 한 가지 이야기를 씁니다.
 * 색을 토큰 클래스로 칠해 다크·라이트에서 따로 그릴 필요가 없습니다.
 */

/** 카드 안의 풍경. 68×68 칸을 기준으로 그리고 `transform`으로 놓습니다. */
function Landscape({ className, transform }: { className: string; transform?: string }) {
  return (
    <g transform={transform}>
      {/* 경고색 토큰은 라이트에서 글자용으로 어두워 해가 갈색이 되므로, 노란색으로 고정합니다. */}
      <circle cx="48" cy="21" fill="#fbb034" r="7" />
      <path className={className} d="m14 52 14-20 11 14 5-6 10 12Z" strokeLinejoin="round" strokeWidth="6" />
    </g>
  );
}

/** 로고. `app/icon.svg`와 같은 모양이므로 함께 고칩니다. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" className={className} viewBox="0 0 48 48">
      <rect className="fill-primary" height="48" rx="14" width="48" />
      <rect fill="#fff" height="24" opacity="0.42" rx="7" width="24" x="8" y="8" />
      <rect fill="#fff" height="24" rx="7" width="24" x="16" y="16" />
      <path className="fill-primary stroke-primary" d="m21 34 5-7 3.6 4.6 1.8-2L35 34Z" strokeLinejoin="round" strokeWidth="2" />
      <circle className="fill-primary" cx="33.6" cy="22.8" r="2.4" />
    </svg>
  );
}

/** 이미지와 영상 카드에 더하기: 파일이 없을 때와 화면에 끌어왔을 때 */
export function AddMediaGraphic({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" className={cn("h-auto w-40", className)} fill="none" viewBox="0 0 160 112">
      <g transform="rotate(-9 50 52)">
        <rect className="fill-link opacity-25" height="68" rx="18" width="68" x="16" y="18" />
        <Landscape className="fill-link stroke-link" transform="translate(16 18)" />
      </g>
      <g transform="rotate(9 110 52)">
        {/* 카드 색 테두리로 뒤의 카드와 떼어 놓습니다. */}
        <rect className="fill-primary stroke-card" height="68" rx="18" strokeWidth="5" width="68" x="76" y="18" />
        <path d="M103 40v24l20-12-20-12Z" fill="#fff" stroke="#fff" strokeLinejoin="round" strokeWidth="5" />
      </g>
      <circle className="fill-ink stroke-card" cx="80" cy="91" r="16" strokeWidth="5" />
      <path className="stroke-card" d="M80 85v12m-6-6h12" strokeLinecap="round" strokeWidth="3.4" />
    </svg>
  );
}

/** 큰 원본 옆의 작은 결과: 비교할 파일이 아직 없을 때 */
export function CompareGraphic({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" className={cn("h-auto w-44", className)} fill="none" viewBox="0 0 176 104">
      <rect className="fill-link opacity-25" height="92" rx="24" width="92" x="6" y="6" />
      <Landscape className="fill-link stroke-link" transform="translate(6 6) scale(1.35)" />
      <rect className="fill-primary" height="58" rx="16" width="58" x="112" y="40" />
      <Landscape className="fill-white stroke-white" transform="translate(112 40) scale(0.85)" />
    </svg>
  );
}

/** 흰 패널 위에서도 흰 몸이 보이게 하는 윤곽선. 두 테마 모두 털은 흰색이라 색을 고정합니다. */
const CAT_LINE = "#b4c3da";
const CAT_FUR = { fill: "#fff", stroke: CAT_LINE, strokeWidth: 2.4 };
const CAT_TAIL = "M67 89c13 2 21-5 20-16-1-7-9-8-11-2";

/** 결과 카드를 안고 앉은 흰 고양이. 바깥 요소에 `group`이 있으면 올렸을 때 고개를 기울입니다. */
export function CatGraphic({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={cn("h-auto w-full", className)}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      viewBox="0 0 96 98"
    >
      <g className="origin-bottom-left animate-tail [transform-box:fill-box]">
        <path d={CAT_TAIL} stroke={CAT_LINE} strokeWidth="13" />
        <path d={CAT_TAIL} stroke="#fff" strokeWidth="8.5" />
      </g>
      <path d="M30 56c-8 8-12 19-12 29 0 8 5 12 13 12h30c8 0 13-4 13-12 0-10-4-21-12-29Z" {...CAT_FUR} />
      <g className="origin-bottom transition-[rotate] duration-200 ease-soft [transform-box:fill-box] group-hover:-rotate-6">
        <path d="M19 32 17 11c0-4 3-5 6-3l17 12M73 32l2-21c0-4-3-5-6-3L52 20" {...CAT_FUR} />
        <path d="m23 24-1-9 8 6M69 24l1-9-8 6" fill="#ffc2cc" stroke="#ffc2cc" strokeWidth="3" />
        <path d="M46 15c20 0 32 10 32 25S65 64 46 64 14 55 14 40s12-25 32-25Z" {...CAT_FUR} />
        <g className="origin-center animate-blink [transform-box:fill-box]">
          <ellipse cx="32.5" cy="41" fill="#1c2536" rx="4" ry="5" />
          <ellipse cx="59.5" cy="41" fill="#1c2536" rx="4" ry="5" />
          <circle cx="34" cy="39" fill="#fff" r="1.5" />
          <circle cx="61" cy="39" fill="#fff" r="1.5" />
        </g>
        <ellipse cx="24" cy="49.5" fill="#ffc2cc" rx="4.5" ry="2.8" />
        <ellipse cx="68" cy="49.5" fill="#ffc2cc" rx="4.5" ry="2.8" />
        <path d="M44.5 46.5h3l-1.5 1.6Z" fill="#f58a9b" stroke="#f58a9b" strokeWidth="1.8" />
        <path d="M46 49c0 3.5-5.5 4-6.5.8M46 49c0 3.5 5.5 4 6.5.8" stroke="#1c2536" strokeWidth="1.9" />
      </g>
      <g transform="translate(33 66) scale(0.38)">
        <rect className="fill-primary" height="68" rx="18" width="68" />
        <Landscape className="fill-white stroke-white" />
      </g>
      <ellipse cx="31" cy="80" rx="5.5" ry="4.8" {...CAT_FUR} />
      <ellipse cx="61" cy="80" rx="5.5" ry="4.8" {...CAT_FUR} />
    </svg>
  );
}
