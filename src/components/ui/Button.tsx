import type { ReactNode, ButtonHTMLAttributes } from "react";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
}

export function Button({
  children,
  variant = "primary",
  size = "md",
  className = "",
  ...props
}: ButtonProps) {
  const baseStyles =
    "font-extrabold rounded-full transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 whitespace-nowrap capitalize";

  const variantStyles = {
    primary: "bg-accent-green text-[#1d3c06] hover:bg-accent-green/90",
    secondary: "bg-white/5 text-white hover:bg-white/10",
    ghost: "bg-transparent text-white hover:bg-white/5",
    danger: "bg-accent-red text-white hover:bg-accent-red/90",
  };

  const sizeStyles = {
    sm: "px-4 py-2 text-sm h-10",
    md: "px-6 py-3 text-base h-12",
    lg: "px-6 py-4 text-lg h-16",
  };

  return (
    <button
      className={`${baseStyles} ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
