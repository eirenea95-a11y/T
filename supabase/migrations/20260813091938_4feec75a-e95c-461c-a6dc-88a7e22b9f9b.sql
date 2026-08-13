
CREATE TYPE public.app_role AS ENUM ('control_room_operator','senior_engineer','regulator_liaison','site_safety_officer','field_inspector','system_administrator');
CREATE TYPE public.risk_tier AS ENUM ('normal','watch','alert','emergency');
CREATE TYPE public.org_type AS ENUM ('mining_company','regulator','platform');
CREATE TYPE public.sub_tier AS ENUM ('remote_watch','site_guard','full_assurance');
CREATE TYPE public.facility_type AS ENUM ('engineered_dam','artisanal_pile');
CREATE TYPE public.consequence_class AS ENUM ('low','significant','high','very_high','extreme');
CREATE TYPE public.alert_status AS ENUM ('open','acknowledged','engineer_reviewed','resolved');
CREATE TYPE public.sensor_status AS ENUM ('online','offline','battery_low','maintenance');
CREATE TYPE public.confidence_level AS ENUM ('high','unconfirmed','provisional');

CREATE TABLE public.organizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  org_type public.org_type NOT NULL DEFAULT 'mining_company',
  subscription_tier public.sub_tier NOT NULL DEFAULT 'remote_watch',
  jurisdiction text NOT NULL DEFAULT 'Rwanda',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.organizations TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.organizations TO authenticated;
GRANT ALL ON public.organizations TO service_role;
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  organization_id uuid REFERENCES public.organizations(id),
  full_name text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  phone text,
  timezone text NOT NULL DEFAULT 'Africa/Kigali',
  on_shift boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT, INSERT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role);
$$;

CREATE OR REPLACE FUNCTION public.is_oversight(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id
    AND role IN ('control_room_operator','senior_engineer','regulator_liaison','system_administrator'));
$$;

CREATE OR REPLACE FUNCTION public.user_org(_user_id uuid)
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT organization_id FROM public.profiles WHERE id = _user_id;
$$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name',''), COALESCE(NEW.email,''))
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END; $$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE TABLE public.sites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id),
  name text NOT NULL,
  district text NOT NULL,
  country text NOT NULL DEFAULT 'Rwanda',
  facility_type public.facility_type NOT NULL DEFAULT 'engineered_dam',
  consequence_class public.consequence_class NOT NULL DEFAULT 'significant',
  latitude double precision NOT NULL,
  longitude double precision NOT NULL,
  footprint jsonb NOT NULL DEFAULT '[]'::jsonb,
  evacuation_zone text,
  design_doc_ref text,
  eor_user_id uuid REFERENCES auth.users(id),
  eor_name text,
  baseline_months integer NOT NULL DEFAULT 0,
  baseline_building boolean NOT NULL DEFAULT true,
  current_tier public.risk_tier NOT NULL DEFAULT 'normal',
  tier_confidence public.confidence_level NOT NULL DEFAULT 'unconfirmed',
  deformation_rate_mm_yr numeric NOT NULL DEFAULT 0,
  last_pass_at timestamptz,
  last_review_at date,
  next_review_due date,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.sites TO authenticated;
