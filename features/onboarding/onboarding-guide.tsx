"use client";

import { useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  CloseIcon,
  DownloadIcon,
  FilePlusIcon,
  ImageIcon,
  SelectAllIcon,
  SettingsIcon,
  type IconComponent,
} from "@/components/ui/icons";
import { PROJECT_NAME } from "@/constants/project";
import { useModal } from "@/hooks/use-modal";
import { ONBOARDING_HIDE_DAYS, dismissOnboarding } from "@/lib/onboarding";
import { cn } from "@/lib/utils";

type OnboardingGuideProps = {
  open: boolean;
  /** 안내를 닫을 때 호출됩니다. 숨김 쿠키 기록은 이 컴포넌트가 끝낸 뒤입니다. */
  onClose: () => void;
  className?: string;
};

type GuideStep = {
  icon: IconComponent;
  title: string;
  description: string;
};

const GUIDE_STEPS: GuideStep[] = [
  {
    icon: FilePlusIcon,
    title: "파일 담기",
    description: "화면 아무 곳에나 끌어다 놓거나 파일 추가, 폴더 추가 버튼으로 고릅니다. 폴더는 그룹으로 묶여 들어옵니다.",
  },
  {
    icon: SettingsIcon,
    title: "변환 설정",
    description: "변환 설정 버튼에서 형식, 품질, 목표 용량, 크기를 정합니다. 설정은 목록 전체에 적용됩니다.",
  },
  {
    icon: SelectAllIcon,
    title: "목록 정리",
    description: "체크박스로 변환할 항목을 고르고, 점 손잡이를 끌어 순서를 바꿉니다. 그룹은 접거나 통째로 지울 수 있습니다.",
  },
  {
    icon: ImageIcon,
    title: "결과 비교",
    description: "항목을 누르면 원본과 결과를 함께 보여줍니다. 확대한 뒤 끌면 두 화면이 같이 움직입니다.",
  },
  {
    icon: DownloadIcon,
    title: "내려받기",
    description: "한 개는 파일 그대로, 여러 개는 ZIP으로 묶어 내려받습니다. 파일 이름 규칙도 설정에서 바꿉니다.",
  },
];

const SHORTCUTS: { keys: string[]; description: string }[] = [
  { keys: ["-", "="], description: "미리보기 10% 축소 / 확대" },
  { keys: ["Shift", "-", "="], description: "미리보기 100% 축소 / 확대" },
  { keys: ["Enter"], description: "배율 입력 확정" },
  { keys: ["Esc"], description: "열려 있는 창 닫기" },
];

/**
 * 최초 접속자에게 조작 방법을 순서대로 보여주는 안내 창.
 *
 * Escape·배경 클릭으로 닫히고, 열릴 때 안내 전체에 포커스를 둬 제목부터 읽히게 합니다.
 * 좁은 화면에서는 하단 시트, 넓은 화면에서는 가운데 카드로 붙습니다.
 */
export function OnboardingGuide({ open, onClose, className }: OnboardingGuideProps) {
  const titleId = useId();
  const descriptionId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const [shouldHideForWeek, setShouldHideForWeek] = useState(false);

  const close = () => {
    if (shouldHideForWeek) {
      dismissOnboarding();
    }

    onClose();
  };

  useModal({ isOpen: open, containerRef: dialogRef, initialFocusRef: dialogRef, onClose: close });

  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center md:items-center md:p-4" data-testid="onboarding-guide">
      <div aria-hidden="true" className="scrim absolute inset-0 animate-fade" onClick={close} />
      <div
        aria-describedby={descriptionId}
        aria-labelledby={titleId}
        aria-modal="true"
        className={cn(
          "relative flex outline-hidden max-h-[92dvh] w-full animate-sheet flex-col rounded-t-lg bg-card shadow-floating md:max-h-[88dvh] md:max-w-xl md:animate-rise md:rounded-lg",
          className,
        )}
        ref={dialogRef}
        role="dialog"
        tabIndex={-1}
      >
        <header className="flex shrink-0 items-start gap-3 px-5 pb-4 pt-6 md:px-6">
          <div className="min-w-0 flex-1">
            <h2 className="text-xl font-bold leading-7 text-ink" id={titleId}>
              {PROJECT_NAME} 사용법
            </h2>
            <p className="mt-1 text-[15px] leading-6 text-body" id={descriptionId}>
              파일을 담는 것부터 내려받기까지 다섯 단계입니다.
            </p>
          </div>
          <Button aria-label="안내 닫기" className="-mr-2 -mt-2" size="icon" variant="ghost" onClick={close}>
            <CloseIcon />
          </Button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-2 md:px-6">
          <ol className="flex flex-col gap-5">
            {GUIDE_STEPS.map((step, index) => (
              <li key={step.title} className="flex gap-4" data-testid={`onboarding-step-${index + 1}`}>
                <div className="flex size-11 shrink-0 items-center justify-center rounded-sm bg-link-soft text-link">
                  <step.icon />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-bold leading-6 text-ink">{step.title}</h3>
                  <p className="text-sm leading-[22px] text-body">{step.description}</p>
                </div>
              </li>
            ))}
          </ol>

          {/* 키보드가 없는 터치 화면에서는 쓸 일이 없어 숨깁니다. */}
          <section className="mt-6 rounded-md bg-secondary p-4 [@media(hover:none)]:hidden">
            <h3 className="text-sm font-bold leading-5 text-ink">키보드 단축키</h3>
            <dl className="mt-3 grid gap-x-4 gap-y-2 sm:grid-cols-2">
              {SHORTCUTS.map((shortcut) => (
                <div key={shortcut.description} className="flex items-center gap-2">
                  <dt className="flex shrink-0 items-center gap-1">
                    {shortcut.keys.map((key) => (
                      <kbd
                        key={key}
                        className="inline-flex h-6 min-w-6 items-center justify-center rounded-xs bg-card px-1.5 font-sans text-xs font-semibold text-ink"
                      >
                        {key}
                      </kbd>
                    ))}
                  </dt>
                  <dd className="min-w-0 text-[13px] leading-5 text-body">{shortcut.description}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>

        <footer className="safe-bottom flex shrink-0 flex-col gap-2 px-5 pt-3 md:flex-row md:items-center md:justify-between md:px-6 md:pb-6">
          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-[15px] leading-5 text-body">
            <Checkbox
              checked={shouldHideForWeek}
              onChange={(event) => setShouldHideForWeek(event.currentTarget.checked)}
            />
            {ONBOARDING_HIDE_DAYS}일간 보지 않기
          </label>
          <Button className="md:min-w-40" onClick={close}>
            시작하기
          </Button>
        </footer>
      </div>
    </div>
  );
}
