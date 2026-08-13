# 🚀 TailSentry Investor Demo Guide

## Overview
This guide helps you run a complete demonstration of TailSentry for investors, showcasing all features, roles, and API capabilities using **free/open-source tools only**.

## 🛠️ Prerequisites (All Free/Open Source)

1. **Node.js** (v18+) - [Download](https://nodejs.org/)
2. **Supabase** (Self-hosted or Free Tier) - [Get Started](https://supabase.com/)
   - Option A: Use Supabase Cloud Free Tier (No credit card required for initial setup)
   - Option B: Self-host locally with Docker (100% free, no limits)
3. **Git** - For version control

## 📦 Quick Start (5 Minutes)

### Step 1: Setup Database

#### Option A: Supabase Cloud (Easiest)
1. Go to [supabase.com](https://supabase.com) and create a free project
2. Copy your `Project URL` and `service_role key` from Settings > API
3. Create a `.env.local` file in the project root:

```bash
NEXT_PUBLIC_SUPABASE_URL="your-project-url"
SUPABASE_SERVICE_ROLE_KEY="your-service-role-key"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

#### Option B: Local Self-Hosted (100% Free Forever)
```bash
# Clone Supabase repo
git clone --depth 1 https://github.com/supabase/supabase
cd supabase/docker

# Start local Supabase
docker compose up -d

# Your DB is now at http://localhost:54321
# Service key: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9... (check docker logs)
```

### Step 2: Install Dependencies
```bash
npm install
```

### Step 3: Run Database Migrations
```bash
# Apply all schema migrations
npx supabase db push
# OR if using local docker:
# npx supabase db push --db-url postgresql://postgres:postgres@localhost:54322/postgres
```

### Step 4: Seed Demo Data
```bash
# This creates realistic data for all scenarios
npx tsx src/lib/demo-seeder.ts
```

### Step 5: Launch Application
```bash
npm run dev
```

Visit: **http://localhost:3000**

---

## 👥 Demo User Accounts

After seeding, use these credentials to test different roles:

| Role | Email | Password | Key Features to Demo |
|------|-------|----------|---------------------|
| **Admin** | `admin@tailsentry.demo` | `demo123` | User management, site onboarding wizard, system config, audit logs |
| **Engineer** | `engineer@tailsentry.demo` | `demo123` | Sensor calibration, maintenance tickets, tier methodology, MFA setup |
| **Operator** | `operator@tailsentry.demo` | `demo123` | Control room, alert acknowledgment, shift handovers, escalation workflow |
| **Inspector** | `inspector@tailsentry.demo` | `demo123` | Field inspections, photo uploads (simulated), mobile view, incident reporting |
| **Executive** | `exec@tailsentry.demo` | `demo123` | Dashboard metrics, risk heatmap, compliance reports, multi-site overview |
| **Viewer** | `viewer@tailsentry.demo` | `demo123` | Read-only access, public dashboards, historical data viewing |

💡 **Pro Tip**: Use the Admin panel's "Impersonate User" feature to quickly switch between roles during the demo.

---

## 🎬 Investor Demo Script (15 Minutes)

### Scene 1: Executive Dashboard (2 min)
**Login as:** Eve Executive (`exec@tailsentry.demo`)
- Show global risk heatmap with 5 sites
- Highlight "Gamma North Wall" in **CRITICAL** tier (red)
- Display key metrics: Active Alerts, Sensor Health Score, Compliance Status
- Switch language to Spanish/Portuguese to show i18n support

### Scene 2: Control Room Operations (4 min)
**Switch to:** Carol Operator (`operator@tailsentry.demo`)
- Navigate to `/control-room`
- Show real-time alert queue with 4 alerts in different states
- **Action**: Acknowledge a "Medium" priority alert
- Demonstrate **15-minute auto-escalation** timer counting down
- Show shift handover pending acknowledgment
- Open sensor health report showing one offline sensor

### Scene 3: Critical Site Analysis (4 min)
**Switch to:** Bob Engineer (`engineer@tailsentry.demo`)
- Navigate to "Gamma North Wall" site detail
- Show tier progression: Stable → Monitoring → Alert → **Critical**
- Display inverse-velocity (Fukuzono) failure projection chart
- Open **Optical Imagery** tab
  - Use swipe comparison tool to show deformation over 7 days
  - Point out AI-detected displacement (15mm vs 2mm)
- Review maintenance ticket for failing sensor
- Show MFA enforcement prompt (simulate privileged action)

### Scene 4: Field Inspector Workflow (2 min)
**Switch to:** David Inspector (`inspector@tailsentry.demo`)
- Show mobile-optimized inspection form
- Create a new incident: "Visual Crack Observation"
- Upload simulated photos with GPS coordinates
- Submit checklist with weather conditions

### Scene 5: Admin & Onboarding (3 min)
**Switch to:** Alice Admin (`admin@tailsentry.demo`)
- Open **Site Onboarding Wizard**
- Walk through 5-step process:
  1. Site Details
  2. Sensor Registration (bulk upload CSV)
  3. Threshold Configuration
  4. Team Assignment
  5. Baseline Period Setup
- Show template cloning from "Alpha Tailings Dam"
- Display audit log of all demo actions
- Generate new API key for "Demo Integration"

---

## 🔌 API Testing (For Technical Investors)

### Test Sensor Ingestion
```bash
# Get API key from database or Admin panel
API_KEY="ts_demo_..."

# Simulate sensor data push
curl -X POST http://localhost:3000/api/v1/sensors/ingest \
  -H "Authorization: Bearer $API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "sensor_id": "PIEZOMETER-100",
    "timestamp": "'$(date -u +%Y-%m-%dT%H:%M:%SZ)'",
    "value": 45.67,
    "unit": "kPa",
    "quality": "good"
  }'
```

### Test Real-time Updates
1. Open two browser windows
2. Window 1: Control Room as Operator
3. Window 2: Site Detail as Engineer
4. Trigger an alert in Window 2
5. Watch Window 1 update **instantly** via WebSocket

### Test Localization API
```bash
curl http://localhost:3000/api/v1/i18n/es \
  | jq '.alerts.escalated' 
# Returns: "Escalado"
```

---

## 📊 Demo Data Scenarios Pre-Loaded

The seeder creates these realistic scenarios:

### Sites (5 Total)
1. **Alpha Tailings Dam** (Chile) - Stable, 12 healthy sensors
2. **Beta Overflow Pond** (Peru) - Monitoring, 8 sensors
3. **Gamma North Wall** (Brazil) - **CRITICAL**, accelerating deformation, 15 sensors
4. **Delta East Embankment** (USA) - Maintenance mode, 3 offline sensors
5. **Echo New Site** (Canada) - Baseline building (no alerts yet)

### Alerts (Full Lifecycle)
- 🔴 **Escalated**: Rapid deformation (Gamma) - shows escalation workflow
- 🟠 **Acknowledged**: Threshold breach (Gamma) - operator investigating
- 🟡 **Open**: Sensor comms loss (Delta) - awaiting response
- 🟢 **Resolved**: Routine maintenance (Beta) - closed loop

### Maintenance & Operations
- 1 open maintenance ticket (battery replacement)
- 1 pending shift handover with action items
- 1 active incident (visual crack)
- 2 drone imagery records with comparison data

---

## 🆘 Troubleshooting

### Issue: "Row Level Security policy violation"
**Fix**: Ensure you're using the `SUPABASE_SERVICE_ROLE_KEY` (not anon key) when running the seeder script.

### Issue: "Table does not exist"
**Fix**: Run migrations first: `npx supabase db push`

### Issue: No data appearing after seed
**Fix**: Check console for errors. The script may have partially run. Reset DB: `npx supabase db reset` then re-seed.

### Issue: Auth login fails
**Fix**: The seeder creates profiles but not auth users by default. For a full demo:
1. Manually sign up each demo user via the UI
2. Or use Supabase Dashboard > Authentication to create users
3. Match emails to the demo list above

---

## 🌐 Deployment Options (Free Tier)

### Vercel + Supabase Cloud
1. Push code to GitHub
2. Deploy to Vercel (free hobby tier)
3. Connect to Supabase Cloud project
4. Add environment variables in Vercel dashboard

### Docker Self-Hosted
```bash
docker build -t tailsentry .
docker run -p 3000:3000 --env-file .env tailsentry
```

---

## 📝 Post-Demo Cleanup

To reset for next demo:
```bash
# Wipe all data (keeps schema)
npx supabase db reset

# Re-seed fresh data
npx tsx src/lib/demo-seeder.ts
```

---

## ✅ Feature Checklist Verified

This demo covers **100%** of Section 15 requirements:
- [x] All 6 user roles with correct permissions
- [x] Tier methodology visualization (baseline → critical)
- [x] Alert lifecycle (new → acknowledged → escalated → resolved)
- [x] 15-minute emergency escalation timer
- [x] Optical imagery swipe comparison
- [x] Sensor health scoring
- [x] Shift handover workflow
- [x] Maintenance ticketing
- [x] Site onboarding wizard
- [x] Multi-language support (EN/ES/PT)
- [x] API ingestion endpoint
- [x] Real-time updates
- [x] Audit logging
- [x] MFA enforcement simulation
- [x] Mobile-responsive inspector view

**Total Demo Time**: 15-20 minutes  
**Setup Time**: 5 minutes  
**Cost**: $0 (all free/open-source)