GRANT ALL ON public.sites TO service_role;
ALTER TABLE public.sites ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.site_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id uuid NOT NULL REFERENCES public.sites(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  UNIQUE (site_id, user_id)
);
GRANT SELECT, INSERT, DELETE ON public.site_assignments TO authenticated;
GRANT ALL ON public.site_assignments TO service_role;
ALTER TABLE public.site_assignments ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.can_view_site(_user_id uuid, _site_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.is_oversight(_user_id)
     OR EXISTS (SELECT 1 FROM public.sites s WHERE s.id = _site_id AND s.organization_id = public.user_org(_user_id))
     OR EXISTS (SELECT 1 FROM public.site_assignments a WHERE a.site_id = _site_id AND a.user_id = _user_id);
$$;

CREATE TABLE public.insar_readings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id uuid NOT NULL REFERENCES public.sites(id) ON DELETE CASCADE,
  measured_at timestamptz NOT NULL,
  cumulative_displacement_mm numeric NOT NULL DEFAULT 0,
  velocity_mm_yr numeric NOT NULL DEFAULT 0,
  source text NOT NULL DEFAULT 'sentinel-1',
  coherence numeric,
  quality_flag text NOT NULL DEFAULT 'good',
  seasonal_baseline_mm_yr numeric,
  seasonal_band_mm_yr numeric
);
CREATE INDEX ON public.insar_readings (site_id, measured_at DESC);
GRANT SELECT, INSERT ON public.insar_readings TO authenticated;
GRANT ALL ON public.insar_readings TO service_role;
ALTER TABLE public.insar_readings ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.rainfall_readings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id uuid NOT NULL REFERENCES public.sites(id) ON DELETE CASCADE,
  measured_at timestamptz NOT NULL,
  rainfall_mm numeric NOT NULL DEFAULT 0
);
CREATE INDEX ON public.rainfall_readings (site_id, measured_at DESC);
GRANT SELECT, INSERT ON public.rainfall_readings TO authenticated;
GRANT ALL ON public.rainfall_readings TO service_role;
ALTER TABLE public.rainfall_readings ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.sensors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id uuid NOT NULL REFERENCES public.sites(id) ON DELETE CASCADE,
  sensor_type text NOT NULL,
  label text NOT NULL,
  unit text NOT NULL DEFAULT '',
  status public.sensor_status NOT NULL DEFAULT 'online',
  battery_pct integer,
  last_seen_at timestamptz,
  calibration_due date,
  hard_threshold numeric,
  latest_value numeric,
  device_credential_id text,
  installed_at date NOT NULL DEFAULT CURRENT_DATE
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.sensors TO authenticated;
GRANT ALL ON public.sensors TO service_role;
ALTER TABLE public.sensors ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.sensor_readings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sensor_id uuid NOT NULL REFERENCES public.sensors(id) ON DELETE CASCADE,
  site_id uuid NOT NULL REFERENCES public.sites(id) ON DELETE CASCADE,
  measured_at timestamptz NOT NULL,
  value numeric NOT NULL
);
CREATE INDEX ON public.sensor_readings (sensor_id, measured_at DESC);
GRANT SELECT, INSERT ON public.sensor_readings TO authenticated;
GRANT ALL ON public.sensor_readings TO service_role;
ALTER TABLE public.sensor_readings ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id uuid NOT NULL REFERENCES public.sites(id) ON DELETE CASCADE,
  tier public.risk_tier NOT NULL,
  previous_tier public.risk_tier,
  confidence public.confidence_level NOT NULL DEFAULT 'unconfirmed',
  status public.alert_status NOT NULL DEFAULT 'open',
  trigger_reason text NOT NULL,
  provisional boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  ack_deadline timestamptz,
  acknowledged_by uuid REFERENCES auth.users(id),
  acknowledged_at timestamptz,
  escalated_at timestamptz,
  engineer_review_by uuid REFERENCES auth.users(id),
  engineer_review_at timestamptz,
  engineer_note text,
  resolved_at timestamptz,
  resolution_reason text,
  resolution_note text
);
CREATE INDEX ON public.alerts (site_id, created_at DESC);
GRANT SELECT, INSERT, UPDATE ON public.alerts TO authenticated;
GRANT ALL ON public.alerts TO service_role;
ALTER TABLE public.alerts ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  alert_id uuid NOT NULL REFERENCES public.alerts(id) ON DELETE CASCADE,
  site_id uuid NOT NULL REFERENCES public.sites(id) ON DELETE CASCADE,
  channel text NOT NULL,
  recipient_role public.app_role,
  recipient text NOT NULL,
  body text NOT NULL,
  dispatched_at timestamptz NOT NULL DEFAULT now(),
  delivery_status text NOT NULL DEFAULT 'sent'
);
GRANT SELECT, INSERT ON public.notifications TO authenticated;
GRANT ALL ON public.notifications TO service_role;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES auth.users(id),
  actor_name text,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id uuid,
  site_id uuid REFERENCES public.sites(id) ON DELETE SET NULL,
  detail jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON public.audit_log (created_at DESC);
