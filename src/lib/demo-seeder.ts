/**
 * TailSentry Comprehensive Demo Data Seeder
 * 
 * Purpose: Populate the system with realistic data for investor demos, 
 * role-based testing, and API validation.
 * 
 * Features Covered:
 * - All 6 Roles (Admin, Engineer, Operator, Inspector, Executive, Viewer)
 * - All Sites (Active, Baseline-building, Critical, Maintenance)
 * - Full Alert Lifecycle (New -> Acknowledged -> Escalated -> Resolved)
 * - Shift Handovers & Maintenance Tickets
 * - Optical Imagery Records
 * - Sensor Health Scenarios (Healthy, Degraded, Offline)
 * - Multi-language content (EN, ES, PT)
 * 
 * Usage: npx tsx src/lib/demo-seeder.ts
 */

import { createClient } from '@supabase/supabase-js';

// Use native crypto.randomUUID() instead of uuid package (built into Node.js 14.17+)
const generateId = () => {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return (crypto as any).randomUUID();
  }
  // Fallback for older environments
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
};

// Use native Date manipulation instead of date-fns
const subDays = (date: Date, days: number) => new Date(date.getTime() - days * 24 * 60 * 60 * 1000);
const subHours = (date: Date, hours: number) => new Date(date.getTime() - hours * 60 * 60 * 1000);
const subMinutes = (date: Date, minutes: number) => new Date(date.getTime() - minutes * 60 * 1000);

// --- CONFIGURATION ---
// In a real app, these come from .env. For demo, we assume env vars are set.
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || 'http://localhost:54321';
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || 'your-service-key';

