import * as ProgressPrimitive from "@radix-ui/react-progress";
import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * 진행률 막대. 값이 띄엄띄엄 와도 미끄러지듯 차오르고, 값이 멈춰 있는 동안에는
 * 채운 부분 위로 빛이 지나가 아직 일하고 있음을 알립니다.
 */
export const Progress = React.forwardRef<
  React.ElementRef<typeof ProgressPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof ProgressPrimitive.Root>
>(({ className, value, ...props }, ref) => (
  <ProgressPrimitive.Root
    ref={ref}
    className={cn("relative h-1.5 w-full overflow-hidden rounded-full bg-border", className)}
    value={value}
    {...props}
  >
    <ProgressPrimitive.Indicator
      className="relative h-full w-full flex-1 overflow-hidden rounded-full bg-link transition-transform duration-500 ease-out"
      style={{ transform: `translateX(-${100 - (value || 0)}%)` }}
    >
      {(value ?? 0) < 100 ? (
        <span
          aria-hidden="true"
          className="absolute inset-0 animate-shimmer bg-gradient-to-r from-transparent via-white/50 to-transparent"
        />
      ) : null}
    </ProgressPrimitive.Indicator>
  </ProgressPrimitive.Root>
));
Progress.displayName = ProgressPrimitive.Root.displayName;
