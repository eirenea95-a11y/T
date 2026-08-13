
-- language preference
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS language text NOT NULL DEFAULT 'en';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS mfa_enrolled boolean NOT NULL DEFAULT false;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS supervised_shift_done boolean NOT NULL DEFAULT false;

-- INCIDENTS (Section 8.2) — distinct from Alert
CREATE TABLE IF NOT EXISTS public.incidents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id uuid NOT NULL REFERENCES public.sites(id) ON DELETE CASCADE,
  opened_at timestamptz NOT NULL DEFAULT now(),
  closed_at timestamptz,
  status text NOT NULL DEFAULT 'open',
  severity text NOT NULL DEFAULT 'watch',
  title text NOT NULL,
  summary text,
  narrative jsonb NOT NULL DEFAULT '[]'::jsonb,
  alert_ids uuid[] NOT NULL DEFAULT '{}',
  lead_engineer text,
  regulator_notified_at timestamptz,
  post_event_review text,
  created_by uuid
);
GRANT SELECT, INSERT, UPDATE ON public.incidents TO authenticated;
GRANT ALL ON public.incidents TO service_role;
ALTER TABLE public.incidents ENABLE ROW LEVEL SECURITY;
CREATE POLICY "incidents_select" ON public.incidents FOR SELECT TO authenticated USING (public.can_view_site(auth.uid(), site_id));
CREATE POLICY "incidents_insert" ON public.incidents FOR INSERT TO authenticated WITH CHECK (public.can_view_site(auth.uid(), site_id) AND NOT public.has_role(auth.uid(),'regulator_liaison'::app_role));
CREATE POLICY "incidents_update" ON public.incidents FOR UPDATE TO authenticated USING (public.can_view_site(auth.uid(), site_id) AND NOT public.has_role(auth.uid(),'regulator_liaison'::app_role));

-- SENSOR MAINTENANCE TICKETS (12.19)
CREATE TABLE IF NOT EXISTS public.maintenance_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id uuid NOT NULL REFERENCES public.sites(id) ON DELETE CASCADE,
  sensor_id uuid REFERENCES public.sensors(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz,
  status text NOT NULL DEFAULT 'open',
  priority text NOT NULL DEFAULT 'routine',
  fault_type text NOT NULL DEFAULT 'other',
  description text NOT NULL,
  assignee text,
  resolution text,
  created_by uuid
);
GRANT SELECT, INSERT, UPDATE ON public.maintenance_tickets TO authenticated;
GRANT ALL ON public.maintenance_tickets TO service_role;
ALTER TABLE public.maintenance_tickets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "mt_select" ON public.maintenance_tickets FOR SELECT TO authenticated USING (public.can_view_site(auth.uid(), site_id));
CREATE POLICY "mt_insert" ON public.maintenance_tickets FOR INSERT TO authenticated WITH CHECK (public.can_view_site(auth.uid(), site_id));
CREATE POLICY "mt_update" ON public.maintenance_tickets FOR UPDATE TO authenticated USING (public.can_view_site(auth.uid(), site_id));

-- SUPPORT / HELPDESK TICKETS (12.7) — separate channel from alerts
CREATE TABLE IF NOT EXISTS public.support_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid,
  requester_name text,
  subject text NOT NULL,
  body text NOT NULL,
  severity text NOT NULL DEFAULT 'routine',
  status text NOT NULL DEFAULT 'open',
  sla_due timestamptz,
  first_response_at timestamptz,
  resolution text
);
GRANT SELECT, INSERT, UPDATE ON public.support_tickets TO authenticated;
GRANT ALL ON public.support_tickets TO service_role;
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "st_select" ON public.support_tickets FOR SELECT TO authenticated USING (public.is_oversight(auth.uid()) OR organization_id = public.user_org(auth.uid()));
CREATE POLICY "st_insert" ON public.support_tickets FOR INSERT TO authenticated WITH CHECK (organization_id = public.user_org(auth.uid()) OR public.is_oversight(auth.uid()));
CREATE POLICY "st_update" ON public.support_tickets FOR UPDATE TO authenticated USING (public.is_oversight(auth.uid()));

