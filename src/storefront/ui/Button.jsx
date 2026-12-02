import { Link } from "@/storefront/lib/router";
import { cn } from "@/storefront/lib/cn";

const baseStyles =
  "inline-flex items-center justify-center gap-2 font-semibold tracking-wide transition-all duration-500 focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer";

const variantStyles = {
  primary:
    "bg-ink text-ivory hover:bg-primary focus:ring-gold",
  secondary:
    "border border-line-soft bg-transparent text-foreground hover:border-gold hover:bg-ink hover:text-ivory focus:ring-gold",
  link: "bg-transparent p-0 text-primary underline hover:text-action focus:ring-primary",
};

const sizeStyles = {
  sm: "px-3 py-1.5 text-xs rounded-md",
  md: "px-5 py-2.5 text-sm rounded-full",
  lg: "px-9 py-3.5 text-sm uppercase tracking-[0.18em] rounded-full",
};

function Button({
  children,
  variant = "primary",
  size = "md",
  className,
  as,
  ...props
}) {
  const Component = as?.toLowerCase() === "link" ? Link : as || "button";

  const combinedStyles = cn(
    baseStyles,
    variantStyles[variant],
    sizeStyles[size],
    className,
  );

  return (
    <Component className={combinedStyles} {...props}>
      {children}
    </Component>
  );
}

export default Button;
