import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface SiteRow {
  id: string;
  organization_id: string;
  name: string;
  district: string;
  country: string;
  facility_type: string;
  consequence_class: string;
  latitude: number;
  longitude: number;
  evacuation_zone: string | null;
  design_doc_ref: string | null;
  eor_name: string | null;
  baseline_months: number;
  baseline_building: boolean;
  current_tier: "normal" | "watch" | "alert" | "emergency";
  tier_confidence: "high" | "unconfirmed" | "provisional";
  deformation_rate_mm_yr: number;
  last_pass_at: string | null;
  last_review_at: string | null;
  next_review_due: string | null;
  organizations?: { name: string; subscription_tier: string } | null;
}

export function useSites() {
  return useQuery({
    queryKey: ["sites"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("sites")
        .select("*, organizations(name, subscription_tier)")
        .order("name");
      if (error) throw error;
      return (data ?? []) as unknown as SiteRow[];
    },
  });
}

export function useSite(siteId: string) {
  return useQuery({
    queryKey: ["site", siteId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("sites")
        .select("*, organizations(name, subscription_tier)")
        .eq("id", siteId)
        .maybeSingle();
      if (error) throw error;
      return data as unknown as SiteRow | null;
    },
  });
}

export function useSensors(siteId?: string) {
  return useQuery({
    queryKey: ["sensors", siteId ?? "all"],
    queryFn: async () => {
      let q = supabase.from("sensors").select("*").order("label");
      if (siteId) q = q.eq("site_id", siteId);
      const { data, error } = await q;
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useInsar(siteId: string) {
  return useQuery({
    queryKey: ["insar", siteId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("insar_readings")
        .select("*")
        .eq("site_id", siteId)
        .order("measured_at");
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useRainfall(siteId: string) {
  return useQuery({
    queryKey: ["rainfall", siteId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("rainfall_readings")
        .select("*")
        .eq("site_id", siteId)
        .order("measured_at");
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useSensorReadings(siteId: string) {
  return useQuery({
    queryKey: ["sensor-readings", siteId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("sensor_readings")
        .select("*")
        .eq("site_id", siteId)
        .order("measured_at");
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useAlerts(siteId?: string) {
  return useQuery({
    queryKey: ["alerts", siteId ?? "all"],
    queryFn: async () => {
      let q = supabase.from("alerts").select("*, sites(name, district)").order("created_at", { ascending: false });
      if (siteId) q = q.eq("site_id", siteId);
      const { data, error } = await q;
      if (error) throw error;
      return data ?? [];
    },
    refetchInterval: 15000,
  });
}

export function useAuditLog(siteId?: string) {
  return useQuery({
    queryKey: ["audit", siteId ?? "all"],
    queryFn: async () => {
      let q = supabase.from("audit_log").select("*").order("created_at", { ascending: false }).limit(200);
      if (siteId) q = q.eq("site_id", siteId);
      const { data, error } = await q;
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useSatellitePasses(siteId: string) {
  return useQuery({
    queryKey: ["passes", siteId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("satellite_passes")
        .select("*")
        .eq("site_id", siteId)
        .order("pass_at", { ascending: false })
        .limit(40);
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useDocuments(siteId: string) {
  return useQuery({
    queryKey: ["documents", siteId],
    queryFn: async () => {
      const { data, error } = await supabase.from("documents").select("*").eq("site_id", siteId);
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useAnnotations(siteId: string) {
  return useQuery({
    queryKey: ["annotations", siteId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("annotations")
        .select("*")
        .eq("site_id", siteId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useInspections(siteId?: string) {
  return useQuery({
    queryKey: ["inspections", siteId ?? "all"],
    queryFn: async () => {
      let q = supabase
        .from("inspections")
        .select("*, sites(name)")
        .order("created_at", { ascending: false })
        .limit(100);
      if (siteId) q = q.eq("site_id", siteId);
      const { data, error } = await q;
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useCommsLog(siteId?: string) {
  return useQuery({
    queryKey: ["comms", siteId ?? "all"],
    queryFn: async () => {
      let q = supabase.from("comms_log").select("*").order("created_at", { ascending: false }).limit(100);
      if (siteId) q = q.eq("site_id", siteId);
      const { data, error } = await q;
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useNotifications(alertId?: string) {
  return useQuery({
    queryKey: ["notifications", alertId ?? "all"],
    queryFn: async () => {
      let q = supabase.from("notifications").select("*").order("dispatched_at", { ascending: false }).limit(100);
      if (alertId) q = q.eq("alert_id", alertId);
      const { data, error } = await q;
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useThresholds(siteId?: string) {
  return useQuery({
    queryKey: ["thresholds", siteId ?? "all"],
    queryFn: async () => {
      let q = supabase.from("threshold_configs").select("*, sites(name)").order("parameter");
      if (siteId) q = q.eq("site_id", siteId);
      const { data, error } = await q;
      if (error) throw error;
      return data ?? [];
    },
  });
}

export async function writeAudit(entry: {
  action: string;
  entity_type: string;
  entity_id?: string;
  site_id?: string;
  detail?: Record<string, unknown>;
  actor_name?: string | null;
}) {
  const { data: userData } = await supabase.auth.getUser();
  const uid = userData.user?.id;
  if (!uid) return;
  await supabase.from("audit_log").insert({
    actor_id: uid,
    actor_name: entry.actor_name ?? userData.user?.email ?? null,
    action: entry.action,
    entity_type: entry.entity_type,
    entity_id: entry.entity_id ?? null,
    site_id: entry.site_id ?? null,
    detail: (entry.detail ?? {}) as never,
  });
}
