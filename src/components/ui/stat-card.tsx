import * as React from "react";
import { cn } from "@/common/lib/utils";

type StatTone =
  | "neutral"
  | "brand"
  | "success"
  | "calories"
  | "protein"
  | "carbs"
  | "fat";

const toneStyles: Record<StatTone, { icon: string; bar: string }> = {
  neutral: {
    icon: "bg-secondary text-foreground",
    bar: "bg-foreground/20",
  },
  brand: {
    icon: "bg-brand-soft text-brand-ink border border-brand-border/70",
    bar: "bg-brand",
  },
  success: {
    icon: "bg-success-soft text-success",
    bar: "bg-success",
  },
  calories: {
    icon: "bg-macro-calories-soft text-macro-calories",
    bar: "bg-macro-calories",
  },
  protein: {
    icon: "bg-macro-protein-soft text-macro-protein",
    bar: "bg-macro-protein",
  },
  carbs: {
    icon: "bg-macro-carbs-soft text-macro-carbs",
    bar: "bg-macro-carbs",
  },
  fat: {
    icon: "bg-macro-fat-soft text-macro-fat",
    bar: "bg-macro-fat",
  },
};

interface StatCardProps {
  label: string;
  value: string | number;
  unit?: string;
  icon?: React.ReactNode;
  tone?: StatTone;
  hint?: string;
  progress?: number; // 0-100 optional progress bar
  className?: string;
}

export function StatCard({
  label,
  value,
  unit,
  icon,
  tone = "neutral",
  hint,
  progress,
  className,
}: StatCardProps) {
  const styles = toneStyles[tone];
  const clampedProgress =
    typeof progress === "number" ? Math.max(0, Math.min(100, progress)) : null;

  return (
    <div
      className={cn(
        "rounded-2xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(20,20,19,0.04)] flex flex-col gap-3",
        className
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {label}
        </span>
        {icon && (
          <div
            className={cn(
              "flex h-9 w-9 items-center justify-center rounded-xl shrink-0",
              styles.icon
            )}
          >
            {icon}
          </div>
        )}
      </div>

      <div className="flex items-baseline gap-1.5">
        <span className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground tabular-nums">
          {value}
        </span>
        {unit && (
          <span className="text-xs font-semibold text-muted-foreground">
            {unit}
          </span>
        )}
      </div>

      {clampedProgress !== null && (
        <div className="h-1.5 w-full rounded-full bg-secondary overflow-hidden">
          <div
            className={cn("h-full rounded-full transition-all duration-300", styles.bar)}
            style={{ width: `${clampedProgress}%` }}
          />
        </div>
      )}

      {hint && (
        <p className="text-xs text-muted-foreground leading-snug">{hint}</p>
      )}
    </div>
  );
}
