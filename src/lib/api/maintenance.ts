// TailSentry API v1 - Maintenance Ticketing System (Spec §12.19)
import { createServerFn } from '@tanstack/start';
import { z } from 'zod';
import { createClient } from '@supabase/supabase-js';

const createTicketSchema = z.object({
  site_id: z.string().uuid(),
  sensor_id: z.string().uuid().optional(),
  priority: z.enum(['routine', 'urgent', 'critical']).default('routine'),
  fault_type: z.enum(['calibration_drift', 'communication_loss', 'power_failure', 'physical_damage', 'other']).default('other'),
  description: z.string().min(10),
  assignee: z.string().optional()
});

export const createMaintenanceTicket = createServerFn({ method: 'POST' })
  .validator((data: unknown) => createTicketSchema.parse(data))
  .handler(async ({ data }) => {
    const supabase = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_KEY!
    );

    const { data: ticket, error } = await supabase
      .from('maintenance_tickets')
      .insert({
        site_id: data.site_id,
        sensor_id: data.sensor_id,
        priority: data.priority,
        fault_type: data.fault_type,
        description: data.description,
        assignee: data.assignee,
        status: 'open'
      })
      .select()
      .single();

    if (error) throw error;

    // If critical priority, notify immediately
    if (data.priority === 'critical') {
      // TODO: Integrate with notification system
      console.log(`Critical maintenance ticket ${ticket.id} created for site ${data.site_id}`);
    }

    return { success: true, ticket };
  });

const updateTicketSchema = z.object({
  ticket_id: z.string().uuid(),
  status: z.enum(['open', 'in_progress', 'pending_parts', 'resolved', 'closed']).optional(),
  resolution: z.string().optional(),
  assignee: z.string().optional()
});

export const updateMaintenanceTicket = createServerFn({ method: 'PATCH' })
  .validator((data: unknown) => updateTicketSchema.parse(data))
  .handler(async ({ data }) => {
    const supabase = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_KEY!
    );

    const updateData: any = {};
    if (data.status) updateData.status = data.status;
    if (data.resolution) updateData.resolution = data.resolution;
    if (data.assignee) updateData.assignee = data.assignee;
    
    if (data.status === 'resolved' || data.status === 'closed') {
      updateData.resolved_at = new Date().toISOString();
    }

    const { data: ticket, error } = await supabase
      .from('maintenance_tickets')
      .update(updateData)
      .eq('id', data.ticket_id)
      .select()
      .single();

    if (error) throw error;

    return { success: true, ticket };
  });

const listTicketsSchema = z.object({
  site_id: z.string().uuid().optional(),
  sensor_id: z.string().uuid().optional(),
  status: z.enum(['open', 'in_progress', 'pending_parts', 'resolved', 'closed']).optional(),
  priority: z.enum(['routine', 'urgent', 'critical']).optional(),
  limit: z.number().default(50)
});

export const listMaintenanceTickets = createServerFn({ method: 'GET' })
  .validator((data: unknown) => listTicketsSchema.parse(data))
  .handler(async ({ data }) => {
    const supabase = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_ANON_KEY!
    );

    let query = supabase
      .from('maintenance_tickets')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false })
      .limit(data.limit);

    if (data.site_id) query = query.eq('site_id', data.site_id);
    if (data.sensor_id) query = query.eq('sensor_id', data.sensor_id);
    if (data.status) query = query.eq('status', data.status);
    if (data.priority) query = query.eq('priority', data.priority);

    const { data: tickets, count } = await query;

    return {
      tickets: tickets || [],
      total: count ?? 0
    };
  });

// Sensor Health Summary Report (Spec §12.18)
export const getSensorHealthReport = createServerFn({ method: 'GET' })
  .validator((data: unknown) => z.object({ site_id: z.string().uuid() }).parse(data))
  .handler(async ({ data }) => {
    const supabase = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_ANON_KEY!
    );

    // Get all sensors for site
    const { data: sensors } = await supabase
      .from('sensors')
      .select('id, name, type, status, last_reading_at')
      .eq('site_id', data.site_id);

    if (!sensors) return { sensors: [], health_summary: {} };

    // Count open maintenance tickets per sensor
    const { data: openTickets } = await supabase
      .from('maintenance_tickets')
      .select('sensor_id, priority')
      .eq('site_id', data.site_id)
      .in('status', ['open', 'in_progress', 'pending_parts']);

    const ticketCounts: Record<string, number> = {};
    const criticalSensors: string[] = [];
    
    openTickets?.forEach(ticket => {
      if (ticket.sensor_id) {
        ticketCounts[ticket.sensor_id] = (ticketCounts[ticket.sensor_id] || 0) + 1;
        if (ticket.priority === 'critical') {
          criticalSensors.push(ticket.sensor_id);
        }
      }
    });

    // Calculate health metrics
    const totalSensors = sensors.length;
    const activeSensors = sensors.filter(s => s.status === 'active').length;
    const sensorsWithIssues = Object.keys(ticketCounts).length;
    const healthySensors = totalSensors - sensorsWithIssues;

    const healthSummary = {
      total_sensors: totalSensors,
      active_sensors: activeSensors,
      sensors_with_open_tickets: sensorsWithIssues,
      healthy_sensors: healthySensors,
      health_percentage: totalSensors > 0 ? Math.round((healthySensors / totalSensors) * 100) : 0,
      critical_issues: criticalSensors.length
    };

    const sensorsWithHealth = sensors.map(s => ({
      ...s,
      open_tickets: ticketCounts[s.id] || 0,
      has_critical_issue: criticalSensors.includes(s.id),
      health_status: ticketCounts[s.id] ? 'warning' : 'healthy'
    }));

    return {
      sensors: sensorsWithHealth,
      health_summary: healthSummary,
      generated_at: new Date().toISOString()
    };
  });
