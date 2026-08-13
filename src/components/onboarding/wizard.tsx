// Site Onboarding Wizard Component (Spec §12.3, §14)
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { 
  CheckCircle, 
  Circle, 
  MapPin, 
  Database, 
  Signal, 
  Calendar,
  User,
  Building
} from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface OnboardingStep {
  id: number;
  title: string;
  description: string;
  icon: React.ReactNode;
  completed: boolean;
}

interface SiteOnboardingWizardProps {
  onComplete?: (siteData: any) => void;
  templateSites?: Array<{ id: string; name: string }>;
}

export function SiteOnboardingWizard({ onComplete, templateSites = [] }: SiteOnboardingWizardProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState({
    name: '',
    organization_id: '',
    latitude: '',
    longitude: '',
    baseline_start: '',
    site_safety_officer_email: '',
    template_from: ''
  });

  const steps: OnboardingStep[] = [
    {
      id: 1,
      title: 'Basic Information',
      description: 'Site name and organization',
      icon: <Building className="w-5 h-5" />,
      completed: currentStep > 1
    },
    {
      id: 2,
      title: 'Location',
      description: 'Geographic coordinates',
      icon: <MapPin className="w-5 h-5" />,
      completed: currentStep > 2
    },
    {
      id: 3,
      title: 'Baseline Configuration',
      description: 'Monitoring start date',
      icon: <Calendar className="w-5 h-5" />,
      completed: currentStep > 3
    },
    {
      id: 4,
      title: 'Safety Officer',
      description: 'Site contact person',
      icon: <User className="w-5 h-5" />,
      completed: currentStep > 4
    },
    {
      id: 5,
      title: 'Template & Sensors',
      description: 'Clone configuration',
      icon: <Database className="w-5 h-5" />,
      completed: currentStep > 5
    }
  ];

  const progress = ((currentStep - 1) / steps.length) * 100;

  const handleNext = () => {
    if (currentStep < steps.length) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSubmit = () => {
    if (onComplete) {
      onComplete({
        ...formData,
        location: {
          type: 'Point' as const,
          coordinates: [parseFloat(formData.longitude), parseFloat(formData.latitude)]
        }
      });
    }
  };

  const updateField = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  return (
    <Card className="w-full max-w-3xl mx-auto">
      <CardHeader>
        <CardTitle>Site Onboarding Wizard</CardTitle>
        <CardDescription>Step-by-step guide to register a new monitoring site</CardDescription>
      </CardHeader>
      <CardContent>
        {/* Progress Bar */}
        <div className="mb-8">
          <div className="flex justify-between mb-2">
            {steps.map(step => (
              <div key={step.id} className="flex flex-col items-center">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                  step.completed ? 'bg-green-500 text-white' :
                  currentStep === step.id ? 'bg-blue-500 text-white' :
                  'bg-gray-200 text-gray-500'
                }`}>
                  {step.completed ? <CheckCircle className="w-6 h-6" /> : step.icon}
                </div>
                <span className="text-xs mt-1 text-center font-medium">{step.title}</span>
              </div>
            ))}
          </div>
          <Progress value={progress} className="h-2" />
        </div>

        {/* Step Content */}
        <div className="space-y-4">
          {currentStep === 1 && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Site Name *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => updateField('name', e.target.value)}
                  placeholder="e.g., North Ridge Tailings Facility"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="organization">Organization ID *</Label>
                <Input
                  id="organization"
                  value={formData.organization_id}
                  onChange={(e) => updateField('organization_id', e.target.value)}
                  placeholder="Organization UUID"
                />
              </div>
            </div>
          )}

          {currentStep === 2 && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="latitude">Latitude *</Label>
                  <Input
                    id="latitude"
                    type="number"
                    step="any"
                    value={formData.latitude}
                    onChange={(e) => updateField('latitude', e.target.value)}
                    placeholder="-23.4567"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="longitude">Longitude *</Label>
                  <Input
                    id="longitude"
                    type="number"
                    step="any"
                    value={formData.longitude}
                    onChange={(e) => updateField('longitude', e.target.value)}
                    placeholder="-45.6789"
                  />
                </div>
              </div>
              <div className="p-4 bg-blue-50 rounded-lg">
                <p className="text-sm text-blue-800">
                  <strong>Tip:</strong> Use precise GPS coordinates for accurate site positioning.
                  Decimal degrees format recommended.
                </p>
              </div>
            </div>
          )}

          {currentStep === 3 && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="baseline_start">Baseline Start Date *</Label>
                <Input
                  id="baseline_start"
                  type="date"
                  value={formData.baseline_start}
                  onChange={(e) => updateField('baseline_start', e.target.value)}
                />
              </div>
              <div className="p-4 bg-yellow-50 rounded-lg border border-yellow-200">
                <p className="text-sm text-yellow-800">
                  <strong>Important:</strong> The baseline period is critical for establishing normal behavior patterns.
                  We recommend a minimum of 12 months of data before relying on automated alerts.
                </p>
              </div>
            </div>
          )}

          {currentStep === 4 && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Site Safety Officer Email *</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.site_safety_officer_email}
                  onChange={(e) => updateField('site_safety_officer_email', e.target.value)}
                  placeholder="safety.officer@company.com"
                />
              </div>
              <p className="text-sm text-muted-foreground">
                This person will receive all alerts and notifications for this site.
                They must acknowledge emergency alerts within 15 minutes.
              </p>
            </div>
          )}

          {currentStep === 5 && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="template">Clone from Existing Site (Optional)</Label>
                <Select value={formData.template_from} onValueChange={(v) => updateField('template_from', v)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a template site" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">No template (use defaults)</SelectItem>
                    {templateSites.map(site => (
                      <SelectItem key={site.id} value={site.id}>
                        {site.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                <h4 className="font-medium text-green-800 mb-2">Template includes:</h4>
                <ul className="text-sm text-green-700 space-y-1 list-disc list-inside">
                  <li>Threshold configurations</li>
                  <li>Sensor types and parameters</li>
                  <li>Alert escalation rules</li>
                </ul>
              </div>
            </div>
          )}
        </div>

        {/* Navigation Buttons */}
        <div className="flex justify-between mt-8">
          <Button
            variant="outline"
            onClick={handleBack}
            disabled={currentStep === 1}
          >
            Back
          </Button>
          
          {currentStep === steps.length ? (
            <Button onClick={handleSubmit}>
              Complete Onboarding
            </Button>
          ) : (
            <Button onClick={handleNext}>
              Next
            </Button>
          )}
        </div>

        {/* Summary */}
        {currentStep === steps.length && (
          <div className="mt-6 p-4 bg-muted rounded-lg">
            <h4 className="font-medium mb-2">Summary</h4>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div><strong>Name:</strong> {formData.name || 'N/A'}</div>
              <div><strong>Location:</strong> {formData.latitude}, {formData.longitude}</div>
              <div><strong>Baseline:</strong> {formData.baseline_start || 'N/A'}</div>
              <div><strong>Safety Officer:</strong> {formData.site_safety_officer_email || 'N/A'}</div>
              <div><strong>Template:</strong> {formData.template_from ? 'Yes' : 'No'}</div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
