import { cn } from "@/lib/utils";
import { TIER_META, type RiskTier, type Confidence } from "@/lib/tailsentry";

export function TierBadge({
  tier,
  confidence,
  baselineBuilding,
  className,
  size = "md",
}: {
  tier: RiskTier;
  confidence?: Confidence;
  baselineBuilding?: boolean;
  className?: string;
  size?: "sm" | "md";
}) {
  if (baselineBuilding) {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-md border border-border bg-muted px-2 py-0.5 font-medium text-muted-foreground",
          size === "sm" ? "text-[11px]" : "text-xs",
          className,
        )}
      >
        <span aria-hidden>◌</span> Baseline building
      </span>
    );
  }
  const meta = TIER_META[tier];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 font-semibold uppercase tracking-wide",
        meta.token,
        meta.text,
        meta.border,
        size === "sm" ? "text-[11px]" : "text-xs",
        className,
      )}
    >
      <span aria-hidden>{meta.icon}</span>
      {meta.label}
      {confidence === "unconfirmed" && <span className="font-normal normal-case opacity-80">· unconfirmed</span>}
      {confidence === "provisional" && <span className="font-normal normal-case opacity-80">· provisional</span>}
    </span>
  );
}
