import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import { forwardRef } from "react";
import { cn } from "@/lib/utils";

/**
 * Zina buttons stand on a hard ink "step": hover lifts them, a click presses them down onto the step.
 */
export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl font-semibold select-none transition-[transform,box-shadow,background-color,color] duration-150 ease-[cubic-bezier(.2,.8,.2,1)] disabled:pointer-events-none disabled:opacity-45 [&_svg]:size-[1.1em] [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary:
          "bg-primary text-primary-fg border-[1.5px] border-step shadow-[3px_3px_0_0_var(--step)] hover:-translate-x-px hover:-translate-y-px hover:shadow-[4px_4px_0_0_var(--step)] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none",
        accent:
          "bg-accent text-accent-fg dark:text-[#2b1f00] border-[1.5px] border-step shadow-[3px_3px_0_0_var(--step)] hover:-translate-x-px hover:-translate-y-px hover:shadow-[4px_4px_0_0_var(--step)] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none",
        secondary:
          "bg-card text-fg border-[1.5px] border-fg/80 shadow-[3px_3px_0_0_var(--step)] hover:-translate-x-px hover:-translate-y-px hover:shadow-[4px_4px_0_0_var(--step)] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none",
        outline: "border-[1.5px] border-fg/70 bg-transparent text-fg hover:bg-card active:translate-y-px",
        ghost: "text-fg-muted hover:text-fg hover:bg-fg/[0.06]",
        danger:
          "bg-error text-white border-[1.5px] border-step shadow-[3px_3px_0_0_var(--step)] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none",
        link: "text-primary underline underline-offset-4 decoration-2 hover:decoration-accent px-0 h-auto min-h-0",
      },
      size: {
        sm: "h-9 px-3 text-sm",
        md: "h-11 px-4 text-[15px]",
        lg: "h-13 px-6 text-base",
        icon: "size-11",
        "icon-sm": "size-9",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant, size, loading, children, disabled, ...props },
  ref,
) {
  return (
    <button ref={ref} className={cn(buttonVariants({ variant, size }), className)} disabled={disabled || loading} {...props}>
      {loading && <Loader2 className="animate-spin" />}
      {children}
    </button>
  );
});