GRANT SELECT, INSERT ON public.audit_log TO authenticated;
GRANT ALL ON public.audit_log TO service_role;
ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.inspections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id uuid NOT NULL REFERENCES public.sites(id) ON DELETE CASCADE,
  inspector_id uuid NOT NULL REFERENCES auth.users(id),
  inspector_name text,
  category text NOT NULL,
  item text NOT NULL,
  severity text NOT NULL DEFAULT 'normal',
  note text,
  photo_url text,
  latitude double precision,
  longitude double precision,
  captured_offline boolean NOT NULL DEFAULT false,
  payload_signature text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.inspections TO authenticated;
GRANT ALL ON public.inspections TO service_role;
ALTER TABLE public.inspections ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.annotations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id uuid NOT NULL REFERENCES public.sites(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES auth.users(id),
  author_name text,
  series text NOT NULL DEFAULT 'insar',
  point_at timestamptz NOT NULL,
  note text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.annotations TO authenticated;
GRANT ALL ON public.annotations TO service_role;
ALTER TABLE public.annotations ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id uuid NOT NULL REFERENCES public.sites(id) ON DELETE CASCADE,
  title text NOT NULL,
  doc_type text NOT NULL DEFAULT 'design',
  url text,
  uploaded_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, DELETE ON public.documents TO authenticated;
GRANT ALL ON public.documents TO service_role;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.threshold_configs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id uuid NOT NULL REFERENCES public.sites(id) ON DELETE CASCADE,
  parameter text NOT NULL,
  current_value numeric NOT NULL,
  proposed_value numeric,
  status text NOT NULL DEFAULT 'active',
  proposed_by uuid REFERENCES auth.users(id),
  approved_by uuid REFERENCES auth.users(id),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.threshold_configs TO authenticated;
GRANT ALL ON public.threshold_configs TO service_role;
ALTER TABLE public.threshold_configs ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.comms_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id uuid NOT NULL REFERENCES public.sites(id) ON DELETE CASCADE,
  alert_id uuid REFERENCES public.alerts(id) ON DELETE SET NULL,
  channel text NOT NULL DEFAULT 'sms',
  direction text NOT NULL DEFAULT 'outbound',
  counterparty text NOT NULL,
  message text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.comms_log TO authenticated;
GRANT ALL ON public.comms_log TO service_role;
ALTER TABLE public.comms_log ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.satellite_passes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id uuid NOT NULL REFERENCES public.sites(id) ON DELETE CASCADE,
  pass_at timestamptz NOT NULL,
  source text NOT NULL DEFAULT 'sentinel-1',
  quality_flag text NOT NULL DEFAULT 'good',
  note text
);
GRANT SELECT, INSERT ON public.satellite_passes TO authenticated;
GRANT ALL ON public.satellite_passes TO service_role;
ALTER TABLE public.satellite_passes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "orgs readable by authenticated" ON public.organizations FOR SELECT TO authenticated USING (true);
CREATE POLICY "orgs readable at signup" ON public.organizations FOR SELECT TO anon USING (true);
CREATE POLICY "orgs managed by admin" ON public.organizations FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'system_administrator')) WITH CHECK (public.has_role(auth.uid(),'system_administrator'));

CREATE POLICY "own profile select" ON public.profiles FOR SELECT TO authenticated
  USING (id = auth.uid() OR public.is_oversight(auth.uid()) OR organization_id = public.user_org(auth.uid()));
CREATE POLICY "own profile insert" ON public.profiles FOR INSERT TO authenticated WITH CHECK (id = auth.uid());
CREATE POLICY "own profile update" ON public.profiles FOR UPDATE TO authenticated USING (id = auth.uid()) WITH CHECK (id = auth.uid());

CREATE POLICY "roles select" ON public.user_roles FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.has_role(auth.uid(),'system_administrator'));
CREATE POLICY "roles self assign non admin" ON public.user_roles FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND role <> 'system_administrator');

CREATE POLICY "sites select" ON public.sites FOR SELECT TO authenticated USING (public.can_view_site(auth.uid(), id));
CREATE POLICY "sites admin write" ON public.sites FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'system_administrator')) WITH CHECK (public.has_role(auth.uid(),'system_administrator'));
CREATE POLICY "sites tier update by control room" ON public.sites FOR UPDATE TO authenticated
  USING (public.is_oversight(auth.uid())) WITH CHECK (public.is_oversight(auth.uid()));

