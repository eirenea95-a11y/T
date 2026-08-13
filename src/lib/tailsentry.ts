// TailSentry domain constants and the alert-threshold methodology (Spec §6).
// This module is the single implementation of tier logic — do not duplicate it.

export type RiskTier = "normal" | "watch" | "alert" | "emergency";
export type Confidence = "high" | "unconfirmed" | "provisional";
export type AppRole =
  | "control_room_operator"
  | "senior_engineer"
  | "regulator_liaison"
  | "site_safety_officer"
  | "field_inspector"
  | "system_administrator";

export const TIER_ORDER: RiskTier[] = ["normal", "watch", "alert", "emergency"];

export const TIER_META: Record<
  RiskTier,
  { label: string; meaning: string; token: string; text: string; border: string; dot: string; icon: string }
> = {
  normal: {
    label: "Normal",
    meaning: "Within seasonal baseline",
    token: "bg-normal/15",
    text: "text-normal",
    border: "border-normal/40",
    dot: "bg-normal",
    icon: "✓",
  },
  watch: {
    label: "Watch",
    meaning: "Sustained deviation from baseline, not yet accelerating",
    token: "bg-watch/15",
    text: "text-watch",
    border: "border-watch/40",
    dot: "bg-watch",
    icon: "◆",
  },
  alert: {
    label: "Alert",
    meaning: "Confirmed acceleration, cross-validated where ground sensors exist",
    token: "bg-alert/15",
    text: "text-alert",
    border: "border-alert/40",
    dot: "bg-alert",
    icon: "▲",
  },
  emergency: {
    label: "Emergency",
    meaning: "Inverse-velocity failure projection or hard sensor threshold breach",
    token: "bg-emergency/20",
    text: "text-emergency",
    border: "border-emergency/50",
    dot: "bg-emergency",
    icon: "■",
  },
};

export const ROLE_META: Record<AppRole, { label: string; description: string }> = {
  control_room_operator: {
    label: "Control Room Operator",
    description:
      "Monitors the live dashboard, triages incoming anomalies, acknowledges and dispatches alerts. Minimum 2 on shift at all times.",
  },
  senior_engineer: {
    label: "Senior Geotechnical Engineer (on-call)",
    description:
      "Reviews all Alert-tier-and-above events within 1 hour; final technical sign-off before Emergency-tier external notification. Acts as Engineer of Record.",
  },
  regulator_liaison: {
    label: "Regulator Liaison",
    description: "Named regulator staff with oversight visibility across all sites; primary regulator point of contact.",
  },
  site_safety_officer: {
    label: "Site Safety Officer",
    description:
      "Mining company staff responsible for a specific site; receives and must acknowledge alerts for their site; manages access restriction and evacuation.",
  },
  field_inspector: {
    label: "Field Inspector",
    description: "Dispatched to verify flagged sites in person; logs findings back into the platform via mobile.",
  },
  system_administrator: {
    label: "System Administrator",
    description: "Platform team; manages site registration, sensor provisioning, user accounts, threshold overrides.",
  },
};

export const RBAC_MATRIX: {
  role: AppRole;
  visibility: string;
  acknowledge: string;
  thresholds: string;
  users: string;
}[] = [
  {
    role: "control_room_operator",
    visibility: "All sites (their org's jurisdiction)",
    acknowledge: "Yes",
    thresholds: "No",
    users: "No",
  },
  {
    role: "senior_engineer",
    visibility: "All sites (their org's jurisdiction)",
    acknowledge: "Yes",
    thresholds: "Proposes only, admin approves",
    users: "No",
  },
  {
    role: "regulator_liaison",
    visibility: "All sites in jurisdiction (read + oversight)",
    acknowledge: "View only",
    thresholds: "No",
    users: "No",
  },
  {
    role: "site_safety_officer",
    visibility: "Own organization's site(s)",
    acknowledge: "Yes, for own site(s)",
    thresholds: "No",
    users: "No",
  },
  {
    role: "field_inspector",
    visibility: "Assigned site(s) only, mobile",
    acknowledge: "Can log findings, not acknowledge",
    thresholds: "No",
    users: "No",
  },
  { role: "system_administrator", visibility: "All sites", acknowledge: "Yes", thresholds: "Yes", users: "Yes" },
];

export const OVERSIGHT_ROLES: AppRole[] = [
  "control_room_operator",
  "senior_engineer",
  "regulator_liaison",
  "system_administrator",
];