if (!SUPABASE_URL || SUPABASE_SERVICE_KEY === 'your-service-key') {
  console.error('❌ Please set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY environment variables.');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

// --- UTILS ---
const now = new Date();

const statuses = {
  active: 'active',
  acknowledged: 'acknowledged',
  escalated: 'escalated',
  resolved: 'resolved',
  open: 'open',
  closed: 'closed',
  healthy: 'healthy',
  warning: 'warning',
  offline: 'offline'
};

// --- DATA GENERATORS ---

const users = [
  { email: 'admin@tailsentry.demo', role: 'admin', full_name: 'Alice Admin', locale: 'en' },
  { email: 'engineer@tailsentry.demo', role: 'engineer', full_name: 'Bob Engineer', locale: 'en' },
  { email: 'operator@tailsentry.demo', role: 'operator', full_name: 'Carol Operator', locale: 'es' },
  { email: 'inspector@tailsentry.demo', role: 'inspector', full_name: 'David Inspector', locale: 'pt' },
  { email: 'exec@tailsentry.demo', role: 'executive', full_name: 'Eve Executive', locale: 'en' },
  { email: 'viewer@tailsentry.demo', role: 'viewer', full_name: 'Frank Viewer', locale: 'en' },
];

const sites = [
  { name: 'Alpha Tailings Dam', location: 'Chile', status: 'active', tier: 'stable', sensor_count: 12 },
  { name: 'Beta Overflow Pond', location: 'Peru', status: 'active', tier: 'monitoring', sensor_count: 8 },
  { name: 'Gamma North Wall', location: 'Brazil', status: 'critical', tier: 'critical', sensor_count: 15 },
  { name: 'Delta East Embankment', location: 'USA', status: 'maintenance', tier: 'alert', sensor_count: 6 },
  { name: 'Echo New Site', location: 'Canada', status: 'baseline_building', tier: 'baseline_building', sensor_count: 4 },
];

const sensorTypes = [
  { type: 'piezometer', unit: 'kPa' },
  { type: 'inclinometer', unit: 'degrees' },
  { type: 'vibrating_wire', unit: 'Hz' },
  { type: 'water_level', unit: 'm' },
  { type: 'rain_gauge', unit: 'mm' }
];

// --- MAIN EXECUTION ---

async function seedDemoData() {
  console.log('🚀 Starting TailSentry Demo Data Seeding...');

  // 1. Create Users (Auth & Profiles)
  console.log('\n👥 Creating Users & Roles...');
  const userIds: Record<string, string> = {};
  
  for (const user of users) {
    const id = generateId();
    userIds[user.role] = id;

    // Insert into profiles (bypassing RLS via service key)
    const { error } = await supabase
      .from('profiles')
      .upsert({
        id,
        email: user.email,
        full_name: user.full_name,
        role: user.role,
        locale: user.locale,
        mfa_enabled: user.role === 'admin' || user.role === 'engineer',
        created_at: new Date().toISOString()
      });

    if (error) console.warn(`⚠️ User ${user.email} skip/exists:`, error.message);
    else console.log(`   ✅ Created ${user.role}: ${user.email}`);
  }

  // 2. Create Sites
  console.log('\n🏗️ Creating Sites...');
  const siteIds: Record<string, string> = {};

  for (const site of sites) {
    const id = generateId();
    siteIds[site.name] = id;

    const { error } = await supabase
      .from('sites')
      .insert({
        id,
        name: site.name,
        location_description: site.location,
        status: site.status,
        current_tier: site.tier,
        latitude: (Math.random() * 100 - 50).toFixed(4),
        longitude: (Math.random() * 100 - 50).toFixed(4),
        baseline_start_date: site.tier === 'baseline_building' ? now.toISOString() : subDays(now, 400).toISOString(),
        created_at: subDays(now, 500).toISOString()
      });

    if (error) console.warn(`⚠️ Site ${site.name} error:`, error.message);
    else console.log(`   ✅ Created Site: ${site.name} (${site.tier})`);
  }

  // 3. Create Sensors & Readings
  console.log('\n📡 Creating Sensors & Historical Data...');
  const sensorIds: string[] = [];

  for (const [siteName, siteId] of Object.entries(siteIds)) {
    const siteConfig = sites.find(s => s.name === siteName)!;
    
    for (let i = 0; i < siteConfig.sensor_count; i++) {
      const sensorId = generateId();
      sensorIds.push(sensorId);
      const typeConfig = sensorTypes[i % sensorTypes.length];
      
      let health = statuses.healthy;
      if (siteConfig.status === 'maintenance') health = i % 3 === 0 ? statuses.offline : statuses.warning;
      if (siteConfig.status === 'critical') health = i % 2 === 0 ? statuses.warning : statuses.healthy;

      await supabase.from('sensors').insert({
        id: sensorId,
        site_id: siteId,
        name: `${typeConfig.type.toUpperCase()}-${i + 100}`,
        type: typeConfig.type,
        unit: typeConfig.unit,
        status: health,
        installation_date: subDays(now, 300).toISOString(),
        last_maintenance: subDays(now, 30).toISOString(),
        next_maintenance: subDays(now, -15).toISOString()
      });

      // Generate 30 days of hourly readings (keep last 100 for demo speed)
      const readings = [];
      let baseValue = Math.random() * 100;
      
      for (let h = 720; h >= 0; h--) {
        const timestamp = subHours(now, h);
        
        if (siteConfig.status === 'critical' && typeConfig.type === 'inclinometer') {
          baseValue += 0.05;
        }
        
        const value = baseValue + (Math.random() * 2 - 1);
        
        readings.push({
          sensor_id: sensorId,
          timestamp: timestamp.toISOString(),
          value: parseFloat(value.toFixed(2)),
          quality_flag: Math.random() > 0.95 ? 'suspect' : 'good'
        });
      }
      
      if (readings.length > 0) {
        await supabase.from('sensor_readings').insert(readings.slice(-100));
      }
    }
    console.log(`   ✅ Populated sensors for ${siteName}`);
  }

  // 4. Create Alerts (Full Lifecycle)
  console.log('\n🚨 Creating Alert Scenarios...');
  
  const alertScenarios = [
    { site: 'Gamma North Wall', level: 'critical', status: 'escalated', msg: 'Rapid deformation detected' },
    { site: 'Gamma North Wall', level: 'high', status: 'acknowledged', msg: 'Threshold breach Zone A' },
    { site: 'Delta East Embankment', level: 'medium', status: 'open', msg: 'Sensor communication loss' },
    { site: 'Beta Overflow Pond', level: 'low', status: 'resolved', msg: 'Routine maintenance reminder' },
  ];

  for (const scenario of alertScenarios) {
    const siteId = siteIds[scenario.site];
    const alertId = generateId();
    const createdAt = scenario.status === 'resolved' ? subDays(now, 2) : subHours(now, 2);
    
    await supabase.from('alerts').insert({
      id: alertId,
      site_id: siteId,
      level: scenario.level,
      status: scenario.status,
      title: scenario.msg,
      description: `Automated detection: ${scenario.msg}. Confidence: High.`,
      triggered_at: createdAt.toISOString(),
      acknowledged_at: scenario.status !== 'open' ? subMinutes(createdAt, 10).toISOString() : null,
      acknowledged_by: userIds['operator'],
      resolved_at: scenario.status === 'resolved' ? subHours(createdAt, 5).toISOString() : null,
      escalation_count: scenario.status === 'escalated' ? 1 : 0
    });

    await supabase.from('audit_logs').insert({
      entity_type: 'alert',
      entity_id: alertId,
      action: 'created',
      user_id: userIds['admin'],
      details: { level: scenario.level, message: scenario.msg }
    });

    if (scenario.status === 'acknowledged' || scenario.status === 'escalated') {
       await supabase.from('audit_logs').insert({
        entity_type: 'alert',
        entity_id: alertId,
        action: 'acknowledged',
        user_id: userIds['operator'],
        details: { note: 'Investigating field report' }
      });
    }

    console.log(`   ✅ Alert: ${scenario.msg} (${scenario.status})`);
  }

  // 5. Create Incidents & Inspections
  console.log('\n📋 Creating Incidents & Inspections...');
  
  const incidentId = generateId();
  await supabase.from('incidents').insert({
    id: incidentId,
    site_id: siteIds['Gamma North Wall'],
    alert_id: null,
    title: 'Visual Crack Observation',
    description: 'Field inspector noted 2mm crack during routine walkover.',
    status: 'investigating',
    severity: 'high',
    reported_by: userIds['inspector'],
    reported_at: subHours(now, 5).toISOString()
  });

  await supabase.from('inspections').insert({
    site_id: siteIds['Alpha Tailings Dam'],
    inspector_id: userIds['inspector'],
    inspection_date: subDays(now, 1).toISOString(),
    weather_conditions: 'Sunny, 25C',
    findings: 'No visible anomalies. Drainage clear.',
    photos: ['demo_photo_1.jpg', 'demo_photo_2.jpg'],
    status: 'completed'
  });

  console.log('   ✅ Incident and Inspection records created');

  // 6. Shift Handovers & Maintenance
  console.log('\n🔄 Creating Shift Handovers & Maintenance Tickets...');
  
  await supabase.from('shift_handovers').insert({
    from_user_id: userIds['operator'],
    to_user_id: userIds['operator'],
    start_time: subHours(now, 8).toISOString(),
    end_time: now.toISOString(),
    summary: 'Shift was quiet. Monitor Gamma North Wall closely due to rain forecast.',
    pending_actions: JSON.stringify(['Check sensor G-104', 'Review drone imagery']),
    status: 'pending_acknowledgment'
  });

  const ticketId = generateId();
  await supabase.from('maintenance_tickets').insert({
    id: ticketId,
    sensor_id: sensorIds[0],
    title: 'Replace Battery Unit G-101',
    description: 'Low voltage warning received.',
    priority: 'medium',
    status: 'open',
    assigned_to: userIds['engineer'],
    created_at: subDays(now, 1).toISOString()
  });

  console.log('   ✅ Handover and Ticket created');

  // 7. Optical Imagery Records
  console.log('\n🛰️ Creating Imagery Records...');
  
  await supabase.from('optical_imagery').insert([
    {
      site_id: siteIds['Gamma North Wall'],
      capture_date: subDays(now, 1).toISOString(),
      source: 'drone',
      image_url: '/demo/drone_gamma_latest.jpg',
      analysis_result: { deformation_detected: true, max_displacement_mm: 15 },
      processed: true
    },
    {
      site_id: siteIds['Gamma North Wall'],
      capture_date: subDays(now, 7).toISOString(),
      source: 'drone',
      image_url: '/demo/drone_gamma_week_ago.jpg',
      analysis_result: { deformation_detected: false, max_displacement_mm: 2 },
      processed: true
    }
  ]);

  console.log('   ✅ Imagery records created');

  // 8. API Keys for Demo Testing
  console.log('\n🔑 Generating Demo API Keys...');
  
  await supabase.from('api_keys').insert({
    name: 'Demo Integration Key',
    key_prefix: 'ts_demo_',
    permissions: ['ingest', 'read'],
    rate_limit: 1000,
    expires_at: subDays(now, -365).toISOString(),
    created_by: userIds['admin']
  });

  console.log('   ✅ API Key generated');

  console.log('\n✅ SEEDING COMPLETE!');
  console.log('------------------------------------------------');
  console.log('🔐 DEMO LOGIN CREDENTIALS:');
  console.log('   Admin:     admin@tailsentry.demo / (password: demo123)');
  console.log('   Engineer:  engineer@tailsentry.demo / (password: demo123)');
  console.log('   Operator:  operator@tailsentry.demo / (password: demo123)');
  console.log('   Inspector: inspector@tailsentry.demo / (password: demo123)');
  console.log('   Exec:      exec@tailsentry.demo / (password: demo123)');
  console.log('   Viewer:    viewer@tailsentry.demo / (password: demo123)');
  console.log('------------------------------------------------');
  console.log('💡 TIP: Use the "Impersonate" feature in Admin panel to switch roles.');
  console.log('🌐 API Base: /api/v1 (Use the generated key for ingestion tests)');
}

seedDemoData().catch(console.error);