-- SHIFT HANDOVER (9.5.6)
CREATE TABLE IF NOT EXISTS public.shift_handovers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  outgoing_operator text NOT NULL,
  incoming_operator text,
  shift_label text NOT NULL DEFAULT 'day',
  open_items jsonb NOT NULL DEFAULT '[]'::jsonb,
  watch_sites uuid[] NOT NULL DEFAULT '{}',
  notes text NOT NULL,
  acknowledged_at timestamptz,
  acknowledged_by uuid,
  created_by uuid
);
GRANT SELECT, INSERT, UPDATE ON public.shift_handovers TO authenticated;
GRANT ALL ON public.shift_handovers TO service_role;
ALTER TABLE public.shift_handovers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "sh_select" ON public.shift_handovers FOR SELECT TO authenticated USING (public.is_oversight(auth.uid()));
CREATE POLICY "sh_insert" ON public.shift_handovers FOR INSERT TO authenticated WITH CHECK (public.is_oversight(auth.uid()) AND NOT public.has_role(auth.uid(),'regulator_liaison'::app_role));
CREATE POLICY "sh_update" ON public.shift_handovers FOR UPDATE TO authenticated USING (public.is_oversight(auth.uid()) AND NOT public.has_role(auth.uid(),'regulator_liaison'::app_role));

-- VERSIONED THRESHOLD CHANGES (12.9)
CREATE TABLE IF NOT EXISTS public.threshold_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  threshold_id uuid REFERENCES public.threshold_configs(id) ON DELETE CASCADE,
  site_id uuid NOT NULL REFERENCES public.sites(id) ON DELETE CASCADE,
  version int NOT NULL DEFAULT 1,
  parameter text NOT NULL,
  previous_value numeric,
  proposed_value numeric NOT NULL,
  rationale text NOT NULL,
  simulation jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'proposed',
  proposed_by uuid,
  proposed_by_name text,
  approved_by uuid,
  approved_by_name text,
  created_at timestamptz NOT NULL DEFAULT now(),
  applied_at timestamptz,
  rolled_back_at timestamptz
);
GRANT SELECT, INSERT, UPDATE ON public.threshold_versions TO authenticated;
GRANT ALL ON public.threshold_versions TO service_role;
ALTER TABLE public.threshold_versions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tv_select" ON public.threshold_versions FOR SELECT TO authenticated USING (public.can_view_site(auth.uid(), site_id));
CREATE POLICY "tv_insert" ON public.threshold_versions FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(),'senior_engineer'::app_role) OR public.has_role(auth.uid(),'system_administrator'::app_role));
CREATE POLICY "tv_update" ON public.threshold_versions FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'system_administrator'::app_role));

-- OPTICAL IMAGERY (3.7)
CREATE TABLE IF NOT EXISTS public.optical_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id uuid NOT NULL REFERENCES public.sites(id) ON DELETE CASCADE,
  captured_at timestamptz NOT NULL,
  source text NOT NULL DEFAULT 'sentinel-2',
  cloud_cover_pct numeric NOT NULL DEFAULT 0,
  pond_area_ha numeric,
  image_url text,
  notes text
);
GRANT SELECT ON public.optical_images TO authenticated;
GRANT ALL ON public.optical_images TO service_role;
ALTER TABLE public.optical_images ENABLE ROW LEVEL SECURITY;
CREATE POLICY "oi_select" ON public.optical_images FOR SELECT TO authenticated USING (public.can_view_site(auth.uid(), site_id));

-- DEVICE CREDENTIALS (8.4)
CREATE TABLE IF NOT EXISTS public.device_credentials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id uuid NOT NULL REFERENCES public.sites(id) ON DELETE CASCADE,
  device_key text NOT NULL UNIQUE,
  secret_hash text NOT NULL,
  transport text NOT NULL DEFAULT 'https',
  rate_limit_per_min int NOT NULL DEFAULT 60,
  last_seen_at timestamptz,
  revoked boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.device_credentials TO authenticated;
GRANT ALL ON public.device_credentials TO service_role;
ALTER TABLE public.device_credentials ENABLE ROW LEVEL SECURITY;
CREATE POLICY "dc_select_admin" ON public.device_credentials FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'system_administrator'::app_role));

-- SITE TEMPLATES (12.6)
CREATE TABLE IF NOT EXISTS public.site_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  facility_type public.facility_type NOT NULL DEFAULT 'engineered_dam',
  sensor_set jsonb NOT NULL DEFAULT '[]'::jsonb,
  threshold_set jsonb NOT NULL DEFAULT '[]'::jsonb,
  checklist_config jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.site_templates TO authenticated;
GRANT ALL ON public.site_templates TO service_role;
ALTER TABLE public.site_templates ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tpl_select" ON public.site_templates FOR SELECT TO authenticated USING (true);

