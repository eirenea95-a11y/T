// TailSentry API v1 - Shift Handover System (Spec §9.5.6)
import { createServerFn } from '@tanstack/start';
import { z } from 'zod';
import { createClient } from '@supabase/supabase-js';

const createHandoverSchema = z.object({
  outgoing_operator: z.string(),
  incoming_operator: z.string().optional(),
  shift_label: z.enum(['day', 'night', 'swing']).default('day'),
  open_items: z.array(z.object({
    id: z.string(),
    description: z.string(),
    priority: z.enum(['low', 'medium', 'high', 'critical']),
    alert_id: z.string().uuid().optional(),
    site_id: z.string().uuid()
  })).default([]),
  watch_sites: z.array(z.string().uuid()).default([]),
  notes: z.string().min(10)
});

export const createShiftHandover = createServerFn({ method: 'POST' })
  .validator((data: unknown) => createHandoverSchema.parse(data))
  .handler(async ({ data }) => {
    const supabase = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_KEY!
    );

    const { data: handover, error } = await supabase
      .from('shift_handovers')
      .insert({
        outgoing_operator: data.outgoing_operator,
        incoming_operator: data.incoming_operator,
        shift_label: data.shift_label,
        open_items: JSON.stringify(data.open_items),
        watch_sites: data.watch_sites,
        notes: data.notes,
        status: 'pending_acknowledgment'
      })
      .select()
      .single();

    if (error) throw error;

    return { success: true, handover };
  });

const acknowledgeHandoverSchema = z.object({
  handover_id: z.string().uuid(),
  incoming_operator: z.string()
});

export const acknowledgeHandover = createServerFn({ method: 'POST' })
  .validator((data: unknown) => acknowledgeHandoverSchema.parse(data))
  .handler(async ({ data }) => {
    const supabase = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_KEY!
    );

    const { data: handover, error } = await supabase
      .from('shift_handovers')
      .update({
        acknowledged_at: new Date().toISOString(),
        acknowledged_by: data.incoming_operator // In production, use auth.uid()
      })
      .eq('id', data.handover_id)
      .select()
      .single();

    if (error) throw error;

    return { success: true, handover };
  });

const listHandoversSchema = z.object({
  limit: z.number().default(20),
  status: z.enum(['pending_acknowledgment', 'acknowledged', 'archived']).optional()
});

export const listShiftHandovers = createServerFn({ method: 'GET' })
  .validator((data: unknown) => listHandoversSchema.parse(data))
  .handler(async ({ data }) => {
    const supabase = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_ANON_KEY!
    );

    let query = supabase
      .from('shift_handovers')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false })
      .limit(data.limit);

    if (data.status) {
      // Note: status field may need to be added to schema
      // For now, filter by acknowledged_at
      if (data.status === 'pending_acknowledgment') {
        query = query.is('acknowledged_at', null);
      } else if (data.status === 'acknowledged') {
        query = query.not('acknowledged_at', 'is', null);
      }
    }

    const { data: handovers, count } = await query;

    return {
      handovers: handovers || [],
      total: count ?? 0
    };
  });

const getActiveWatchSitesSchema = z.object({
  site_ids: z.array(z.string().uuid())
});

export const getWatchSiteDetails = createServerFn({ method: 'POST' })
  .validator((data: unknown) => getActiveWatchSitesSchema.parse(data))
  .handler(async ({ data }) => {
    const supabase = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_ANON_KEY!
    );

    const { data: sites } = await supabase
      .from('sites')
      .select('id, name, location, current_tier, last_alert_at')
      .in('id', data.site_ids);

    // Get recent alerts for these sites
    const { data: recentAlerts } = await supabase
      .from('alerts')
      .select('id, site_id, tier, created_at, acknowledged_at')
      .in('site_id', data.site_ids)
      .eq('resolved', false)
      .order('created_at', { ascending: false });

    return {
      sites: sites || [],
      active_alerts: recentAlerts || []
    };
  });