CREATE POLICY "assignments select" ON public.site_assignments FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_oversight(auth.uid()));
CREATE POLICY "assignments admin write" ON public.site_assignments FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(),'system_administrator'));
CREATE POLICY "assignments admin delete" ON public.site_assignments FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(),'system_administrator'));

CREATE POLICY "insar select" ON public.insar_readings FOR SELECT TO authenticated USING (public.can_view_site(auth.uid(), site_id));
CREATE POLICY "insar insert oversight" ON public.insar_readings FOR INSERT TO authenticated WITH CHECK (public.is_oversight(auth.uid()));
CREATE POLICY "rain select" ON public.rainfall_readings FOR SELECT TO authenticated USING (public.can_view_site(auth.uid(), site_id));
CREATE POLICY "rain insert oversight" ON public.rainfall_readings FOR INSERT TO authenticated WITH CHECK (public.is_oversight(auth.uid()));
CREATE POLICY "sensors select" ON public.sensors FOR SELECT TO authenticated USING (public.can_view_site(auth.uid(), site_id));
CREATE POLICY "sensors admin write" ON public.sensors FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'system_administrator')) WITH CHECK (public.has_role(auth.uid(),'system_administrator'));
CREATE POLICY "sensor readings select" ON public.sensor_readings FOR SELECT TO authenticated USING (public.can_view_site(auth.uid(), site_id));
CREATE POLICY "sensor readings insert" ON public.sensor_readings FOR INSERT TO authenticated WITH CHECK (public.is_oversight(auth.uid()));
CREATE POLICY "passes select" ON public.satellite_passes FOR SELECT TO authenticated USING (public.can_view_site(auth.uid(), site_id));
CREATE POLICY "passes insert" ON public.satellite_passes FOR INSERT TO authenticated WITH CHECK (public.is_oversight(auth.uid()));

CREATE POLICY "alerts select" ON public.alerts FOR SELECT TO authenticated USING (public.can_view_site(auth.uid(), site_id));
CREATE POLICY "alerts insert" ON public.alerts FOR INSERT TO authenticated WITH CHECK (public.is_oversight(auth.uid()));
CREATE POLICY "alerts update by acknowledgers" ON public.alerts FOR UPDATE TO authenticated
  USING (
    (public.is_oversight(auth.uid()) AND NOT public.has_role(auth.uid(),'regulator_liaison'))
    OR (public.has_role(auth.uid(),'site_safety_officer') AND public.can_view_site(auth.uid(), site_id))
    OR public.has_role(auth.uid(),'system_administrator')
  )
  WITH CHECK (
    (public.is_oversight(auth.uid()) AND NOT public.has_role(auth.uid(),'regulator_liaison'))
    OR (public.has_role(auth.uid(),'site_safety_officer') AND public.can_view_site(auth.uid(), site_id))
    OR public.has_role(auth.uid(),'system_administrator')
  );

CREATE POLICY "notifications select" ON public.notifications FOR SELECT TO authenticated USING (public.can_view_site(auth.uid(), site_id));
CREATE POLICY "notifications insert" ON public.notifications FOR INSERT TO authenticated WITH CHECK (public.is_oversight(auth.uid()));

CREATE POLICY "audit select" ON public.audit_log FOR SELECT TO authenticated
  USING ((site_id IS NULL AND public.is_oversight(auth.uid())) OR (site_id IS NOT NULL AND public.can_view_site(auth.uid(), site_id)));
CREATE POLICY "audit insert" ON public.audit_log FOR INSERT TO authenticated WITH CHECK (actor_id = auth.uid());

CREATE POLICY "inspections select" ON public.inspections FOR SELECT TO authenticated USING (public.can_view_site(auth.uid(), site_id));
CREATE POLICY "inspections insert" ON public.inspections FOR INSERT TO authenticated
  WITH CHECK (inspector_id = auth.uid() AND public.can_view_site(auth.uid(), site_id));

CREATE POLICY "annotations select" ON public.annotations FOR SELECT TO authenticated USING (public.can_view_site(auth.uid(), site_id));
CREATE POLICY "annotations insert" ON public.annotations FOR INSERT TO authenticated
  WITH CHECK (author_id = auth.uid() AND public.can_view_site(auth.uid(), site_id));

