import { createFileRoute } from '@tanstack/react-router';
import { SensorHealthReport } from '@/components/maintenance/health-report';
import { ShiftHandoverPanel } from '@/components/handover/shift-panel';
import { SiteOnboardingWizard } from '@/components/onboarding/wizard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Wrench, ClipboardList, PlusCircle } from 'lucide-react';

export const Route = createFileRoute('/maintenance')({
  component: MaintenancePage
});

function MaintenancePage() {
  // Mock data - in production, fetch from API
  const mockSensors = [
    {
      id: 'sensor-1',
      name: 'GNSS-01',
      type: 'gnss',
      status: 'active',
      last_reading_at: new Date().toISOString(),
      open_tickets: 0,
      has_critical_issue: false,
      health_status: 'healthy' as const
    },
    {
      id: 'sensor-2',
      name: 'Inclinometer-03',
      type: 'inclinometer',
      status: 'warning',
      last_reading_at: new Date(Date.now() - 86400000).toISOString(),
      open_tickets: 1,
      has_critical_issue: false,
      health_status: 'warning' as const
    },
    {
      id: 'sensor-3',
      name: 'Piezometer-07',
      type: 'piezometer',
      status: 'offline',
      last_reading_at: new Date(Date.now() - 259200000).toISOString(),
      open_tickets: 2,
      has_critical_issue: true,
      health_status: 'critical' as const
    }
  ];

  const mockHealthSummary = {
    total_sensors: 12,
    active_sensors: 10,
    sensors_with_open_tickets: 3,
    healthy_sensors: 9,
    health_percentage: 75,
    critical_issues: 1
  };

  const mockHandovers = [
    {
      id: 'handover-1',
      created_at: new Date(Date.now() - 3600000).toISOString(),
      outgoing_operator: 'John Smith',
      incoming_operator: 'Jane Doe',
      shift_label: 'day' as const,
      open_items: [],
      watch_sites: ['site-1'],
      notes: 'All systems normal. Site-3 requires monitoring due to increased rainfall.',
      acknowledged_at: new Date(Date.now() - 1800000).toISOString(),
      acknowledged_by: 'Jane Doe'
    }
  ];

  return (
    <div className="container mx-auto py-8 space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Maintenance & Operations</h1>
          <p className="text-muted-foreground">Sensor health, maintenance tickets, and shift management</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline">
            <Wrench className="w-4 h-4 mr-2" />
            View All Tickets
          </Button>
          <Button>
            <PlusCircle className="w-4 h-4 mr-2" />
            New Ticket
          </Button>
        </div>
      </div>

      <Tabs defaultValue="health" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="health">Sensor Health</TabsTrigger>
          <TabsTrigger value="handover">Shift Handover</TabsTrigger>
          <TabsTrigger value="onboarding">Site Onboarding</TabsTrigger>
        </TabsList>

        <TabsContent value="health" className="space-y-4">
          <SensorHealthReport 
            siteId="site-1"
            sensors={mockSensors}
            healthSummary={mockHealthSummary}
            onOpenTicket={(sensorId) => console.log('Create ticket for', sensorId)}
          />
        </TabsContent>

        <TabsContent value="handover">
          <ShiftHandoverPanel 
            handovers={mockHandovers}
            onCreateHandover={(data) => console.log('Create handover', data)}
            onAcknowledge={(id) => console.log('Acknowledge', id)}
          />
        </TabsContent>

        <TabsContent value="onboarding">
          <Card>
            <CardHeader>
              <CardTitle>Onboard New Site</CardTitle>
            </CardHeader>
            <CardContent>
              <SiteOnboardingWizard 
                templateSites={[
                  { id: 'template-1', name: 'Standard Tailings Facility' },
                  { id: 'template-2', name: 'High-Rainfall Site' }
                ]}
                onComplete={(data) => console.log('Complete onboarding', data)}
              />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
