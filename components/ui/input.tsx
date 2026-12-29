import * as React from "react";
import { cn } from "@/lib/utils";

/** 입력칸과 선택 상자의 공통 모양. 글자가 16px보다 작으면 iOS가 입력할 때 화면을 확대합니다. */
export const FIELD_CLASS =
  "h-12 w-full min-w-0 rounded-sm bg-secondary px-4 text-base text-ink transition-[background-color,box-shadow] duration-150 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 xl:h-11 xl:text-[15px]";

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, type, ...props }, ref) => (
    <input
      type={type}
      className={cn(FIELD_CLASS, "placeholder:text-faint", type === "color" && "cursor-pointer p-1.5", className)}
      ref={ref}
      {...props}
    />
  ),
);
Input.displayName = "Input";