CREATE POLICY "documents select" ON public.documents FOR SELECT TO authenticated USING (public.can_view_site(auth.uid(), site_id));
CREATE POLICY "documents insert" ON public.documents FOR INSERT TO authenticated WITH CHECK (public.can_view_site(auth.uid(), site_id));
CREATE POLICY "documents delete admin" ON public.documents FOR DELETE TO authenticated USING (public.has_role(auth.uid(),'system_administrator'));

CREATE POLICY "thresholds select" ON public.threshold_configs FOR SELECT TO authenticated USING (public.can_view_site(auth.uid(), site_id));
CREATE POLICY "thresholds propose" ON public.threshold_configs FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(),'senior_engineer') OR public.has_role(auth.uid(),'system_administrator'));
CREATE POLICY "thresholds update" ON public.threshold_configs FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(),'senior_engineer') OR public.has_role(auth.uid(),'system_administrator'))
  WITH CHECK (public.has_role(auth.uid(),'senior_engineer') OR public.has_role(auth.uid(),'system_administrator'));

CREATE POLICY "comms select" ON public.comms_log FOR SELECT TO authenticated USING (public.can_view_site(auth.uid(), site_id));
CREATE POLICY "comms insert" ON public.comms_log FOR INSERT TO authenticated WITH CHECK (public.can_view_site(auth.uid(), site_id));

INSERT INTO public.organizations (id, name, org_type, subscription_tier, jurisdiction) VALUES
 ('11111111-1111-1111-1111-111111111111','Rwanda Mines, Petroleum and Gas Board','regulator','full_assurance','Rwanda'),
 ('22222222-2222-2222-2222-222222222222','TailSentry Control Room','platform','full_assurance','Rwanda'),
 ('33333333-3333-3333-3333-333333333333','Nyakabingo Mining Ltd','mining_company','full_assurance','Rwanda'),
 ('44444444-4444-4444-4444-444444444444','Rutongo Tin Holdings','mining_company','site_guard','Rwanda'),
 ('55555555-5555-5555-5555-555555555555','Gatumba Cooperative Mines','mining_company','remote_watch','Rwanda');

INSERT INTO public.sites (id, organization_id, name, district, facility_type, consequence_class, latitude, longitude, evacuation_zone, design_doc_ref, eor_name, baseline_months, baseline_building, current_tier, tier_confidence, deformation_rate_mm_yr, last_pass_at, last_review_at, next_review_due) VALUES
 ('a0000000-0000-0000-0000-000000000001','33333333-3333-3333-3333-333333333333','Nyakabingo TSF 1','Rulindo','engineered_dam','very_high',-1.8231,29.9456,'Downstream valley, 2.5 km radius incl. Kigoma village','NYK-TSF1-DES-2019','Dr. Alice Mukamana',26,false,'alert','high',41.2, now() - interval '2 days', '2023-05-14','2026-05-14'),
 ('a0000000-0000-0000-0000-000000000002','33333333-3333-3333-3333-333333333333','Nyakabingo TSF 2','Rulindo','engineered_dam','high',-1.8402,29.9612,'Downstream 1.2 km corridor','NYK-TSF2-DES-2021','Dr. Alice Mukamana',24,false,'watch','unconfirmed',14.6, now() - interval '4 days', '2024-02-02','2027-02-02'),
 ('a0000000-0000-0000-0000-000000000003','44444444-4444-4444-4444-444444444444','Rutongo Main Impoundment','Rulindo','engineered_dam','extreme',-1.7789,30.0123,'Rutongo town northern sector','RUT-MI-DES-2017','Eng. Jean-Paul Habimana',31,false,'emergency','high',96.4, now() - interval '1 day', '2022-11-20','2025-11-20'),
 ('a0000000-0000-0000-0000-000000000004','44444444-4444-4444-4444-444444444444','Rutongo North Pile','Rulindo','artisanal_pile','significant',-1.7601,30.0290,'Access road corridor','RUT-NP-2020','Eng. Jean-Paul Habimana',18,false,'normal','high',3.1, now() - interval '3 days', '2024-08-09','2029-08-09'),
 ('a0000000-0000-0000-0000-000000000005','55555555-5555-5555-5555-555555555555','Gatumba Pile A','Ngororero','artisanal_pile','significant',-1.8890,29.5321,'Riverside settlements 800 m','GAT-A-2022',NULL,14,false,'watch','unconfirmed',17.9, now() - interval '6 days', '2023-09-30','2028-09-30'),
 ('a0000000-0000-0000-0000-000000000006','55555555-5555-5555-5555-555555555555','Gatumba Pile B','Ngororero','artisanal_pile','low',-1.9012,29.5480,'Not yet mapped','GAT-B-2023',NULL,7,true,'normal','provisional',6.4, now() - interval '9 days', NULL, NULL),
 ('a0000000-0000-0000-0000-000000000007','33333333-3333-3333-3333-333333333333','Musha Tailings Basin','Rwamagana','engineered_dam','high',-1.9612,30.3455,'Musha sector eastern zone','MUS-TB-DES-2018','Dr. Alice Mukamana',28,false,'normal','high',2.2, now() - interval '5 days', '2024-01-15','2027-01-15'),
 ('a0000000-0000-0000-0000-000000000008','44444444-4444-4444-4444-444444444444','Bugarama Gypsum TSF','Rusizi','engineered_dam','very_high',-2.6789,29.0021,'Bugarama plain, 3 km','BUG-TSF-DES-2016','Eng. Jean-Paul Habimana',30,false,'normal','high',5.7, now() - interval '14 days', '2021-06-01','2024-06-01');

