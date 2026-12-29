import * as React from "react";
import { ChevronDownIcon } from "@/components/ui/icons";
import { FIELD_CLASS } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export type SelectOption = {
  value: string;
  label: string;
  disabled?: boolean;
};

type SelectProps = Omit<React.SelectHTMLAttributes<HTMLSelectElement>, "children"> & {
  options: SelectOption[];
};

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(({ className, options, ...props }, ref) => (
  <span className="relative block">
    <select
      ref={ref}
      className={cn(FIELD_CLASS, "cursor-pointer appearance-none truncate pr-11", className)}
      {...props}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value} disabled={option.disabled}>
          {option.label}
        </option>
      ))}
    </select>
    <ChevronDownIcon
      className="pointer-events-none absolute right-4 top-1/2 size-[18px] -translate-y-1/2 text-muted-foreground"
    />
  </span>
));
Select.displayName = "Select";
