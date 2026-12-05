import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import { forwardRef } from "react";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl font-semibold transition-[background,color,box-shadow,transform] duration-150 active:translate-y-px disabled:pointer-events-none disabled:opacity-50 select-none [&_svg]:size-[1.1em] [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "bg-primary text-primary-fg hover:bg-primary-strong shadow-[0_1px_0_0_rgba(0,0,0,0.12),inset_0_-2px_0_0_rgba(0,0,0,0.12)]",
        accent: "bg-accent text-[#3d2c00] hover:brightness-105 shadow-[inset_0_-2px_0_0_rgba(0,0,0,0.12)]",
        secondary: "bg-bg-soft text-fg hover:bg-bg-sunk border border-line",
        outline: "border border-line-strong bg-card text-fg hover:bg-bg-soft",
        ghost: "text-fg-muted hover:text-fg hover:bg-bg-soft",
        danger: "bg-error text-white hover:brightness-95",
        link: "text-primary underline-offset-4 hover:underline px-0 h-auto min-h-0",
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
