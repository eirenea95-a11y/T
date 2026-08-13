// TailSentry API v1 - Site Onboarding Workflow (Spec §12.3, §14)
import { createServerFn } from '@tanstack/start';
import { z } from 'zod';
import { createClient } from '@supabase/supabase-js';

const onboardSiteSchema = z.object({
  name: z.string().min(2),
  organization_id: z.string().uuid(),
  location: z.object({
    type: z.literal('Point'),
    coordinates: z.tuple([z.number(), z.number()])
  }),
  baseline_start: z.string().date(),
  site_safety_officer_email: z.string().email(),
  template_from: z.string().uuid().optional(),
  initial_sensors: z.array(z.object({
    name: z.string(),
    type: z.enum(['gnss', 'inclinometer', 'piezometer', 'rain_gauge', 'camera']),
    parameters: z.array(z.string())
  })).optional()
});

export const onboardNewSite = createServerFn({ method: 'POST' })
  .validator((data: unknown) => onboardSiteSchema.parse(data))
  .handler(async ({ data }) => {
    const supabase = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_KEY!
    );

    // Step 1: Create the site
    const { data: site, error: siteError } = await supabase
      .from('sites')
      .insert({
        name: data.name,
        organization_id: data.organization_id,
        location: data.location,
        baseline_start: data.baseline_start,
        site_safety_officer_email: data.site_safety_officer_email,
        status: 'onboarding', // Special onboarding status
        tier: 'normal'
      })
      .select()
      .single();

    if (siteError) throw siteError;

    // Step 2: Clone threshold configs from template or use defaults
    let thresholdConfigs = [];
    
    if (data.template_from) {
      const { data: sourceConfigs } = await supabase
        .from('threshold_configs')
        .select('*')
        .eq('site_id', data.template_from);
      
      if (sourceConfigs) {
        thresholdConfigs = sourceConfigs.map(tc => ({
          site_id: site.id,
          parameter: tc.parameter,
          watch_threshold: tc.watch_threshold,
          alert_threshold: tc.alert_threshold,
          emergency_threshold: tc.emergency_threshold,
          unit: tc.unit,
          description: tc.description
        }));
      }
    }

    // Default thresholds if no template
    if (thresholdConfigs.length === 0) {
      thresholdConfigs = [
        {
          site_id: site.id,
          parameter: 'displacement_mm',
          watch_threshold: 50,
          alert_threshold: 100,
          emergency_threshold: 200,
          unit: 'mm',
          description: 'Cumulative displacement'
        },
        {
          site_id: site.id,
          parameter: 'velocity_mm_day',
          watch_threshold: 10,
          alert_threshold: 25,
          emergency_threshold: 50,
          unit: 'mm/day',
          description: 'Rate of movement'
        },
        {
          site_id: site.id,
          parameter: 'acceleration_mm_day2',
          watch_threshold: 1,
          alert_threshold: 5,
          emergency_threshold: 10,
          unit: 'mm/day²',
          description: 'Acceleration of movement'
        }
      ];
    }

    await supabase.from('threshold_configs').insert(thresholdConfigs);

    // Step 3: Register initial sensors if provided
    const registeredSensors = [];
    if (data.initial_sensors && data.initial_sensors.length > 0) {
      for (const sensorData of data.initial_sensors) {
        const { data: sensor } = await supabase
          .from('sensors')
          .insert({
            site_id: site.id,
            name: sensorData.name,
            type: sensorData.type,
            parameters: sensorData.parameters,
            status: 'provisioning',
            install_date: new Date().toISOString().split('T')[0]
          })
          .select()
          .single();

        if (sensor) {
          // Generate device credentials
          const deviceKey = `sensor_${sensor.id}_${Date.now()}`;
          const secretHash = crypto.randomUUID();

          await supabase.from('device_credentials').insert({
            site_id: site.id,
            device_key: deviceKey,
            secret_hash: secretHash,
            transport: 'https',
            rate_limit_per_min: 60
          });

          registeredSensors.push({
            ...sensor,
            credentials: { device_key: deviceKey, secret: secretHash }
          });
        }
      }
    }

    // Step 4: Create audit log entry
    await supabase.from('audit_log').insert({
      event_type: 'site_onboarded',
      entity_type: 'site',
      entity_id: site.id,
      details: {
        name: data.name,
        template_from: data.template_from,
        sensors_count: registeredSensors.length
      }
    });

    return {
      success: true,
      site,
      sensors: registeredSensors,
      next_steps: [
        'Install physical sensors at specified coordinates',
        'Verify sensor connectivity and data transmission',
        'Complete baseline period (minimum 12 months recommended)',
        'Conduct initial site inspection and documentation'
      ]
    };
  });

const getOnboardingStatusSchema = z.object({
  site_id: z.string().uuid()
});

export const getOnboardingStatus = createServerFn({ method: 'GET' })
  .validator((data: unknown) => getOnboardingStatusSchema.parse(data))
  .handler(async ({ data }) => {
    const supabase = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_ANON_KEY!
    );

    const { data: site } = await supabase
      .from('sites')
      .select('*, threshold_configs(*), sensors(*)')
      .eq('id', data.site_id)
      .single();

    if (!site) throw new Error('Site not found');

    // Calculate onboarding progress
    const checks = [
      { name: 'Site created', done: true },
      { name: 'Thresholds configured', done: (site.threshold_configs?.length ?? 0) > 0 },
      { name: 'Sensors registered', done: (site.sensors?.length ?? 0) > 0 },
      { name: 'Baseline started', done: !!site.baseline_start },
      { 
        name: 'Receiving sensor data', 
        done: site.sensors?.some((s: any) => s.last_reading_at !== null) ?? false 
      }
    ];

    const completedChecks = checks.filter(c => c.done).length;
    const progress = Math.round((completedChecks / checks.length) * 100);

    return {
      site: {
        id: site.id,
        name: site.name,
        status: site.status,
        baseline_start: site.baseline_start
      },
      onboarding_progress: {
        percentage: progress,
        checks: checks,
        all_complete: progress === 100
      },
      sensors: site.sensors || [],
      thresholds: site.threshold_configs || []
    };
  });
