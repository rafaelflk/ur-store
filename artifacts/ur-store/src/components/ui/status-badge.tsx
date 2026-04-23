import React from "react";
import { cn } from "@/lib/utils";
import { Badge } from "./badge";

type StatusVariant = "default" | "success" | "warning" | "destructive" | "neutral";

interface StatusBadgeProps {
  status: string;
  label: string;
  variantMap?: Record<string, StatusVariant>;
  className?: string;
}

export function StatusBadge({ status, label, variantMap, className }: StatusBadgeProps) {
  const variant = variantMap?.[status] || "default";

  const variantStyles = {
    default: "bg-primary/10 text-primary hover:bg-primary/20 border-transparent",
    success: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/25 border-transparent",
    warning: "bg-amber-500/15 text-amber-700 dark:text-amber-400 hover:bg-amber-500/25 border-transparent",
    destructive: "bg-rose-500/15 text-rose-700 dark:text-rose-400 hover:bg-rose-500/25 border-transparent",
    neutral: "bg-muted text-muted-foreground hover:bg-muted/80 border-transparent",
  };

  return (
    <Badge variant="outline" className={cn(variantStyles[variant], className)}>
      {label}
    </Badge>
  );
}