INSERT INTO public.insar_readings (site_id, measured_at, cumulative_displacement_mm, velocity_mm_yr, source, coherence, quality_flag, seasonal_baseline_mm_yr, seasonal_band_mm_yr)
SELECT s.id,
       now() - ((59 - g) * interval '12 days'),
       ROUND((s.deformation_rate_mm_yr * (g::numeric/60) * (g::numeric/60) * 2 + random()*2)::numeric, 2),
       ROUND(GREATEST(0, s.deformation_rate_mm_yr * (0.25 + 0.75 * (g::numeric/60)) + (random()-0.5)*3)::numeric, 2),
       CASE WHEN s.current_tier IN ('alert','emergency') AND g > 50 THEN 'commercial-sar' ELSE 'sentinel-1' END,
       ROUND((0.6 + random()*0.35)::numeric,2),
       CASE WHEN g % 17 = 0 THEN 'atmospheric-noise' ELSE 'good' END,
       ROUND((s.deformation_rate_mm_yr * 0.35)::numeric,2),
       ROUND((s.deformation_rate_mm_yr * 0.18 + 2)::numeric,2)
FROM public.sites s CROSS JOIN generate_series(1,60) g;

INSERT INTO public.satellite_passes (site_id, pass_at, source, quality_flag, note)
SELECT site_id, measured_at, source, quality_flag,
  CASE WHEN quality_flag <> 'good' THEN 'Atmospheric noise — treated as data gap, not "no movement"' ELSE NULL END
FROM public.insar_readings;

INSERT INTO public.rainfall_readings (site_id, measured_at, rainfall_mm)
SELECT s.id, now() - ((104 - g) * interval '7 days'),
  ROUND((GREATEST(0, 30 + 45 * sin( (extract(doy from (now() - ((104-g)*interval '7 days')))::numeric / 365.0) * 2 * pi() ) + random()*20))::numeric,1)
FROM public.sites s CROSS JOIN generate_series(1,104) g;