export const SENSOR_TYPES: Record<string, { label: string; measures: string; signal: string }> = {
  piezometer: {
    label: "Piezometer (vibrating wire / pneumatic)",
    measures: "Pore water pressure",
    signal: "Static liquefaction precursor — highest-priority ground signal",
  },
  pond_level: {
    label: "Pond level / freeboard gauge",
    measures: "Distance between water level and dam crest",
    signal: "Overtopping risk — a leading historical cause of failure",
  },
  inclinometer: {
    label: "Inclinometer",
    measures: "Subsurface lateral movement profile",
    signal: "Internal shear movement",
  },
  gnss: { label: "GNSS receiver", measures: "Continuous point displacement", signal: "Cross-validation of InSAR" },
  total_station: {
    label: "Robotic total station / prism",
    measures: "High-precision point deformation",
    signal: "Cross-validation of InSAR",
  },
  crackmeter: { label: "Crackmeter / extensometer", measures: "Surface crack width", signal: "Visible surface distress" },
  seismometer: { label: "Seismometer", measures: "Micro-seismicity", signal: "Internal shearing activity" },
  seepage: { label: "Seepage flow meter / weir", measures: "Seepage volume", signal: "Internal erosion / piping risk" },
  ground_radar: {
    label: "Ground-based slope stability radar",
    measures: "Continuous surface velocity",
    signal: "Fastest-responding layer — can independently trigger Alert/Emergency",
  },
  water_quality: {
    label: "Water quality probe (ESG module)",
    measures: "Seepage/effluent chemistry",
    signal: "Leaching and environmental compliance, distinct from structural risk",
  },
};

export const INSPECTION_CHECKLIST: { category: string; items: string[] }[] = [
  {
    category: "Tailings surface",
    items: ["Decant pond size/position", "Freeboard level", "Beach slope", "Vortex / whirlpool presence"],
  },
  {
    category: "Embankment / berms",
    items: ["Cracking", "Bulging at toe", "Weeping", "Piping", "Sloughing", "Subsidence / sinkholes", "Erosion"],
  },
  { category: "Seepage flow", items: ["New or changed seepage location", "Seepage colour", "Clarity", "Flow rate"] },
  {
    category: "Ancillary infrastructure",
    items: ["Decant facility integrity", "Gate / fencing condition", "Pump condition", "Pipeline condition"],
  },
  { category: "Vegetation / miscellaneous", items: ["New or changed vegetation", "Animal burrows"] },
  { category: "Instrumentation", items: ["Physical condition of sensors", "Evidence of tampering or damage"] },
];

export const SUBSCRIPTION_TIERS = [
  {
    id: "remote_watch",
    name: "Remote Watch",
    coverage: "Sentinel-1 InSAR only",
    sensors: "None",
    alerting: "Email/SMS, no SLA",
    customer: "Small / artisanal sites",
  },
  {
    id: "site_guard",
    name: "Site Guard",
    coverage: "InSAR + on-site sensors, daily commercial SAR available",
    sensors: "Piezometers, GNSS, crackmeters",
    alerting: "Tiered alerts, 24 hr SLA",
    customer: "Mid-size mechanized operations",
  },
  {
    id: "full_assurance",
    name: "Full Assurance",
    coverage: "InSAR + dense sensor network + optional ground-based radar + drone LiDAR",
    sensors: "Full array with redundancy",
    alerting: "24/7 control room, engineer on-call",
    customer: "Large impoundments, investor-grade sites",
  },
] as const;

export const CONSEQUENCE_LABELS: Record<string, string> = {
  low: "Low",
  significant: "Significant",
  high: "High",
  very_high: "Very high",
  extreme: "Extreme",
};

/** Formal safety review interval per GISTM-style consequence classification. */
export function reviewIntervalYears(consequence: string): number {
  return ["high", "very_high", "extreme"].includes(consequence) ? 3 : 5;
}

export const ACK_WINDOW_MINUTES = 15;
export const ENGINEER_REVIEW_MINUTES = 60;
export const GROUND_VERIFICATION_HOURS = 72;

// ---------------------------------------------------------------------------
// §6 Alert threshold methodology
// ---------------------------------------------------------------------------

export interface InsarPoint {
  measured_at: string;
  velocity_mm_yr: number;
  cumulative_displacement_mm: number;
  quality_flag: string;
  seasonal_baseline_mm_yr: number | null;
  seasonal_band_mm_yr: number | null;
}

export interface SensorState {
  sensor_type: string;
  label: string;
  status: string;
  latest_value: number | null;
  hard_threshold: number | null;
}

export interface TierEvaluation {
  tier: RiskTier;
  confidence: Confidence;
  reasons: string[];
  provisional: boolean;
  passesAboveBaseline: number;
  accelerating: boolean;
  inverseVelocityDays: number | null;
  breaches: string[];
  staleData: boolean;
}

/**
 * Inverse-velocity (Fukuzono) projection: fit the recent 1/v trend and project
 * the time at which 1/v reaches zero. Returns days-to-failure or null.
 * §6.5 — a strong signal but never the sole basis for downgrading a hard breach.
 */
