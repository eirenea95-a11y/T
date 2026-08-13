// TailSentry API v1 - Alert Acknowledgment & Escalation (Spec §9.3, §9.4)
import { createServerFn } from '@tanstack/start';
import { z } from 'zod';
import { createClient } from '@supabase/supabase-js';

const acknowledgeSchema = z.object({
  alert_id: z.string().uuid(),
  action: z.enum(['acknowledge', 'escalate', 'resolve']),
  notes: z.string().optional()
});

export const handleAlertAction = createServerFn({ method: 'POST' })
  .validator((data: unknown) => acknowledgeSchema.parse(data))
  .handler(async ({ data }) => {
    const supabase = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_KEY!
    );

    const { data: alert } = await supabase
      .from('alerts')
      .select('*, sites(name, site_safety_officer_email)')
      .eq('id', data.alert_id)
      .single();

    if (!alert) throw new Error('Alert not found');

    const now = new Date().toISOString();
    let updateData: any = {};

    if (data.action === 'acknowledge') {
      updateData = { 
        acknowledged_at: now,
        status: 'acknowledged',
        acknowledgment_notes: data.notes 
      };
    } else if (data.action === 'escalate') {
      // Auto-escalate to next tier
      const tierOrder = ['normal', 'watch', 'alert', 'emergency'];
      const currentIndex = tierOrder.indexOf(alert.tier);
      const newTier = tierOrder[Math.min(currentIndex + 1, 3)];
      
      updateData = { 
        tier: newTier,
        escalated_at: now,
        escalation_reason: data.notes || 'Manual escalation'
      };
    } else if (data.action === 'resolve') {
      updateData = { 
        resolved_at: now,
        status: 'resolved',
        resolution_notes: data.notes 
      };
    }

    const { error } = await supabase
      .from('alerts')
      .update(updateData)
      .eq('id', data.alert_id);

    if (error) throw error;

    // Log audit trail
    await supabase.from('audit_log').insert({
      event_type: `alert_${data.action}`,
      entity_type: 'alert',
      entity_id: data.alert_id,
      details: updateData
    });

    // Check for automatic escalation (15-min rule per Spec §9.4)
    if (data.action === 'acknowledge' && alert.tier === 'emergency') {
      const ackTime = new Date(now);
      const escalateDeadline = new Date(ackTime.getTime() + 15 * 60000); // 15 minutes
      
      // Schedule escalation check (in production, use a job queue)
      console.log(`Emergency alert ${data.alert_id} must be resolved by ${escalateDeadline.toISOString()} or auto-escalate to regulator`);
    }

    return { success: true, alert: { id: data.alert_id, ...updateData } };
  });
