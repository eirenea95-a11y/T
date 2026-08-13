export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.15"
  }
  public: {
    Tables: {
      alerts: {
        Row: {
          ack_deadline: string | null
          acknowledged_at: string | null
          acknowledged_by: string | null
          confidence: Database["public"]["Enums"]["confidence_level"]
          created_at: string
          engineer_note: string | null
          engineer_review_at: string | null
          engineer_review_by: string | null
          escalated_at: string | null
          id: string
          previous_tier: Database["public"]["Enums"]["risk_tier"] | null
          provisional: boolean
          resolution_note: string | null
          resolution_reason: string | null
          resolved_at: string | null
          site_id: string
          status: Database["public"]["Enums"]["alert_status"]
          tier: Database["public"]["Enums"]["risk_tier"]
          trigger_reason: string
        }
        Insert: {
          ack_deadline?: string | null
          acknowledged_at?: string | null
          acknowledged_by?: string | null
          confidence?: Database["public"]["Enums"]["confidence_level"]
          created_at?: string
          engineer_note?: string | null
          engineer_review_at?: string | null
          engineer_review_by?: string | null
          escalated_at?: string | null
          id?: string
          previous_tier?: Database["public"]["Enums"]["risk_tier"] | null
          provisional?: boolean
          resolution_note?: string | null
          resolution_reason?: string | null
          resolved_at?: string | null
          site_id: string
          status?: Database["public"]["Enums"]["alert_status"]
          tier: Database["public"]["Enums"]["risk_tier"]
          trigger_reason: string
        }
        Update: {
          ack_deadline?: string | null
          acknowledged_at?: string | null
          acknowledged_by?: string | null
          confidence?: Database["public"]["Enums"]["confidence_level"]
          created_at?: string
          engineer_note?: string | null
          engineer_review_at?: string | null
          engineer_review_by?: string | null
          escalated_at?: string | null
          id?: string
          previous_tier?: Database["public"]["Enums"]["risk_tier"] | null
          provisional?: boolean
          resolution_note?: string | null
          resolution_reason?: string | null
          resolved_at?: string | null
          site_id?: string
          status?: Database["public"]["Enums"]["alert_status"]
          tier?: Database["public"]["Enums"]["risk_tier"]
          trigger_reason?: string
        }
        Relationships: [
          {
            foreignKeyName: "alerts_site_id_fkey"
            columns: ["site_id"]
            isOneToOne: false
            referencedRelation: "sites"
            referencedColumns: ["id"]
          },
        ]
      }
      annotations: {
        Row: {
          author_id: string
          author_name: string | null
          created_at: string
          id: string
          note: string
          point_at: string
          series: string
          site_id: string
        }
        Insert: {
          author_id: string
          author_name?: string | null
          created_at?: string
          id?: string
          note: string
          point_at: string
          series?: string
          site_id: string
        }
        Update: {
          author_id?: string
          author_name?: string | null
          created_at?: string
          id?: string
          note?: string
          point_at?: string
          series?: string
          site_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "annotations_site_id_fkey"
            columns: ["site_id"]
            isOneToOne: false
            referencedRelation: "sites"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_log: {
        Row: {
          action: string
          actor_id: string | null
          actor_name: string | null
          created_at: string
          detail: Json
          entity_id: string | null
          entity_type: string
          id: string
          site_id: string | null
        }
        Insert: {
          action: string
          actor_id?: string | null
          actor_name?: string | null
          created_at?: string
          detail?: Json
          entity_id?: string | null
          entity_type: string
          id?: string
          site_id?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          actor_name?: string | null
          created_at?: string
          detail?: Json
          entity_id?: string | null
          entity_type?: string
          id?: string
          site_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_log_site_id_fkey"
            columns: ["site_id"]
            isOneToOne: false
            referencedRelation: "sites"
            referencedColumns: ["id"]
          },
        ]
      }
      comms_log: {
        Row: {
          alert_id: string | null
          channel: string
          counterparty: string
          created_at: string
          direction: string
          id: string
          message: string
          site_id: string
        }
        Insert: {
          alert_id?: string | null
          channel?: string
          counterparty: string
          created_at?: string
          direction?: string
          id?: string
          message: string
          site_id: string
        }
        Update: {
          alert_id?: string | null
          channel?: string
          counterparty?: string
          created_at?: string
          direction?: string
          id?: string
          message?: string
          site_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comms_log_alert_id_fkey"
            columns: ["alert_id"]
            isOneToOne: false
            referencedRelation: "alerts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comms_log_site_id_fkey"
            columns: ["site_id"]
            isOneToOne: false
            referencedRelation: "sites"
            referencedColumns: ["id"]
          },
        ]
      }
      device_credentials: {
        Row: {
          created_at: string
          device_key: string
          id: string
          last_seen_at: string | null
          rate_limit_per_min: number
          revoked: boolean
          secret_hash: string
          site_id: string
          transport: string
        }
        Insert: {
          created_at?: string
          device_key: string
          id?: string
          last_seen_at?: string | null
          rate_limit_per_min?: number
          revoked?: boolean
          secret_hash: string
          site_id: string
          transport?: string
        }
        Update: {
          created_at?: string
          device_key?: string
          id?: string
          last_seen_at?: string | null
          rate_limit_per_min?: number
          revoked?: boolean
          secret_hash?: string
          site_id?: string
          transport?: string
        }
        Relationships: [
          {
            foreignKeyName: "device_credentials_site_id_fkey"
            columns: ["site_id"]
            isOneToOne: false
            referencedRelation: "sites"
            referencedColumns: ["id"]
          },
        ]
      }
      documents: {
        Row: {
          created_at: string
          doc_type: string
          id: string
          site_id: string
          title: string
          uploaded_by: string | null
          url: string | null
        }
        Insert: {
          created_at?: string
          doc_type?: string
          id?: string
          site_id: string
          title: string
          uploaded_by?: string | null
          url?: string | null
        }
        Update: {
          created_at?: string
          doc_type?: string
          id?: string
          site_id?: string
          title?: string
          uploaded_by?: string | null
          url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "documents_site_id_fkey"
            columns: ["site_id"]
            isOneToOne: false
            referencedRelation: "sites"
            referencedColumns: ["id"]
          },
        ]
      }
      incidents: {
        Row: {
          alert_ids: string[]
          closed_at: string | null
          created_by: string | null
          id: string
          lead_engineer: string | null
          narrative: Json
          opened_at: string
          post_event_review: string | null
          regulator_notified_at: string | null
          severity: string
          site_id: string
          status: string
          summary: string | null
          title: string
        }
        Insert: {
          alert_ids?: string[]
          closed_at?: string | null
          created_by?: string | null
          id?: string
          lead_engineer?: string | null
          narrative?: Json
          opened_at?: string
          post_event_review?: string | null
          regulator_notified_at?: string | null
          severity?: string
          site_id: string
          status?: string
          summary?: string | null
          title: string
        }
        Update: {
          alert_ids?: string[]
          closed_at?: string | null
          created_by?: string | null
          id?: string
          lead_engineer?: string | null
          narrative?: Json
          opened_at?: string
          post_event_review?: string | null
          regulator_notified_at?: string | null
          severity?: string
          site_id?: string
          status?: string
          summary?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "incidents_site_id_fkey"
            columns: ["site_id"]
            isOneToOne: false
            referencedRelation: "sites"
            referencedColumns: ["id"]
          },
        ]
      }
      insar_readings: {
        Row: {
          coherence: number | null
          cumulative_displacement_mm: number
          id: string
          measured_at: string
          quality_flag: string
          seasonal_band_mm_yr: number | null
          seasonal_baseline_mm_yr: number | null
          site_id: string
          source: string
          velocity_mm_yr: number
        }
        Insert: {
          coherence?: number | null
          cumulative_displacement_mm?: number
          id?: string
          measured_at: string
          quality_flag?: string
          seasonal_band_mm_yr?: number | null
          seasonal_baseline_mm_yr?: number | null
          site_id: string
          source?: string
          velocity_mm_yr?: number
        }
        Update: {
          coherence?: number | null
          cumulative_displacement_mm?: number
          id?: string
          measured_at?: string
          quality_flag?: string
          seasonal_band_mm_yr?: number | null
          seasonal_baseline_mm_yr?: number | null
          site_id?: string
          source?: string
          velocity_mm_yr?: number
        }
        Relationships: [
          {
            foreignKeyName: "insar_readings_site_id_fkey"
            columns: ["site_id"]
            isOneToOne: false
            referencedRelation: "sites"
            referencedColumns: ["id"]
          },
        ]
      }
      inspections: {
        Row: {
          captured_offline: boolean
          category: string
          created_at: string
          id: string
          inspector_id: string
          inspector_name: string | null
          item: string
          latitude: number | null
          longitude: number | null
          note: string | null
          payload_signature: string | null
          photo_url: string | null
          severity: string
          site_id: string
        }
        Insert: {
          captured_offline?: boolean
          category: string
          created_at?: string
          id?: string
          inspector_id: string
          inspector_name?: string | null
          item: string
          latitude?: number | null
          longitude?: number | null
          note?: string | null
          payload_signature?: string | null
          photo_url?: string | null
          severity?: string
          site_id: string
        }
        Update: {
          captured_offline?: boolean
          category?: string
          created_at?: string
          id?: string
          inspector_id?: string
          inspector_name?: string | null
          item?: string
          latitude?: number | null
          longitude?: number | null
          note?: string | null
          payload_signature?: string | null
          photo_url?: string | null
          severity?: string
          site_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "inspections_site_id_fkey"
            columns: ["site_id"]
            isOneToOne: false
            referencedRelation: "sites"
            referencedColumns: ["id"]
          },
        ]
      }
      maintenance_tickets: {
        Row: {
          assignee: string | null
          created_at: string
          created_by: string | null
          description: string
          fault_type: string
          id: string
          priority: string
          resolution: string | null
          resolved_at: string | null
          sensor_id: string | null
          site_id: string
          status: string
        }
        Insert: {
          assignee?: string | null
          created_at?: string
          created_by?: string | null
          description: string
          fault_type?: string
          id?: string
          priority?: string
          resolution?: string | null
          resolved_at?: string | null
          sensor_id?: string | null
          site_id: string
          status?: string
        }
        Update: {
          assignee?: string | null
          created_at?: string
          created_by?: string | null
          description?: string
          fault_type?: string
          id?: string
          priority?: string
          resolution?: string | null
          resolved_at?: string | null
          sensor_id?: string | null
          site_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "maintenance_tickets_sensor_id_fkey"
            columns: ["sensor_id"]
            isOneToOne: false
            referencedRelation: "sensors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maintenance_tickets_site_id_fkey"
            columns: ["site_id"]
            isOneToOne: false
            referencedRelation: "sites"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          alert_id: string
          body: string
          channel: string
          delivery_status: string
          dispatched_at: string
          id: string
          recipient: string
          recipient_role: Database["public"]["Enums"]["app_role"] | null
          site_id: string
        }
        Insert: {
          alert_id: string
          body: string
          channel: string
          delivery_status?: string
          dispatched_at?: string
          id?: string
          recipient: string
          recipient_role?: Database["public"]["Enums"]["app_role"] | null
          site_id: string
        }
        Update: {
          alert_id?: string
          body?: string
          channel?: string
          delivery_status?: string
          dispatched_at?: string
          id?: string
          recipient?: string
          recipient_role?: Database["public"]["Enums"]["app_role"] | null
          site_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_alert_id_fkey"
            columns: ["alert_id"]
            isOneToOne: false
            referencedRelation: "alerts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_site_id_fkey"
            columns: ["site_id"]
            isOneToOne: false
            referencedRelation: "sites"
            referencedColumns: ["id"]
          },
        ]
      }
      onboarding_tasks: {
        Row: {
          completed_at: string | null
          completed_by: string | null
          id: string
          note: string | null
          site_id: string
          status: string
          step_key: string
          step_order: number
        }
        Insert: {
          completed_at?: string | null
          completed_by?: string | null
          id?: string
          note?: string | null
          site_id: string
          status?: string
          step_key: string
          step_order?: number
        }
        Update: {
          completed_at?: string | null
          completed_by?: string | null
          id?: string
          note?: string | null
          site_id?: string
          status?: string
          step_key?: string
          step_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "onboarding_tasks_site_id_fkey"
            columns: ["site_id"]
            isOneToOne: false
            referencedRelation: "sites"
            referencedColumns: ["id"]
          },
        ]
      }
      optical_images: {
        Row: {
          captured_at: string
          cloud_cover_pct: number
          id: string
          image_url: string | null
          notes: string | null
          pond_area_ha: number | null
          site_id: string
          source: string
        }
        Insert: {
          captured_at: string
          cloud_cover_pct?: number
          id?: string
          image_url?: string | null
          notes?: string | null
          pond_area_ha?: number | null
          site_id: string
          source?: string
        }
        Update: {
          captured_at?: string
          cloud_cover_pct?: number
          id?: string
          image_url?: string | null
          notes?: string | null
          pond_area_ha?: number | null
          site_id?: string
          source?: string
        }
        Relationships: [
          {
            foreignKeyName: "optical_images_site_id_fkey"
            columns: ["site_id"]
            isOneToOne: false
            referencedRelation: "sites"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          created_at: string
          id: string
          jurisdiction: string
          name: string
          org_type: Database["public"]["Enums"]["org_type"]
          subscription_tier: Database["public"]["Enums"]["sub_tier"]
        }
        Insert: {
          created_at?: string
          id?: string
          jurisdiction?: string
          name: string
          org_type?: Database["public"]["Enums"]["org_type"]
          subscription_tier?: Database["public"]["Enums"]["sub_tier"]
        }
        Update: {
          created_at?: string
          id?: string
          jurisdiction?: string
          name?: string
          org_type?: Database["public"]["Enums"]["org_type"]
          subscription_tier?: Database["public"]["Enums"]["sub_tier"]
        }
        Relationships: []
      }
      platform_status_events: {
        Row: {
          component: string
          detail: string | null
          id: string
          resolved_at: string | null
          started_at: string
          status: string
          title: string
        }
        Insert: {
          component: string
          detail?: string | null
          id?: string
          resolved_at?: string | null
          started_at?: string
          status?: string
          title: string
        }
        Update: {
          component?: string
          detail?: string | null
          id?: string
          resolved_at?: string | null
          started_at?: string
          status?: string
          title?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          email: string
          full_name: string
          id: string
          language: string
          mfa_enrolled: boolean
          on_shift: boolean
          organization_id: string | null
          phone: string | null
          supervised_shift_done: boolean
          timezone: string
        }
        Insert: {
          created_at?: string
          email?: string
          full_name?: string
          id: string
          language?: string
          mfa_enrolled?: boolean
          on_shift?: boolean
          organization_id?: string | null
          phone?: string | null
          supervised_shift_done?: boolean
          timezone?: string
        }
        Update: {
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          language?: string
          mfa_enrolled?: boolean
          on_shift?: boolean
          organization_id?: string | null
          phone?: string | null
          supervised_shift_done?: boolean
          timezone?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      rainfall_readings: {
        Row: {
          id: string
          measured_at: string
          rainfall_mm: number
          site_id: string
        }
        Insert: {
          id?: string
          measured_at: string
          rainfall_mm?: number
          site_id: string
        }
        Update: {
          id?: string
          measured_at?: string
          rainfall_mm?: number
          site_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "rainfall_readings_site_id_fkey"
            columns: ["site_id"]
            isOneToOne: false
            referencedRelation: "sites"
            referencedColumns: ["id"]
          },
        ]
      }
      satellite_passes: {
        Row: {
          id: string
          note: string | null
          pass_at: string
          quality_flag: string
          site_id: string
          source: string
        }
        Insert: {
          id?: string
          note?: string | null
          pass_at: string
          quality_flag?: string
          site_id: string
          source?: string
        }
        Update: {
          id?: string
          note?: string | null
          pass_at?: string
          quality_flag?: string
          site_id?: string
          source?: string
        }
        Relationships: [
          {
            foreignKeyName: "satellite_passes_site_id_fkey"
            columns: ["site_id"]
            isOneToOne: false
            referencedRelation: "sites"
            referencedColumns: ["id"]
          },
        ]
      }
      sensor_readings: {
        Row: {
          id: string
          measured_at: string
          sensor_id: string
          site_id: string
          value: number
        }
        Insert: {
          id?: string
          measured_at: string
          sensor_id: string
          site_id: string
          value: number
        }
        Update: {
          id?: string
          measured_at?: string
          sensor_id?: string
          site_id?: string
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: "sensor_readings_sensor_id_fkey"
            columns: ["sensor_id"]
            isOneToOne: false
            referencedRelation: "sensors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sensor_readings_site_id_fkey"
            columns: ["site_id"]
            isOneToOne: false
            referencedRelation: "sites"
            referencedColumns: ["id"]
          },
        ]
      }
      sensors: {
        Row: {
          battery_pct: number | null
          calibration_due: string | null
          device_credential_id: string | null
          hard_threshold: number | null
          id: string
          installed_at: string
          label: string
          last_seen_at: string | null
          latest_value: number | null
          sensor_type: string
          site_id: string
          status: Database["public"]["Enums"]["sensor_status"]
          unit: string
        }
        Insert: {
          battery_pct?: number | null
          calibration_due?: string | null
          device_credential_id?: string | null
          hard_threshold?: number | null
          id?: string
          installed_at?: string
          label: string
          last_seen_at?: string | null
          latest_value?: number | null
          sensor_type: string
          site_id: string
          status?: Database["public"]["Enums"]["sensor_status"]
          unit?: string
        }
        Update: {
          battery_pct?: number | null
          calibration_due?: string | null
          device_credential_id?: string | null
          hard_threshold?: number | null
          id?: string
          installed_at?: string
          label?: string
          last_seen_at?: string | null
          latest_value?: number | null
          sensor_type?: string
          site_id?: string
          status?: Database["public"]["Enums"]["sensor_status"]
          unit?: string
        }
        Relationships: [
          {
            foreignKeyName: "sensors_site_id_fkey"
            columns: ["site_id"]
            isOneToOne: false
            referencedRelation: "sites"
            referencedColumns: ["id"]
          },
        ]
      }
      shift_handovers: {
        Row: {
          acknowledged_at: string | null
          acknowledged_by: string | null
          created_at: string
          created_by: string | null
          id: string
          incoming_operator: string | null
          notes: string
          open_items: Json
          outgoing_operator: string
          shift_label: string
          watch_sites: string[]
        }
        Insert: {
          acknowledged_at?: string | null
          acknowledged_by?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          incoming_operator?: string | null
          notes: string
          open_items?: Json
          outgoing_operator: string
          shift_label?: string
          watch_sites?: string[]
        }
        Update: {
          acknowledged_at?: string | null
          acknowledged_by?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          incoming_operator?: string | null
          notes?: string
          open_items?: Json
          outgoing_operator?: string
          shift_label?: string
          watch_sites?: string[]
        }
        Relationships: []
      }
      site_assignments: {
        Row: {
          id: string
          site_id: string
          user_id: string
        }
        Insert: {
          id?: string
          site_id: string
          user_id: string
        }
        Update: {
          id?: string
          site_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "site_assignments_site_id_fkey"
            columns: ["site_id"]
            isOneToOne: false
            referencedRelation: "sites"
            referencedColumns: ["id"]
          },
        ]
      }
      site_templates: {
        Row: {
          checklist_config: Json
          created_at: string
          facility_type: Database["public"]["Enums"]["facility_type"]
          id: string
          name: string
          sensor_set: Json
          threshold_set: Json
        }
        Insert: {
          checklist_config?: Json
          created_at?: string
          facility_type?: Database["public"]["Enums"]["facility_type"]
          id?: string
          name: string
          sensor_set?: Json
          threshold_set?: Json
        }
        Update: {
          checklist_config?: Json
          created_at?: string
          facility_type?: Database["public"]["Enums"]["facility_type"]
          id?: string
          name?: string
          sensor_set?: Json
          threshold_set?: Json
        }
        Relationships: []
      }
      sites: {
        Row: {
          baseline_building: boolean
          baseline_months: number
          consequence_class: Database["public"]["Enums"]["consequence_class"]
          country: string
          created_at: string
          current_tier: Database["public"]["Enums"]["risk_tier"]
          deformation_rate_mm_yr: number
          design_doc_ref: string | null
          district: string
          eor_name: string | null
          eor_user_id: string | null
          evacuation_zone: string | null
          facility_type: Database["public"]["Enums"]["facility_type"]
          footprint: Json
          id: string
          last_pass_at: string | null
          last_review_at: string | null
          latitude: number
          longitude: number
          name: string
          next_review_due: string | null
          organization_id: string
          tier_confidence: Database["public"]["Enums"]["confidence_level"]
        }
        Insert: {
          baseline_building?: boolean
          baseline_months?: number
          consequence_class?: Database["public"]["Enums"]["consequence_class"]
          country?: string
          created_at?: string
          current_tier?: Database["public"]["Enums"]["risk_tier"]
          deformation_rate_mm_yr?: number
          design_doc_ref?: string | null
          district: string
          eor_name?: string | null
          eor_user_id?: string | null
          evacuation_zone?: string | null
          facility_type?: Database["public"]["Enums"]["facility_type"]
          footprint?: Json
          id?: string
          last_pass_at?: string | null
          last_review_at?: string | null
          latitude: number
          longitude: number
          name: string
          next_review_due?: string | null
          organization_id: string
          tier_confidence?: Database["public"]["Enums"]["confidence_level"]
        }
        Update: {
          baseline_building?: boolean
          baseline_months?: number
          consequence_class?: Database["public"]["Enums"]["consequence_class"]
          country?: string
          created_at?: string
          current_tier?: Database["public"]["Enums"]["risk_tier"]
          deformation_rate_mm_yr?: number
          design_doc_ref?: string | null
          district?: string
          eor_name?: string | null
          eor_user_id?: string | null
          evacuation_zone?: string | null
          facility_type?: Database["public"]["Enums"]["facility_type"]
          footprint?: Json
          id?: string
          last_pass_at?: string | null
          last_review_at?: string | null
          latitude?: number
          longitude?: number
          name?: string
          next_review_due?: string | null
          organization_id?: string
          tier_confidence?: Database["public"]["Enums"]["confidence_level"]
        }
        Relationships: [
          {
            foreignKeyName: "sites_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      support_tickets: {
        Row: {
          body: string
          created_at: string
          created_by: string | null
          first_response_at: string | null
          id: string
          organization_id: string | null
          requester_name: string | null
          resolution: string | null
          severity: string
          sla_due: string | null
          status: string
          subject: string
        }
        Insert: {
          body: string
          created_at?: string
          created_by?: string | null
          first_response_at?: string | null
          id?: string
          organization_id?: string | null
          requester_name?: string | null
          resolution?: string | null
          severity?: string
          sla_due?: string | null
          status?: string
          subject: string
        }
        Update: {
          body?: string
          created_at?: string
          created_by?: string | null
          first_response_at?: string | null
          id?: string
          organization_id?: string | null
          requester_name?: string | null
          resolution?: string | null
          severity?: string
          sla_due?: string | null
          status?: string
          subject?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_tickets_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      threshold_configs: {
        Row: {
          approved_by: string | null
          current_value: number
          id: string
          parameter: string
          proposed_by: string | null
          proposed_value: number | null
          site_id: string
          status: string
          updated_at: string
        }
        Insert: {
          approved_by?: string | null
          current_value: number
          id?: string
          parameter: string
          proposed_by?: string | null
          proposed_value?: number | null
          site_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          approved_by?: string | null
          current_value?: number
          id?: string
          parameter?: string
          proposed_by?: string | null
          proposed_value?: number | null
          site_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "threshold_configs_site_id_fkey"
            columns: ["site_id"]
            isOneToOne: false
            referencedRelation: "sites"
            referencedColumns: ["id"]
          },
        ]
      }
      threshold_versions: {
        Row: {
          applied_at: string | null
          approved_by: string | null
          approved_by_name: string | null
          created_at: string
          id: string
          parameter: string
          previous_value: number | null
          proposed_by: string | null
          proposed_by_name: string | null
          proposed_value: number
          rationale: string
          rolled_back_at: string | null
          simulation: Json
          site_id: string
          status: string
          threshold_id: string | null
          version: number
        }
        Insert: {
          applied_at?: string | null
          approved_by?: string | null
          approved_by_name?: string | null
          created_at?: string
          id?: string
          parameter: string
          previous_value?: number | null
          proposed_by?: string | null
          proposed_by_name?: string | null
          proposed_value: number
          rationale: string
          rolled_back_at?: string | null
          simulation?: Json
          site_id: string
          status?: string
          threshold_id?: string | null
          version?: number
        }
        Update: {
          applied_at?: string | null
          approved_by?: string | null
          approved_by_name?: string | null
          created_at?: string
          id?: string
          parameter?: string
          previous_value?: number | null
          proposed_by?: string | null
          proposed_by_name?: string | null
          proposed_value?: number
          rationale?: string
          rolled_back_at?: string | null
          simulation?: Json
          site_id?: string
          status?: string
          threshold_id?: string | null
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "threshold_versions_site_id_fkey"
            columns: ["site_id"]
            isOneToOne: false
            referencedRelation: "sites"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "threshold_versions_threshold_id_fkey"
            columns: ["threshold_id"]
            isOneToOne: false
            referencedRelation: "threshold_configs"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      can_view_site: {
        Args: { _site_id: string; _user_id: string }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_oversight: { Args: { _user_id: string }; Returns: boolean }
      user_org: { Args: { _user_id: string }; Returns: string }
    }
    Enums: {
      alert_status: "open" | "acknowledged" | "engineer_reviewed" | "resolved"
      app_role:
        | "control_room_operator"
        | "senior_engineer"
        | "regulator_liaison"
        | "site_safety_officer"
        | "field_inspector"
        | "system_administrator"
      confidence_level: "high" | "unconfirmed" | "provisional"
      consequence_class:
        | "low"
        | "significant"
        | "high"
        | "very_high"
        | "extreme"
      facility_type: "engineered_dam" | "artisanal_pile"
      org_type: "mining_company" | "regulator" | "platform"
      risk_tier: "normal" | "watch" | "alert" | "emergency"
      sensor_status: "online" | "offline" | "battery_low" | "maintenance"
      sub_tier: "remote_watch" | "site_guard" | "full_assurance"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      alert_status: ["open", "acknowledged", "engineer_reviewed", "resolved"],
      app_role: [
        "control_room_operator",
        "senior_engineer",
        "regulator_liaison",
        "site_safety_officer",
        "field_inspector",
        "system_administrator",
      ],
      confidence_level: ["high", "unconfirmed", "provisional"],
      consequence_class: ["low", "significant", "high", "very_high", "extreme"],
      facility_type: ["engineered_dam", "artisanal_pile"],
      org_type: ["mining_company", "regulator", "platform"],
      risk_tier: ["normal", "watch", "alert", "emergency"],
      sensor_status: ["online", "offline", "battery_low", "maintenance"],
      sub_tier: ["remote_watch", "site_guard", "full_assurance"],
    },
  },
} as const
