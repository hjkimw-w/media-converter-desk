import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex shrink-0 select-none items-center justify-center gap-2 whitespace-nowrap rounded-sm font-semibold transition-[background-color,color,opacity,scale] duration-150 ease-soft active:scale-[0.97] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card disabled:pointer-events-none disabled:opacity-40 [&_svg]:pointer-events-none [&_svg]:size-5 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        /** 지금 할 일 하나와, 늘 눈에 띄어야 하는 상단의 변환 설정에만 씁니다. */
        default: "bg-primary text-primary-foreground hover:bg-primary/90",
        soft: "bg-link-soft text-link-deep hover:bg-link-soft/70",
        secondary: "bg-secondary text-ink hover:bg-border",
        ghost: "text-body hover:bg-secondary hover:text-ink",
        destructive: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
      },
      // 손가락으로 누르는 화면(1280px 미만)에서는 모든 크기가 44px 이상입니다.
      size: {
        default: "h-12 px-5 text-base xl:h-11 xl:text-[15px]",
        sm: "h-11 px-3 text-sm xl:h-9",
        icon: "size-11 p-0 xl:size-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";

    return <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />;
  },
);

Button.displayName = "Button";

export { buttonVariants };
