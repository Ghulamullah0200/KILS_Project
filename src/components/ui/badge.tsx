import * as React from "react";
import { clsx } from "clsx";

export type BadgeVariant = "default" | "navy" | "teal" | "success" | "warning" | "danger";

const badgeStyles: Record<BadgeVariant, string> = {
  default: "bg-canvas text-ink border-line",
  navy: "bg-navy-50 text-navy border-navy/20",
  teal: "bg-teal-light text-teal border-teal/30",
  success: "bg-success-light text-success border-success/30",
  warning: "bg-warning-light text-warning border-warning/30",
  danger: "bg-danger-light text-danger border-danger/30",
};

export function Badge({
  variant = "default",
  className,
  children,
}: {
  variant?: BadgeVariant;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={clsx(
        "inline-flex items-center px-2 py-0.5 text-xs font-semibold rounded border whitespace-nowrap",
        badgeStyles[variant],
        className
      )}
    >
      {children}
    </span>
  );
}
