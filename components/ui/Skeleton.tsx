import { cn } from "@/lib/utils";

interface SkeletonProps {
  className?: string;
  variant?: "text" | "circle" | "card";
}

export function Skeleton({ className, variant = "text" }: SkeletonProps) {
  return (
    <div
      className={cn(
        "animate-pulse bg-bg-hover",
        variant === "circle" && "rounded-full",
        variant === "card" && "rounded-[var(--radius-lg)]",
        variant === "text" && "rounded-[var(--radius-md)]",
        className
      )}
    />
  );
}
