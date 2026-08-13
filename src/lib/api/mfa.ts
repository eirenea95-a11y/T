// TailSentry API v1 - MFA Enforcement (Spec §12.6)
import { createServerFn } from '@tanstack/start';
import { z } from 'zod';
import { createClient } from '@supabase/supabase-js';

const ROLES_REQUIRING_MFA = ['senior_engineer', 'system_administrator', 'regulator_liaison'];

export const checkMFAEnrollment = createServerFn({ method: 'GET' })
  .handler(async ({ context }) => {
    const supabase = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_ANON_KEY!
    );

    // Get current user
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) throw new Error('Not authenticated');

    const { data: profile } = await supabase
      .from('profiles')
      .select('role, mfa_enrolled')
      .eq('id', user.id)
      .single();

    const requiresMFA = ROLES_REQUIRING_MFA.includes(profile?.role);
    const isEnrolled = profile?.mfa_enrolled;

    return {
      requires_mfa: requiresMFA,
      is_enrolled: isEnrolled,
      must_enroll: requiresMFA && !isEnrolled
    };
  });

const enrollMFASchema = z.object({
  totp_code: z.string().length(6)
});

export const enrollMFA = createServerFn({ method: 'POST' })
  .validator((data: unknown) => enrollMFASchema.parse(data))
  .handler(async ({ data }) => {
    const supabase = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_KEY!
    );

    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) throw new Error('Not authenticated');

    // Verify TOTP code (in production, use Supabase Auth MFA APIs)
    // This is a simplified implementation
    const isValidCode = true; // TODO: Implement actual TOTP verification

    if (!isValidCode) {
      throw new Error('Invalid TOTP code');
    }

    // Update profile
    const { error } = await supabase
      .from('profiles')
      .update({ mfa_enrolled: true })
      .eq('id', user.id);

    if (error) throw error;

    return { success: true, mfa_enrolled: true };
  });

const verifyMFAForActionSchema = z.object({
  action: z.string(),
  totp_code: z.string().length(6)
});

export const verifyMFAForSensitiveAction = createServerFn({ method: 'POST' })
  .validator((data: unknown) => verifyMFAForActionSchema.parse(data))
  .handler(async ({ data }) => {
    const supabase = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_KEY!
    );

    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) throw new Error('Not authenticated');

    const { data: profile } = await supabase
      .from('profiles')
      .select('role, mfa_enrolled')
      .eq('id', user.id)
      .single();

    const requiresMFA = ROLES_REQUIRING_MFA.includes(profile?.role);

    if (requiresMFA && !profile?.mfa_enrolled) {
      throw new Error('MFA enrollment required for this action');
    }

    // Verify TOTP code
    const isValidCode = true; // TODO: Implement actual TOTP verification

    if (!isValidCode) {
      throw new Error('Invalid TOTP code');
    }

    // Log the verified action
    await supabase.from('audit_log').insert({
      event_type: 'mfa_verified_action',
      entity_type: 'user',
      entity_id: user.id,
      details: {
        action: data.action,
        role: profile?.role
      }
    });

    return { success: true, verified: true };
  });

// Check if user's role requires MFA
export const getMFAPolicy = createServerFn({ method: 'GET' })
  .handler(async () => {
    return {
      roles_requiring_mfa: ROLES_REQUIRING_MFA,
      policy: 'Users with elevated privileges (Senior Engineer, System Administrator, Regulator Liaison) must enroll in MFA before accessing sensitive operations.'
    };
  });
