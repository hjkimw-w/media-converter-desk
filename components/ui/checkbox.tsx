import * as React from "react";
import { CheckIcon } from "@/components/ui/icons";
import { cn } from "@/lib/utils";

/** 체크박스 네모의 모양. 폴더의 일부 선택(mixed) 체크박스도 같은 모양을 씁니다. */
export const CHECKBOX_BOX_CLASS =
  "flex size-5 shrink-0 items-center justify-center rounded-[6px] border-2 transition-[background-color,border-color] duration-150 ease-soft";

type CheckboxProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, "type">;

/** 브라우저 기본 체크박스를 그대로 쓰고 모양만 덮습니다. 누르는 영역은 감싸는 `<label>`이 넓힙니다. */
export function Checkbox({ className, ...props }: CheckboxProps) {
  return (
    <span className={cn("relative inline-flex", className)}>
      <input
        className={cn(
          CHECKBOX_BOX_CLASS,
          "peer cursor-pointer appearance-none border-input bg-transparent checked:border-primary checked:bg-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card",
        )}
        type="checkbox"
        {...props}
      />
      <CheckIcon
        className="pointer-events-none absolute inset-0 m-auto size-3.5 scale-50 text-primary-foreground opacity-0 transition-[opacity,transform] duration-150 ease-soft peer-checked:scale-100 peer-checked:opacity-100"
        strokeWidth={3.5}
      />
    </span>
  );
}