export function inverseVelocityDays(series: InsarPoint[]): number | null {
  const pts: { t: number; iv: number }[] = series
    .filter((p) => p.quality_flag === "good" && p.velocity_mm_yr > 0.5)
    .slice(-5)
    .map((p) => ({ t: new Date(p.measured_at).getTime() / 86400000, iv: 1 / p.velocity_mm_yr }));
  if (pts.length < 3) return null;
  const n = pts.length;
  const meanT = pts.reduce((s, p) => s + p.t, 0) / n;
  const meanIv = pts.reduce((s, p) => s + p.iv, 0) / n;
  const num = pts.reduce((s, p) => s + (p.t - meanT) * (p.iv - meanIv), 0);
  const den = pts.reduce((s, p) => s + (p.t - meanT) ** 2, 0);
  if (den === 0) return null;
  const slope = num / den;
  if (slope >= 0) return null; // 1/v not trending to zero
  const intercept = meanIv - slope * meanT;
  const tZero = -intercept / slope;
  const days = tZero - pts[pts.length - 1]!.t;
  if (!isFinite(days) || days <= 0 || days > 365) return null;
  return Math.round(days);
}

/** Full tier evaluation per §6.1–6.5, including fusion confidence weighting. */
export function evaluateTier(args: {
  series: InsarPoint[];
  sensors: SensorState[];
  baselineMonths: number;
  revisitDays?: number;
}): TierEvaluation {
  const { series, sensors, baselineMonths } = args;
  const revisitDays = args.revisitDays ?? 12;
  const reasons: string[] = [];
  const breaches: string[] = [];
  const good = series.filter((p) => p.quality_flag === "good");
  const last = good[good.length - 1];

  const staleData = last
    ? (Date.now() - new Date(last.measured_at).getTime()) / 86400000 > revisitDays * 2
    : true;
  if (staleData) reasons.push("Most recent valid pass is older than two revisit cycles — stale data, tier not current.");

  // Consecutive passes above the site's own seasonal envelope (§6.4).
  let passesAboveBaseline = 0;
  for (let i = good.length - 1; i >= 0; i--) {
    const p = good[i]!;
    const base = p.seasonal_baseline_mm_yr ?? 0;
    const band = p.seasonal_band_mm_yr ?? 2;
    if (p.velocity_mm_yr > base + band) passesAboveBaseline++;
    else break;
  }

  // Acceleration pass-over-pass.
  const tail = good.slice(-4).map((p) => p.velocity_mm_yr);
  const accelerating = tail.length >= 3 && tail.every((v, i) => i === 0 || v > tail[i - 1]!);

  const ivDays = inverseVelocityDays(good);

  // Hard ground-sensor threshold breaches (§6.2 Emergency, §6.3 never downgraded).
  for (const s of sensors) {
    if (s.hard_threshold == null || s.latest_value == null || s.status === "offline") continue;
    const breached =
      s.sensor_type === "pond_level" ? s.latest_value < s.hard_threshold : s.latest_value > s.hard_threshold;
    if (breached) {
      breaches.push(
        `${s.label}: ${s.latest_value} vs design limit ${s.hard_threshold}${
          s.sensor_type === "pond_level" ? " (minimum operational freeboard)" : ""
        }`,
      );
    }
  }

  const activeSensors = sensors.filter((s) => s.status !== "offline");
  const corroborating = activeSensors.length > 0 && passesAboveBaseline > 0;

  let tier: RiskTier = "normal";
  if (passesAboveBaseline >= 3) {
    tier = "watch";
    reasons.push(`Deformation above the site's seasonal envelope for ${passesAboveBaseline} consecutive passes.`);
  }
  if (accelerating && passesAboveBaseline >= 2) {
    tier = "alert";
    reasons.push("Velocity increasing pass-over-pass (acceleration confirmed).");
  }
  if (ivDays !== null && ivDays <= 30) {
    tier = "emergency";
    reasons.push(`Inverse-velocity projection yields a near-term failure window of ~${ivDays} days.`);
  }
  if (breaches.length > 0) {
    // A hard sensor breach is never downgraded for lack of satellite confirmation.
    tier = "emergency";
    reasons.push(`Hard ground-sensor threshold breach: ${breaches.join("; ")}.`);
  }

  const baselineBuilding = baselineMonths < 12;
  let provisional = false;
  if (baselineBuilding) {
    provisional = true;
    if (tier === "emergency" && breaches.length === 0) {
      tier = "alert";
      reasons.push("Emergency-tier automation suppressed: site is still baseline-building (<12 months InSAR history).");
    }
  }

  let confidence: Confidence = "unconfirmed";
  if (baselineBuilding) confidence = "provisional";
  else if (corroborating || breaches.length > 0) confidence = "high";
  if (confidence === "unconfirmed" && tier !== "normal") {
    reasons.push(
      "No corroborating ground sensor available — tier shown as unconfirmed and a ground-verification task is raised.",
    );
  }

  return {
    tier,
    confidence,
    reasons,
    provisional,
    passesAboveBaseline,
    accelerating,
    inverseVelocityDays: ivDays,
    breaches,
    staleData,
  };
}

export function tierRank(tier: RiskTier) {
  return TIER_ORDER.indexOf(tier);
}

export function minutesSince(iso: string | null | undefined) {
  if (!iso) return null;
  return Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
}

export function formatUtcAndLocal(iso: string | null | undefined) {
  if (!iso) return "—";
  const d = new Date(iso);
  const local = d.toLocaleString("en-GB", { timeZone: "Africa/Kigali", hour12: false });
  return `${local} (UTC+2)`;
}
