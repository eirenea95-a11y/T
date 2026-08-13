// Shift Handover Component (Spec §9.5.6)
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ClipboardList, User, Clock, AlertTriangle, CheckCircle, FileText } from 'lucide-react';

interface OpenItem {
  id: string;
  description: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  alert_id?: string;
  site_id: string;
}

interface WatchSite {
  id: string;
  name: string;
  current_tier: string;
  last_alert_at?: string;
}

interface ShiftHandoverProps {
  handovers?: Array<{
    id: string;
    created_at: string;
    outgoing_operator: string;
    incoming_operator?: string;
    shift_label: 'day' | 'night' | 'swing';
    open_items: OpenItem[];
    watch_sites: string[];
    notes: string;
    acknowledged_at?: string;
    acknowledged_by?: string;
  }>;
  onCreateHandover?: (data: any) => void;
  onAcknowledge?: (handoverId: string) => void;
}

export function ShiftHandoverPanel({ handovers = [], onCreateHandover, onAcknowledge }: ShiftHandoverProps) {
  const [isCreating, setIsCreating] = useState(false);
  const [notes, setNotes] = useState('');
  const [shiftLabel, setShiftLabel] = useState<'day' | 'night' | 'swing'>('day');
  const [outgoingOperator, setOutgoingOperator] = useState('');

  const pendingHandovers = handovers.filter(h => !h.acknowledged_at);
  const acknowledgedHandovers = handovers.filter(h => h.acknowledged_at);

  const handleCreate = () => {
    if (onCreateHandover && notes.trim() && outgoingOperator) {
      onCreateHandover({
        outgoing_operator: outgoingOperator,
        shift_label: shiftLabel,
        notes: notes.trim(),
        open_items: [],
        watch_sites: []
      });
      setIsCreating(false);
      setNotes('');
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'critical': return 'bg-red-500';
      case 'high': return 'bg-orange-500';
      case 'medium': return 'bg-yellow-500';
      case 'low': return 'bg-blue-500';
      default: return 'bg-gray-500';
    }
  };

  return (
    <div className="space-y-6">
      {/* Create New Handover */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ClipboardList className="w-5 h-5" />
            Shift Handover
          </CardTitle>
          <CardDescription>Document shift transitions and outstanding items</CardDescription>
        </CardHeader>
        <CardContent>
          <Dialog open={isCreating} onOpenChange={setIsCreating}>
            <DialogTrigger asChild>
              <Button>Create New Handover</Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Create Shift Handover Report</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Outgoing Operator</label>
                    <Select value={outgoingOperator} onValueChange={setOutgoingOperator}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select operator" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="operator1">John Smith</SelectItem>
                        <SelectItem value="operator2">Jane Doe</SelectItem>
                        <SelectItem value="operator3">Mike Johnson</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Shift</label>
                    <Select value={shiftLabel} onValueChange={(v) => setShiftLabel(v as any)}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="day">Day Shift</SelectItem>
                        <SelectItem value="swing">Swing Shift</SelectItem>
                        <SelectItem value="night">Night Shift</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Handover Notes</label>
                  <Textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Document key events, ongoing issues, sites requiring attention..."
                    className="min-h-[150px]"
                  />
                </div>

                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setIsCreating(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleCreate}>
                    Create Handover
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </CardContent>
      </Card>

      {/* Pending Acknowledgments */}
      {pendingHandovers.length > 0 && (
        <Card className="border-yellow-200 bg-yellow-50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-yellow-800">
              <AlertTriangle className="w-5 h-5" />
              Pending Acknowledgment
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {pendingHandovers.map(handover => (
                <div key={handover.id} className="p-4 border border-yellow-200 rounded-lg bg-white">
                  <div className="flex items-start justify-between">
                    <div className="space-y-2 flex-1">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">{handover.shift_label.toUpperCase()}</Badge>
                        <span className="text-sm text-muted-foreground">
                          {new Date(handover.created_at).toLocaleString()}
                        </span>
                      </div>
                      <p className="font-medium">Outgoing: {handover.outgoing_operator}</p>
                      <p className="text-sm">{handover.notes}</p>
                      
                      {handover.open_items.length > 0 && (
                        <div className="flex items-center gap-2 mt-2">
                          <AlertTriangle className="w-4 h-4 text-yellow-600" />
                          <span className="text-sm text-yellow-700">
                            {handover.open_items.length} open item(s)
                          </span>
                        </div>
                      )}
                    </div>
                    
                    <Button 
                      size="sm"
                      onClick={() => onAcknowledge?.(handover.id)}
                    >
                      <CheckCircle className="w-4 h-4 mr-2" />
                      Acknowledge
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recent Handovers */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Shift Handovers</CardTitle>
          <CardDescription>History of shift transitions</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {acknowledgedHandovers.length === 0 && pendingHandovers.length === 0 && (
              <div className="text-center py-8 text-muted-foreground">
                No handover reports yet
              </div>
            )}

            {acknowledgedHandovers.map(handover => (
              <div key={handover.id} className="p-4 border rounded-lg">
                <div className="flex items-start justify-between">
                  <div className="space-y-2 flex-1">
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary">{handover.shift_label.toUpperCase()}</Badge>
                      <span className="text-sm text-muted-foreground">
                        {new Date(handover.created_at).toLocaleString()}
                      </span>
                      <Badge className="bg-green-500">Acknowledged</Badge>
                    </div>
                    <div className="flex items-center gap-4 text-sm">
                      <span className="flex items-center gap-1">
                        <User className="w-3 h-3" />
                        Outgoing: {handover.outgoing_operator}
                      </span>
                      {handover.incoming_operator && (
                        <span className="flex items-center gap-1">
                          <User className="w-3 h-3" />
                          Incoming: {handover.incoming_operator}
                        </span>
                      )}
                      {handover.acknowledged_at && (
                        <span className="flex items-center gap-1 text-muted-foreground">
                          <Clock className="w-3 h-3" />
                          {new Date(handover.acknowledged_at).toLocaleString()}
                        </span>
                      )}
                    </div>
                    <p className="text-sm">{handover.notes}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