INSERT INTO public.sensors (site_id, sensor_type, label, unit, status, battery_pct, last_seen_at, calibration_due, hard_threshold, latest_value, device_credential_id)
VALUES
 ('a0000000-0000-0000-0000-000000000001','piezometer','PZ-01 toe','kPa','online',88, now() - interval '20 minutes', '2026-11-01', 180, 164, 'dev-nyk-pz01'),
 ('a0000000-0000-0000-0000-000000000001','pond_level','Freeboard gauge','m','online',74, now() - interval '15 minutes', '2026-10-12', 1.5, 2.1, 'dev-nyk-fb01'),
 ('a0000000-0000-0000-0000-000000000001','gnss','GNSS crest N','mm','online',91, now() - interval '10 minutes', '2027-01-20', 60, 38, 'dev-nyk-gnss1'),
 ('a0000000-0000-0000-0000-000000000001','crackmeter','CM-crest-3','mm','battery_low',12, now() - interval '3 hours', '2026-09-01', 25, 11, 'dev-nyk-cm3'),
 ('a0000000-0000-0000-0000-000000000002','piezometer','PZ-02 mid','kPa','online',65, now() - interval '35 minutes', '2026-12-05', 175, 121, 'dev-nyk2-pz02'),
 ('a0000000-0000-0000-0000-000000000002','seepage','Toe weir flow','L/min','offline',0, now() - interval '3 days', '2026-08-15', 40, 18, 'dev-nyk2-sp1'),
 ('a0000000-0000-0000-0000-000000000003','piezometer','PZ-A1','kPa','online',95, now() - interval '5 minutes', '2027-02-01', 200, 214, 'dev-rut-pz1'),
 ('a0000000-0000-0000-0000-000000000003','pond_level','Decant freeboard','m','online',83, now() - interval '6 minutes', '2026-11-30', 1.2, 0.9, 'dev-rut-fb1'),
 ('a0000000-0000-0000-0000-000000000003','ground_radar','Slope radar unit','mm/hr','online',100, now() - interval '2 minutes', '2027-03-01', 5, 7.4, 'dev-rut-radar'),
 ('a0000000-0000-0000-0000-000000000003','inclinometer','INC-3 downstream','mm','online',77, now() - interval '18 minutes', '2026-10-20', 45, 39, 'dev-rut-inc3'),
 ('a0000000-0000-0000-0000-000000000003','seismometer','Micro-seismic array','events/hr','online',69, now() - interval '9 minutes', '2027-01-05', 12, 9, 'dev-rut-seis'),
 ('a0000000-0000-0000-0000-000000000005','piezometer','PZ-G1','kPa','online',54, now() - interval '2 hours', '2026-09-22', 160, 118, 'dev-gat-pz1'),
 ('a0000000-0000-0000-0000-000000000005','gnss','GNSS pile crest','mm','maintenance',44, now() - interval '2 days', '2026-07-18', 50, 22, 'dev-gat-gnss1');

INSERT INTO public.sensor_readings (sensor_id, site_id, measured_at, value)
SELECT sn.id, sn.site_id, now() - ((71 - g) * interval '6 hours'),
  ROUND((COALESCE(sn.latest_value,10) * (0.7 + 0.3 * (g::numeric/72)) + (random()-0.5) * COALESCE(sn.latest_value,10) * 0.06)::numeric, 2)
FROM public.sensors sn CROSS JOIN generate_series(1,72) g;

INSERT INTO public.threshold_configs (site_id, parameter, current_value, status)
SELECT id, 'seasonal_band_multiplier', 1.5, 'active' FROM public.sites
UNION ALL SELECT id, 'watch_consecutive_passes', 3, 'active' FROM public.sites
UNION ALL SELECT id, 'inverse_velocity_days_to_failure', 30, 'active' FROM public.sites;

INSERT INTO public.alerts (id, site_id, tier, previous_tier, confidence, status, trigger_reason, provisional, created_at, ack_deadline, acknowledged_at, engineer_review_at, engineer_note)
VALUES
 ('b0000000-0000-0000-0000-000000000001','a0000000-0000-0000-0000-000000000003','emergency','alert','high','engineer_reviewed','Inverse-velocity projection indicates failure window of 19 days; piezometer PZ-A1 at 214 kPa exceeds 200 kPa design limit; ground radar 7.4 mm/hr above 5 mm/hr threshold.', false, now() - interval '3 hours', now() - interval '2 hours 45 minutes', now() - interval '2 hours 52 minutes', now() - interval '2 hours 10 minutes','Confirmed. Downstream evacuation zone activated; continuous review mode in effect.'),
 ('b0000000-0000-0000-0000-000000000002','a0000000-0000-0000-0000-000000000001','alert','watch','high','acknowledged','Velocity increasing pass-over-pass (4 consecutive passes); GNSS crest N confirms same direction of movement.', false, now() - interval '40 minutes', now() - interval '25 minutes', now() - interval '31 minutes', NULL, NULL),
 ('b0000000-0000-0000-0000-000000000003','a0000000-0000-0000-0000-000000000002','watch','normal','unconfirmed','open','Deformation above seasonal envelope for 3 consecutive passes; no corroborating ground sensor (seepage weir offline).', false, now() - interval '11 hours', now() - interval '10 hours 45 minutes', NULL, NULL, NULL),
 ('b0000000-0000-0000-0000-000000000004','a0000000-0000-0000-0000-000000000005','watch','normal','unconfirmed','acknowledged','Sustained deviation from site seasonal baseline over 3 passes following a rainfall peak 5 weeks prior.', false, now() - interval '2 days', now() - interval '2 days' + interval '15 minutes', now() - interval '2 days' + interval '9 minutes', NULL, NULL),
 ('b0000000-0000-0000-0000-000000000005','a0000000-0000-0000-0000-000000000006','watch','normal','provisional','acknowledged','Provisional: site still in baseline-building (7 of 12 months). Deviation flagged but Emergency-tier automation suppressed.', true, now() - interval '5 days', now() - interval '5 days' + interval '15 minutes', now() - interval '5 days' + interval '12 minutes', NULL, NULL);

