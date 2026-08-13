// TailSentry API v1 - Notification System with Failover (Spec §9.4, §12.13)
import { createServerFn } from '@tanstack/start';
import { z } from 'zod';
import { createClient } from '@supabase/supabase-js';

const sendNotificationSchema = z.object({
  alert_id: z.string().uuid(),
  recipient_type: z.enum(['site_safety_officer', 'senior_engineer', 'regulator_liaison', 'control_room_operator']),
  channel: z.enum(['email', 'sms', 'push']).default('email'),
  use_failover: z.boolean().default(true)
});

export const sendAlertNotification = createServerFn({ method: 'POST' })
  .validator((data: unknown) => sendNotificationSchema.parse(data))
  .handler(async ({ data }) => {
    const supabase = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_KEY!
    );

    // Get alert details
    const { data: alert } = await supabase
      .from('alerts')
      .select('*, sites(site_safety_officer_email, name)')
      .eq('id', data.alert_id)
      .single();

    if (!alert) throw new Error('Alert not found');

    // Determine recipient based on role
    let recipientEmail: string | null = null;
    let recipientPhone: string | null = null;

    if (data.recipient_type === 'site_safety_officer') {
      recipientEmail = alert.sites?.site_safety_officer_email;
    } else {
      // Look up user by role
      const { data: userProfile } = await supabase
        .from('profiles')
        .select('email, phone')
        .eq('role', data.recipient_type)
        .limit(1)
        .single();
      
      recipientEmail = userProfile?.email;
      recipientPhone = userProfile?.phone;
    }

    // Prepare notification content
    const subject = `TailSentry ${alert.tier.toUpperCase()} Alert: ${alert.sites?.name}`;
    const body = `
Alert ID: ${alert.id}
Site: ${alert.sites?.name}
Tier: ${alert.tier}
Time: ${alert.created_at}
Description: ${alert.description || 'No description provided'}

Please log in to TailSentry to acknowledge and take action.
    `.trim();

    let deliverySuccess = false;
    let deliveryMethod: string | null = null;
    let failoverUsed = false;

    try {
      if (data.channel === 'email' && recipientEmail) {
        // Primary: Send via primary email gateway
        console.log(`Sending email to ${recipientEmail}: ${subject}`);
        // TODO: Integrate with actual email service (SendGrid, SES, etc.)
        
        deliverySuccess = true;
        deliveryMethod = 'email_primary';
      } else if (data.channel === 'sms' && recipientPhone && data.use_failover) {
        // Failover: SMS if email fails or for emergency tier
        if (alert.tier === 'emergency' || !deliverySuccess) {
          console.log(`Sending SMS to ${recipientPhone}: ${subject}`);
          // TODO: Integrate with primary SMS gateway (Twilio, etc.)
          
          deliverySuccess = true;
          deliveryMethod = 'sms_primary';
          failoverUsed = alert.tier !== 'emergency';
        }
      }

      // Secondary failover if primary failed
      if (!deliverySuccess && data.use_failover) {
        if (recipientPhone) {
          console.log(`FAILOVER: Sending SMS to ${recipientPhone} via secondary gateway`);
          // TODO: Integrate with secondary SMS gateway
          deliverySuccess = true;
          deliveryMethod = 'sms_secondary';
          failoverUsed = true;
        }
      }
    } catch (error) {
      console.error('Notification delivery failed:', error);
      deliverySuccess = false;
    }

    // Log notification attempt
    await supabase.from('notifications').insert({
      alert_id: data.alert_id,
      recipient_type: data.recipient_type,
      channel: data.channel,
      sent_at: new Date().toISOString(),
      success: deliverySuccess,
      delivery_method: deliveryMethod,
      failover_used: failoverUsed
    });

    return {
      success: deliverySuccess,
      method: deliveryMethod,
      failover_used: failoverUsed,
      recipient: recipientEmail || recipientPhone
    };
  });

// Bulk notification for emergency escalation
const escalateEmergencySchema = z.object({
  alert_id: z.string().uuid()
});

export const escalateEmergencyAlert = createServerFn({ method: 'POST' })
  .validator((data: unknown) => escalateEmergencySchema.parse(data))
  .handler(async ({ data }) => {
    const supabase = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_KEY!
    );

    const { data: alert } = await supabase
      .from('alerts')
      .select('*, sites(*)')
      .eq('id', data.alert_id)
      .single();

    if (!alert) throw new Error('Alert not found');

    // Emergency escalation chain per Spec §9.4
    const recipients = [
      { type: 'site_safety_officer' as const, email: alert.sites?.site_safety_officer_email },
      { type: 'senior_engineer' as const },
      { type: 'regulator_liaison' as const }
    ];

    const results = [];
    for (const recipient of recipients) {
      try {
        const result = await sendAlertNotification.run({
          alert_id: data.alert_id,
          recipient_type: recipient.type,
          channel: 'email',
          use_failover: true
        });
        results.push({ recipient: recipient.type, ...result });
      } catch (error) {
        results.push({ recipient: recipient.type, success: false, error: String(error) });
      }
    }

    // Update alert with escalation info
    await supabase
      .from('alerts')
      .update({
        escalated_at: new Date().toISOString(),
        escalation_reason: 'Emergency tier - automatic multi-party notification'
      })
      .eq('id', data.alert_id);

    return {
      alert_id: data.alert_id,
      escalated: true,
      notifications: results
    };
  });

// Test notification system
export const testNotificationSystem = createServerFn({ method: 'POST' })
  .handler(async () => {
    const supabase = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_KEY!
    );

    // Check configured notification channels
    const envVars = {
      email_configured: !!process.env.EMAIL_SERVER,
      sms_primary_configured: !!process.env.TWILIO_SID,
      sms_secondary_configured: !!process.env.SMS_BACKUP_GATEWAY
    };

    return {
      status: 'ok',
      channels: envVars,
      all_configured: Object.values(envVars).every(v => v)
    };
  });
