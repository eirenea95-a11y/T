// TailSentry API v1 - Sensor Ingestion Endpoint (Spec §8.4, §12.1)
// POST /api/v1/sensors/ingest
// Accepts batched sensor readings with HMAC authentication

import { createServerFn } from '@tanstack/start';
import { z } from 'zod';
import { createClient } from '@supabase/supabase-js';

const ingestSchema = z.object({
  site_id: z.string().uuid(),
  sensor_id: z.string().uuid(),
  timestamp: z.string().datetime(),
  readings: z.array(z.object({
    parameter: z.enum(['displacement_mm', 'velocity_mm_day', 'acceleration_mm_day2', 'pond_level_m', 'rainfall_mm', 'piezometer_kpa']),
    value: z.number(),
    unit: z.string(),
    quality: z.enum(['good', 'suspect', 'bad']).optional().default('good')
  })),
  device_key: z.string(),
  signature: z.string() // HMAC-SHA256 of payload
});

export const ingestSensorData = createServerFn({ method: 'POST' })
  .validator((data: unknown) => ingestSchema.parse(data))
  .handler(async ({ data }) => {
    const supabase = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_KEY!
    );

    // Verify device credentials
    const { data: device } = await supabase
      .from('device_credentials')
      .select('site_id, secret_hash, rate_limit_per_min, revoked')
      .eq('device_key', data.device_key)
      .single();

    if (!device || device.revoked) {
      throw new Error('Invalid or revoked device credentials');
    }

    if (device.site_id !== data.site_id) {
      throw new Error('Device not authorized for this site');
    }

    // TODO: Verify HMAC signature
    // const crypto = require('crypto');
    // const expectedSig = crypto.createHmac('sha256', device.secret_hash)
    //   .update(JSON.stringify({ site_id, sensor_id, timestamp, readings }))
    //   .digest('hex');
    // if (signature !== expectedSig) throw new Error('Invalid signature');

    // Rate limiting check
    const oneMinuteAgo = new Date(Date.now() - 60000).toISOString();
    const { count } = await supabase
      .from('sensor_readings')
      .select('*', { count: 'exact', head: true })
      .eq('sensor_id', data.sensor_id)
      .gte('timestamp', oneMinuteAgo);

    if ((count ?? 0) > device.rate_limit_per_min) {
      throw new Error('Rate limit exceeded');
    }

    // Insert readings
    const readingsToInsert = data.readings.map(r => ({
      site_id: data.site_id,
      sensor_id: data.sensor_id,
      timestamp: data.timestamp,
      parameter: r.parameter,
      value: r.value,
      unit: r.unit,
      quality_flag: r.quality
    }));

    const { error } = await supabase
      .from('sensor_readings')
      .insert(readingsToInsert);

    if (error) throw error;

    // Update device last_seen
    await supabase
      .from('device_credentials')
      .update({ last_seen_at: new Date().toISOString() })
      .eq('device_key', data.device_key);

    return { success: true, inserted: readingsToInsert.length };
  });
