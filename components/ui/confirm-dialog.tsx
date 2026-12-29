"use client";

import { useId, useRef } from "react";
import { Button } from "@/components/ui/button";
import { useModal } from "@/hooks/use-modal";
import { cn } from "@/lib/utils";

type ConfirmDialogProps = {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  /** 되돌릴 수 없는 동작이면 확인 버튼을 파괴적 색으로 그립니다. */
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  className?: string;
};

/**
 * 되돌릴 수 없는 동작 전에 한 번 더 확인받는 경고 다이얼로그.
 *
 * 모바일에서는 엄지가 닿는 화면 아래 시트로, 넓은 화면에서는 가운데 카드로 뜹니다.
 * Escape·배경 클릭으로 취소되고, 열릴 때 취소 버튼에 포커스를 둬서 실수로 확인이
 * 눌리지 않게 합니다.
 */
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = "취소",
  destructive = false,
  onConfirm,
  onCancel,
  className,
}: ConfirmDialogProps) {
  const titleId = useId();
  const descriptionId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  useModal({ isOpen: open, containerRef: dialogRef, initialFocusRef: cancelRef, onClose: onCancel });

  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center md:items-center md:p-4" data-testid="confirm-dialog">
      <button
        aria-label="다이얼로그 닫기"
        className="scrim absolute inset-0 animate-fade"
        tabIndex={-1}
        type="button"
        onClick={onCancel}
      />
      <div
        aria-describedby={descriptionId}
        aria-labelledby={titleId}
        aria-modal="true"
        className={cn(
          "safe-bottom relative w-full animate-sheet rounded-t-lg bg-card px-5 pt-6 shadow-floating md:max-w-sm md:animate-rise md:rounded-lg md:pb-5",
          className,
        )}
        ref={dialogRef}
        role="alertdialog"
      >
        <h2 className="break-words text-xl font-bold leading-7 text-ink" id={titleId}>
          {title}
        </h2>
        <p className="mt-2 break-words text-[15px] leading-6 text-body" id={descriptionId}>
          {description}
        </p>
        <div className="mt-6 grid grid-cols-2 gap-2">
          <Button ref={cancelRef} variant="secondary" onClick={onCancel}>
            {cancelLabel}
          </Button>
          <Button variant={destructive ? "destructive" : "default"} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
