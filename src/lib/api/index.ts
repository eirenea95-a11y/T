// TailSentry API v1 - Index of all API endpoints
export { ingestSensorData } from './sensor-ingest';
export { handleAlertAction } from './alert-actions';
export { createSite, registerSensor } from './site-management';
export { subscribeToSiteUpdates, pollSiteUpdates } from './realtime';
export { uploadOpticalImage, getImageryForComparison, listSiteImagery } from './imagery';
export { 
  createMaintenanceTicket, 
  updateMaintenanceTicket, 
  listMaintenanceTickets,
  getSensorHealthReport 
} from './maintenance';
export { 
  createShiftHandover, 
  acknowledgeHandover, 
  listShiftHandovers,
  getWatchSiteDetails 
} from './handover';
export { onboardNewSite, getOnboardingStatus } from './onboarding';
export { 
  sendAlertNotification, 
  escalateEmergencyAlert, 
  testNotificationSystem 
} from './notifications';
export { 
  checkMFAEnrollment, 
  enrollMFA, 
  verifyMFAForSensitiveAction,
  getMFAPolicy 
} from './mfa';
export { 
  getUserLanguage, 
  updateUserLanguage, 
  getTranslations,
  getSupportedLanguages,
  t 
} from './localization';

// API version info
export const API_VERSION = 'v1';
export const API_BASE_PATH = '/api/v1';

export const API_ENDPOINTS = {
  // Sensor data ingestion
  SENSOR_INGEST: '/api/v1/sensors/ingest',
  
  // Alert management
  ALERT_ACTION: '/api/v1/alerts/action',
  
  // Site & sensor management
  SITE_CREATE: '/api/v1/sites',
  SITE_ONBOARD: '/api/v1/sites/onboard',
  SITE_STATUS: '/api/v1/sites/:site_id/status',
  SENSOR_REGISTER: '/api/v1/sensors/register',
  
  // Real-time updates
  REALTIME_SUBSCRIBE: '/api/v1/realtime/subscribe',
  REALTIME_POLL: '/api/v1/realtime/poll',
  
  // Optical imagery
  IMAGERY_UPLOAD: '/api/v1/imagery',
  IMAGERY_COMPARE: '/api/v1/imagery/compare',
  IMAGERY_LIST: '/api/v1/imagery/list',
  
  // Maintenance
  MAINTENANCE_TICKET_CREATE: '/api/v1/maintenance/tickets',
  MAINTENANCE_TICKET_UPDATE: '/api/v1/maintenance/tickets/:ticket_id',
  MAINTENANCE_TICKETS_LIST: '/api/v1/maintenance/tickets',
  SENSOR_HEALTH: '/api/v1/maintenance/health/:site_id',
  
  // Shift handover
  HANDOVER_CREATE: '/api/v1/handover',
  HANDOVER_ACKNOWLEDGE: '/api/v1/handover/:handover_id/acknowledge',
  HANDOVER_LIST: '/api/v1/handover',
  WATCH_SITES: '/api/v1/handover/watch-sites',
  
  // Notifications
  NOTIFICATION_SEND: '/api/v1/notifications/send',
  NOTIFICATION_ESCALATE: '/api/v1/notifications/escalate',
  NOTIFICATION_TEST: '/api/v1/notifications/test',
  
  // MFA
  MFA_CHECK: '/api/v1/mfa/check',
  MFA_ENROLL: '/api/v1/mfa/enroll',
  MFA_VERIFY: '/api/v1/mfa/verify',
  MFA_POLICY: '/api/v1/mfa/policy',
  
  // Localization
  LANGUAGE_GET: '/api/v1/language',
  LANGUAGE_SET: '/api/v1/language',
  TRANSLATIONS: '/api/v1/translations',
  LANGUAGES_SUPPORTED: '/api/v1/languages'
};
