// TailSentry API v1 - Localization Support (Spec §12.15)
import { createServerFn } from '@tanstack/start';
import { z } from 'zod';
import { createClient } from '@supabase/supabase-js';

// Supported languages per Spec §12.15
export const SUPPORTED_LANGUAGES = ['en', 'es', 'pt'] as const;
export type Language = typeof SUPPORTED_LANGUAGES[number];

const translations: Record<Language, Record<string, string>> = {
  en: {
    // Dashboard
    'dashboard.title': 'TailSentry Dashboard',
    'dashboard.sites': 'Sites',
    'dashboard.alerts': 'Active Alerts',
    'dashboard.normal': 'Normal',
    'dashboard.watch': 'Watch',
    'dashboard.alert': 'Alert',
    'dashboard.emergency': 'Emergency',
    
    // Tiers
    'tier.normal': 'Normal',
    'tier.watch': 'Watch',
    'tier.alert': 'Alert',
    'tier.emergency': 'Emergency',
    
    // Actions
    'action.acknowledge': 'Acknowledge',
    'action.resolve': 'Resolve',
    'action.escalate': 'Escalate',
    
    // Common
    'common.site': 'Site',
    'common.sensor': 'Sensor',
    'common.alert': 'Alert',
    'common.time': 'Time',
    'common.status': 'Status'
  },
  es: {
    // Dashboard
    'dashboard.title': 'Panel de Control TailSentry',
    'dashboard.sites': 'Sitios',
    'dashboard.alerts': 'Alertas Activas',
    'dashboard.normal': 'Normal',
    'dashboard.watch': 'Vigilancia',
    'dashboard.alert': 'Alerta',
    'dashboard.emergency': 'Emergencia',
    
    // Tiers
    'tier.normal': 'Normal',
    'tier.watch': 'Vigilancia',
    'tier.alert': 'Alerta',
    'tier.emergency': 'Emergencia',
    
    // Actions
    'action.acknowledge': 'Reconocer',
    'action.resolve': 'Resolver',
    'action.escalate': 'Escalar',
    
    // Common
    'common.site': 'Sitio',
    'common.sensor': 'Sensor',
    'common.alert': 'Alerta',
    'common.time': 'Tiempo',
    'common.status': 'Estado'
  },
  pt: {
    // Dashboard
    'dashboard.title': 'Painel TailSentry',
    'dashboard.sites': 'Locais',
    'dashboard.alerts': 'Alertas Ativos',
    'dashboard.normal': 'Normal',
    'dashboard.watch': 'Atenção',
    'dashboard.alert': 'Alerta',
    'dashboard.emergency': 'Emergência',
    
    // Tiers
    'tier.normal': 'Normal',
    'tier.watch': 'Atenção',
    'tier.alert': 'Alerta',
    'tier.emergency': 'Emergência',
    
    // Actions
    'action.acknowledge': 'Reconhecer',
    'action.resolve': 'Resolver',
    'action.escalate': 'Escalar',
    
    // Common
    'common.site': 'Local',
    'common.sensor': 'Sensor',
    'common.alert': 'Alerta',
    'common.time': 'Tempo',
    'common.status': 'Status'
  }
};

const getUserLanguageSchema = z.object({
  user_id: z.string().uuid().optional()
});

export const getUserLanguage = createServerFn({ method: 'GET' })
  .validator((data: unknown) => getUserLanguageSchema.parse(data))
  .handler(async ({ data }) => {
    const supabase = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_ANON_KEY!
    );

    if (!data.user_id) {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return { language: 'en' };
      data.user_id = user.id;
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('language')
      .eq('id', data.user_id)
      .single();

    return { language: profile?.language || 'en' };
  });

const updateUserLanguageSchema = z.object({
  language: z.enum(SUPPORTED_LANGUAGES)
});

export const updateUserLanguage = createServerFn({ method: 'POST' })
  .validator((data: unknown) => updateUserLanguageSchema.parse(data))
  .handler(async ({ data }) => {
    const supabase = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_KEY!
    );

    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) throw new Error('Not authenticated');

    const { error } = await supabase
      .from('profiles')
      .update({ language: data.language })
      .eq('id', user.id);

    if (error) throw error;

    return { success: true, language: data.language };
  });

const getTranslationsSchema = z.object({
  language: z.enum(SUPPORTED_LANGUAGES).default('en'),
  keys: z.array(z.string()).optional()
});

export const getTranslations = createServerFn({ method: 'GET' })
  .validator((data: unknown) => getTranslationsSchema.parse(data))
  .handler(async ({ data }) => {
    const lang = data.language;
    const allTranslations = translations[lang] || translations.en;

    if (data.keys && data.keys.length > 0) {
      const filtered: Record<string, string> = {};
      data.keys.forEach(key => {
        filtered[key] = allTranslations[key] || translations.en[key] || key;
      });
      return { language: lang, translations: filtered };
    }

    return { language: lang, translations: allTranslations };
  });

// Get list of supported languages
export const getSupportedLanguages = createServerFn({ method: 'GET' })
  .handler(async () => {
    return {
      supported_languages: SUPPORTED_LANGUAGES,
      language_names: {
        en: 'English',
        es: 'Español',
        pt: 'Português'
      }
    };
  });

// Helper function to translate a key
export function t(key: string, lang: Language = 'en'): string {
  return translations[lang]?.[key] || translations.en[key] || key;
}
