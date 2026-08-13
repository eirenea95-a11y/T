// TailSentry API v1 - Real-time WebSocket/SSE endpoint for live dashboard updates
import { createServerFn } from '@tanstack/start';
import { createClient } from '@supabase/supabase-js';

export const subscribeToSiteUpdates = createServerFn({ method: 'GET' })
  .handler(async ({ context }) => {
    // Note: TanStack Start doesn't natively support WebSockets yet
    // This is a placeholder for SSE implementation
    // In production, use a separate WebSocket server or Supabase Realtime
    
    const supabase = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_KEY!
    );

    // Return channel info for client-side Supabase Realtime subscription
    return {
      channels: [
        'sensor_readings',
        'alerts',
        'sites'
      ],
      realtimeUrl: process.env.SUPABASE_REALTIME_URL,
      anonKey: process.env.SUPABASE_ANON_KEY
    };
  });

// Server-side polling fallback for environments without WebSocket support
export const pollSiteUpdates = createServerFn({ method: 'GET' })
  .handler(async ({ context }) => {
    const supabase = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_ANON_KEY!
    );

    const since = context.request?.url ? new URL(context.request.url).searchParams.get('since') : null;
    const siteId = context.request?.url ? new URL(context.request.url).searchParams.get('site_id') : null;

    let query = supabase
      .from('sensor_readings')
      .select('*')
      .order('timestamp', { ascending: false })
      .limit(100);

    if (siteId) {
      query = query.eq('site_id', siteId);
    }

    if (since) {
      query = query.gt('timestamp', since);
    }

    const { data: readings, error: readingsError } = await query;
    if (readingsError) throw readingsError;

    const { data: alerts } = await supabase
      .from('alerts')
      .select('*')
      .eq('resolved', false)
      .order('created_at', { ascending: false });

    return {
      readings: readings || [],
      alerts: alerts || [],
      timestamp: new Date().toISOString()
    };
  });