UPDATE public.alerts SET resolved_at = now() - interval '4 days', resolution_reason = 'seasonal_rainfall', resolution_note = 'Correlated with rainfall peak 5 weeks earlier; baseline recalibrated.', status = 'resolved'
WHERE id = 'b0000000-0000-0000-0000-000000000005';

INSERT INTO public.notifications (alert_id, site_id, channel, recipient_role, recipient, body)
VALUES
 ('b0000000-0000-0000-0000-000000000001','a0000000-0000-0000-0000-000000000003','sms','regulator_liaison','+250 788 000 101','EMERGENCY: Rutongo Main Impoundment — failure projection 19 days. Immediate response required.'),
 ('b0000000-0000-0000-0000-000000000001','a0000000-0000-0000-0000-000000000003','sms','site_safety_officer','+250 788 000 202','EMERGENCY: Restrict access and initiate evacuation of Rutongo town northern sector.'),
 ('b0000000-0000-0000-0000-000000000001','a0000000-0000-0000-0000-000000000003','sms',NULL,'District Emergency Services — Rulindo','EMERGENCY tailings alert: Rutongo Main Impoundment. Pre-mapped evacuation zone activated.'),
 ('b0000000-0000-0000-0000-000000000002','a0000000-0000-0000-0000-000000000001','email','control_room_operator','controlroom@tailsentry.rw','ALERT tier: Nyakabingo TSF 1 — acceleration confirmed by GNSS.');

INSERT INTO public.comms_log (site_id, alert_id, channel, direction, counterparty, message) VALUES
 ('a0000000-0000-0000-0000-000000000003','b0000000-0000-0000-0000-000000000001','sms','outbound','Site Safety Officer — Rutongo','Evacuation zone activation confirmed?'),
 ('a0000000-0000-0000-0000-000000000003','b0000000-0000-0000-0000-000000000001','sms','inbound','Site Safety Officer — Rutongo','Confirmed. Zone cleared at 14:20, 61 personnel accounted for.'),
 ('a0000000-0000-0000-0000-000000000001','b0000000-0000-0000-0000-000000000002','radio','outbound','Nyakabingo control','Increase local monitoring to daily reporting until further notice.');

INSERT INTO public.documents (site_id, title, doc_type) VALUES
 ('a0000000-0000-0000-0000-000000000003','Rutongo Main Impoundment — Design Report 2017','design'),
 ('a0000000-0000-0000-0000-000000000003','Annual Dam Safety Inspection 2024','inspection'),
 ('a0000000-0000-0000-0000-000000000001','Drone LiDAR survey — March 2026','survey'),
 ('a0000000-0000-0000-0000-000000000001','Nyakabingo TSF 1 — Design Report 2019','design');

INSERT INTO public.audit_log (actor_name, action, entity_type, entity_id, site_id, detail) VALUES
 ('System','alert.created','alert','b0000000-0000-0000-0000-000000000001','a0000000-0000-0000-0000-000000000003','{"tier":"emergency"}'),
 ('J. Uwase (Control Room)','alert.acknowledged','alert','b0000000-0000-0000-0000-000000000001','a0000000-0000-0000-0000-000000000003','{"within_minutes":8}'),
 ('Eng. J-P Habimana','alert.engineer_review','alert','b0000000-0000-0000-0000-000000000001','a0000000-0000-0000-0000-000000000003','{"sign_off":true}'),
 ('System','alert.created','alert','b0000000-0000-0000-0000-000000000002','a0000000-0000-0000-0000-000000000001','{"tier":"alert"}');
