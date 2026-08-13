// TailSentry API v1 - Site & Sensor Management (Spec §12.3, §12.4)
import { createServerFn } from '@tanstack/start';
import { z } from 'zod';
import { createClient } from '@supabase/supabase-js';

const createSiteSchema = z.object({
  name: z.string().min(2),
  organization_id: z.string().uuid(),
  location: z.object({
    type: z.literal('Point'),
    coordinates: z.tuple([z.number(), z.number()]) // [lng, lat]
  }),
  baseline_start: z.string().date(),
  site_safety_officer_email: z.string().email(),
  template_from: z.string().uuid().optional() // Clone from existing site
});

export const createSite = createServerFn({ method: 'POST' })
  .validator((data: unknown) => createSiteSchema.parse(data))
  .handler(async ({ data }) => {
    const supabase = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_KEY!
    );

    // If templating, fetch source site config
    let thresholdConfigs = [];
    if (data.template_from) {
      const { data: sourceConfigs } = await supabase
        .from('threshold_configs')
        .select('*')
        .eq('site_id', data.template_from);
      
      if (sourceConfigs) {
        thresholdConfigs = sourceConfigs;
      }
    }

    // Create site
    const { data: site, error: siteError } = await supabase
      .from('sites')
      .insert({
        name: data.name,
        organization_id: data.organization_id,
        location: data.location,
        baseline_start: data.baseline_start,
        site_safety_officer_email: data.site_safety_officer_email,
        status: 'active'
      })
      .select()
      .single();

    if (siteError) throw siteError;

    // Clone threshold configs if templating
    if (thresholdConfigs.length > 0) {
      const clonedConfigs = thresholdConfigs.map(tc => ({
        site_id: site.id,
        parameter: tc.parameter,
        watch_threshold: tc.watch_threshold,
        alert_threshold: tc.alert_threshold,
        emergency_threshold: tc.emergency_threshold,
        unit: tc.unit,
        description: tc.description
      }));

      await supabase.from('threshold_configs').insert(clonedConfigs);
    }

    return { success: true, site };
  });

const registerSensorSchema = z.object({
  site_id: z.string().uuid(),
  name: z.string().min(2),
  type: z.enum(['gnss', 'inclinometer', 'piezometer', 'rain_gauge', 'camera']),
  location: z.object({
    type: z.literal('Point'),
    coordinates: z.tuple([z.number(), z.number()])
  }).optional(),
  install_date: z.string().date(),
  parameters: z.array(z.string())
});

export const registerSensor = createServerFn({ method: 'POST' })
  .validator((data: unknown) => registerSensorSchema.parse(data))
  .handler(async ({ data }) => {
    const supabase = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_KEY!
    );

    const { data: sensor, error } = await supabase
      .from('sensors')
      .insert({
        site_id: data.site_id,
        name: data.name,
        type: data.type,
        location: data.location,
        install_date: data.install_date,
        parameters: data.parameters,
        status: 'active'
      })
      .select()
      .single();

    if (error) throw error;

    // Generate device credentials
    const deviceKey = `sensor_${sensor.id}_${Date.now()}`;
    const secretHash = crypto.randomUUID(); // In production, use proper HMAC key

    await supabase.from('device_credentials').insert({
      site_id: data.site_id,
      device_key: deviceKey,
      secret_hash: secretHash,
      transport: 'https',
      rate_limit_per_min: 60
    });

    return { 
      success: true, 
      sensor,
      credentials: { device_key: deviceKey, secret: secretHash } // Return once only!
    };
  });
