// Sensor Health Report Component (Spec §12.18)
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  Activity, 
  AlertTriangle, 
  CheckCircle, 
  Signal, 
  Battery, 
  Wifi, 
  Wrench 
} from 'lucide-react';
import { Button } from '@/components/ui/button';

interface SensorHealth {
  id: string;
  name: string;
  type: string;
  status: string;
  last_reading_at?: string;
  open_tickets: number;
  has_critical_issue: boolean;
  health_status: 'healthy' | 'warning' | 'critical';
}

interface HealthSummary {
  total_sensors: number;
  active_sensors: number;
  sensors_with_open_tickets: number;
  healthy_sensors: number;
  health_percentage: number;
  critical_issues: number;
}

interface SensorHealthReportProps {
  siteId: string;
  sensors: SensorHealth[];
  healthSummary: HealthSummary;
  onOpenTicket?: (sensorId: string) => void;
}

export function SensorHealthReport({ 
  sensors, 
  healthSummary, 
  onOpenTicket 
}: SensorHealthReportProps) {
  const getHealthColor = (status: string) => {
    switch (status) {
      case 'healthy': return 'bg-green-500';
      case 'warning': return 'bg-yellow-500';
      case 'critical': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  const getHealthIcon = (status: string) => {
    switch (status) {
      case 'healthy': return <CheckCircle className="w-4 h-4 text-green-600" />;
      case 'warning': return <AlertTriangle className="w-4 h-4 text-yellow-600" />;
      case 'critical': return <AlertTriangle className="w-4 h-4 text-red-600" />;
      default: return <Activity className="w-4 h-4 text-gray-600" />;
    }
  };

  const getSensorTypeIcon = (type: string) => {
    switch (type) {
      case 'gnss': return <Signal className="w-4 h-4" />;
      case 'inclinometer': return <Activity className="w-4 h-4" />;
      case 'piezometer': return <Battery className="w-4 h-4" />;
      case 'rain_gauge': return <Wifi className="w-4 h-4" />;
      default: return <Activity className="w-4 h-4" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Overall Health Summary */}
      <Card>
        <CardHeader>
          <CardTitle>Sensor Health Overview</CardTitle>
          <CardDescription>Real-time status of all monitoring equipment</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            <div className="text-center">
              <p className="text-3xl font-bold">{healthSummary.total_sensors}</p>
              <p className="text-sm text-muted-foreground">Total Sensors</p>
            </div>
            <div className="text-center">
              <p className="text-3xl font-bold text-green-600">{healthSummary.active_sensors}</p>
              <p className="text-sm text-muted-foreground">Active</p>
            </div>
            <div className="text-center">
              <p className="text-3xl font-bold text-green-600">{healthSummary.healthy_sensors}</p>
              <p className="text-sm text-muted-foreground">Healthy</p>
            </div>
            <div className="text-center">
              <p className="text-3xl font-bold text-yellow-600">{healthSummary.sensors_with_open_tickets}</p>
              <p className="text-sm text-muted-foreground">With Issues</p>
            </div>
            <div className="text-center">
              <p className="text-3xl font-bold text-red-600">{healthSummary.critical_issues}</p>
              <p className="text-sm text-muted-foreground">Critical</p>
            </div>
            <div className="text-center">
              <div className="relative w-16 h-16 mx-auto">
                <svg className="w-full h-full" viewBox="0 0 36 36">
                  <path
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    fill="none"
                    stroke="#E2E8F0"
                    strokeWidth="3"
                  />
                  <path
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    fill="none"
                    stroke={healthSummary.health_percentage >= 80 ? '#22C55E' : healthSummary.health_percentage >= 50 ? '#EAB308' : '#EF4444'}
                    strokeWidth="3"
                    strokeDasharray={`${healthSummary.health_percentage}, 100`}
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-sm font-bold">{healthSummary.health_percentage}%</span>
                </div>
              </div>
              <p className="text-sm text-muted-foreground mt-1">Health Score</p>
            </div>
          </div>

          <div className="mt-6">
            <Progress 
              value={healthSummary.health_percentage} 
              className={`h-2 ${
                healthSummary.health_percentage >= 80 ? '[&>div]:bg-green-500' : 
                healthSummary.health_percentage >= 50 ? '[&>div]:bg-yellow-500' : 
                '[&>div]:bg-red-500'
              }`}
            />
          </div>
        </CardContent>
      </Card>

      {/* Individual Sensor Status */}
      <Card>
        <CardHeader>
          <CardTitle>Individual Sensor Status</CardTitle>
          <CardDescription>Detailed health metrics for each sensor</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {sensors.map(sensor => (
              <div 
                key={sensor.id}
                className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors"
              >
                <div className="flex items-center gap-4">
                  <div className={`p-2 rounded-full ${getHealthColor(sensor.health_status)} bg-opacity-10`}>
                    {getHealthIcon(sensor.health_status)}
                  </div>
                  
                  <div className="flex items-center gap-3">
                    {getSensorTypeIcon(sensor.type)}
                    <div>
                      <p className="font-medium">{sensor.name}</p>
                      <p className="text-sm text-muted-foreground capitalize">{sensor.type}</p>
                    </div>
                  </div>

                  {sensor.open_tickets > 0 && (
                    <Badge variant={sensor.has_critical_issue ? 'destructive' : 'secondary'}>
                      <Wrench className="w-3 h-3 mr-1" />
                      {sensor.open_tickets} ticket{sensor.open_tickets > 1 ? 's' : ''}
                    </Badge>
                  )}
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="text-sm font-medium capitalize">{sensor.status}</p>
                    {sensor.last_reading_at && (
                      <p className="text-xs text-muted-foreground">
                        Last reading: {new Date(sensor.last_reading_at).toLocaleString()}
                      </p>
                    )}
                  </div>

                  {sensor.health_status !== 'healthy' && onOpenTicket && (
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => onOpenTicket(sensor.id)}
                    >
                      Create Ticket
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {sensors.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              No sensors registered for this site
            </div>
          )}
        </CardContent>
      </Card>

      {/* Recommendations */}
      {healthSummary.critical_issues > 0 && (
        <Card className="border-red-200 bg-red-50">
          <CardHeader>
            <CardTitle className="text-red-800">⚠️ Critical Issues Require Attention</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="list-disc list-inside space-y-2 text-red-700">
              {sensors.filter(s => s.has_critical_issue).map(sensor => (
                <li key={sensor.id}>
                  <strong>{sensor.name}</strong> ({sensor.type}) - {sensor.open_tickets} open maintenance ticket(s)
                </li>
              ))}
            </ul>
            <Button className="mt-4" variant="destructive">
              View All Maintenance Tickets
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