-- ONBOARDING TASKS (12.6)
CREATE TABLE IF NOT EXISTS public.onboarding_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id uuid NOT NULL REFERENCES public.sites(id) ON DELETE CASCADE,
  step_key text NOT NULL,
  step_order int NOT NULL DEFAULT 1,
  status text NOT NULL DEFAULT 'pending',
  completed_at timestamptz,
  completed_by uuid,
  note text,
  UNIQUE (site_id, step_key)
);
GRANT SELECT, INSERT, UPDATE ON public.onboarding_tasks TO authenticated;
GRANT ALL ON public.onboarding_tasks TO service_role;
ALTER TABLE public.onboarding_tasks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ob_select" ON public.onboarding_tasks FOR SELECT TO authenticated USING (public.can_view_site(auth.uid(), site_id));
CREATE POLICY "ob_write" ON public.onboarding_tasks FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(),'system_administrator'::app_role));
CREATE POLICY "ob_update" ON public.onboarding_tasks FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'system_administrator'::app_role));

-- PLATFORM STATUS (12.3) — public status page
CREATE TABLE IF NOT EXISTS public.platform_status_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  started_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz,
  component text NOT NULL,
  status text NOT NULL DEFAULT 'operational',
  title text NOT NULL,
  detail text
);
GRANT SELECT ON public.platform_status_events TO anon, authenticated;
GRANT ALL ON public.platform_status_events TO service_role;
ALTER TABLE public.platform_status_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "status_public_read" ON public.platform_status_events FOR SELECT TO anon, authenticated USING (true);

-- SEED
INSERT INTO public.platform_status_events (component, status, title, detail, started_at, resolved_at)
VALUES
 ('Alert pipeline','operational','All alerting services operational','Ingestion, fusion and notification dispatch nominal.', now() - interval '30 days', now() - interval '30 days'),
 ('Sentinel-1 ingestion','operational','Scheduled ingestion running','Last successful global run completed on schedule.', now() - interval '2 days', now() - interval '2 days'),
 ('SMS gateway','degraded','Primary SMS gateway latency','Primary gateway latency above 20s; secondary gateway failover exercised successfully.', now() - interval '6 hours', now() - interval '4 hours');

INSERT INTO public.site_templates (name, facility_type, sensor_set, threshold_set, checklist_config) VALUES
 ('Engineered dam — Site Guard baseline','engineered_dam',
  '["piezometer","pond_level","gnss","crackmeter","seepage"]'::jsonb,
  '[{"parameter":"pore_pressure_kpa","value":180},{"parameter":"freeboard_m","value":1.0},{"parameter":"velocity_mm_yr","value":25}]'::jsonb,
  '["Tailings surface","Embankment / berms","Seepage flow","Ancillary infrastructure","Vegetation / miscellaneous","Instrumentation"]'::jsonb),
 ('Artisanal pile — Remote Watch baseline','artisanal_pile',
  '[]'::jsonb,
  '[{"parameter":"velocity_mm_yr","value":30}]'::jsonb,
  '["Tailings surface","Embankment / berms","Seepage flow"]'::jsonb);

INSERT INTO public.optical_images (site_id, captured_at, source, cloud_cover_pct, pond_area_ha, notes)
SELECT s.id, now() - (n || ' days')::interval, 'sentinel-2', (random()*40)::numeric(5,1), (8 + random()*4)::numeric(6,2),
       CASE WHEN n = 5 THEN 'Decant pond migration toward north embankment visible.' ELSE 'Routine visual cross-validation pass.' END
FROM public.sites s CROSS JOIN generate_series(5, 65, 30) AS n;

INSERT INTO public.onboarding_tasks (site_id, step_key, step_order, status, completed_at)
SELECT s.id, k.key, k.ord,
       CASE WHEN s.baseline_building AND k.ord > 2 THEN 'pending' ELSE 'complete' END,
       CASE WHEN s.baseline_building AND k.ord > 2 THEN NULL ELSE now() - interval '20 days' END
FROM public.sites s
CROSS JOIN (VALUES ('site_registration',1),('insar_backfill',2),('sensor_installation',3),('calibration_test_alert',4),('go_live',5)) AS k(key, ord);

INSERT INTO public.maintenance_tickets (site_id, sensor_id, status, priority, fault_type, description, assignee)
SELECT sn.site_id, sn.id, 'open', 'high', 'offline', 'Sensor stopped reporting; battery or LoRaWAN gateway suspected. Raised via maintenance channel, not the safety alert channel.', 'Field maintenance crew'
FROM public.sensors sn WHERE sn.status <> 'online' LIMIT 3;

INSERT INTO public.shift_handovers (outgoing_operator, incoming_operator, shift_label, notes, open_items, acknowledged_at)
VALUES ('J. Uwase','P. Habimana','night',
 'Two sites remain on Watch after sustained rainfall. Nyakabingo piezometer P-02 trending upward but within threshold — recheck at 06:00 pass.',
 '[{"item":"Recheck Nyakabingo P-02 after 06:00 pass","done":false},{"item":"Chase field crew on offline crackmeter","done":false}]'::jsonb,
 now() - interval '8 hours');
