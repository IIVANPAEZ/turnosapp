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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      appointments: {
        Row: {
          business_id: string
          cancel_reason: string | null
          client_action: string | null
          client_action_at: string | null
          client_action_seen_at: string | null
          client_id: string
          created_at: string
          created_by: string | null
          ends_at: string
          id: string
          manage_token: string
          member_id: string
          notes: string | null
          price: number
          price_type: Database["public"]["Enums"]["price_type"]
          rescheduled_to: string | null
          service_id: string
          service_name: string
          source: Database["public"]["Enums"]["appointment_source"]
          started_at: string | null
          starts_at: string
          status: Database["public"]["Enums"]["appointment_status"]
          status_changed_at: string
          updated_at: string
          visit_notes: string | null
        }
        ComputedFields: never
        Insert: {
          business_id: string
          cancel_reason?: string | null
          client_action?: string | null
          client_action_at?: string | null
          client_action_seen_at?: string | null
          client_id: string
          created_at?: string
          created_by?: string | null
          ends_at: string
          id?: string
          manage_token?: string
          member_id: string
          notes?: string | null
          price: number
          price_type?: Database["public"]["Enums"]["price_type"]
          rescheduled_to?: string | null
          service_id: string
          service_name: string
          source?: Database["public"]["Enums"]["appointment_source"]
          started_at?: string | null
          starts_at: string
          status?: Database["public"]["Enums"]["appointment_status"]
          status_changed_at?: string
          updated_at?: string
          visit_notes?: string | null
        }
        Update: {
          business_id?: string
          cancel_reason?: string | null
          client_action?: string | null
          client_action_at?: string | null
          client_action_seen_at?: string | null
          client_id?: string
          created_at?: string
          created_by?: string | null
          ends_at?: string
          id?: string
          manage_token?: string
          member_id?: string
          notes?: string | null
          price?: number
          price_type?: Database["public"]["Enums"]["price_type"]
          rescheduled_to?: string | null
          service_id?: string
          service_name?: string
          source?: Database["public"]["Enums"]["appointment_source"]
          started_at?: string | null
          starts_at?: string
          status?: Database["public"]["Enums"]["appointment_status"]
          status_changed_at?: string
          updated_at?: string
          visit_notes?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "appointments_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_client_fk"
            columns: ["business_id", "client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["business_id", "id"]
          },
          {
            foreignKeyName: "appointments_member_fk"
            columns: ["business_id", "member_id"]
            isOneToOne: false
            referencedRelation: "business_members"
            referencedColumns: ["business_id", "id"]
          },
          {
            foreignKeyName: "appointments_rescheduled_to_fkey"
            columns: ["rescheduled_to"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_service_fk"
            columns: ["business_id", "service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["business_id", "id"]
          },
        ]
      }
      business_members: {
        Row: {
          business_id: string
          color: string
          created_at: string
          display_name: string
          id: string
          is_active: boolean
          is_bookable: boolean
          role: Database["public"]["Enums"]["member_role"]
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          business_id: string
          color?: string
          created_at?: string
          display_name: string
          id?: string
          is_active?: boolean
          is_bookable?: boolean
          role?: Database["public"]["Enums"]["member_role"]
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          business_id?: string
          color?: string
          created_at?: string
          display_name?: string
          id?: string
          is_active?: boolean
          is_bookable?: boolean
          role?: Database["public"]["Enums"]["member_role"]
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "business_members_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      businesses: {
        Row: {
          access_until: string | null
          address: string | null
          billing: string | null
          booking_auto_confirm: boolean
          booking_enabled: boolean
          booking_link_shared_at: string | null
          booking_max_days: number
          booking_min_notice_minutes: number
          category: Database["public"]["Enums"]["business_category"]
          city: string | null
          client_change_min_hours: number
          cover_path: string | null
          created_at: string
          currency: string
          description: string | null
          facebook: string | null
          id: string
          instagram: string | null
          last_paid_at: string | null
          logo_path: string | null
          maps_url: string | null
          message_cancelled: string | null
          message_confirmation: string | null
          message_reminder: string | null
          message_rescheduled: string | null
          name: string
          phone: string | null
          plan: Database["public"]["Enums"]["business_plan"]
          plan_requested_at: string | null
          requested_billing: string | null
          requested_plan: Database["public"]["Enums"]["business_plan"] | null
          slug: string
          tiktok: string | null
          timezone: string
          updated_at: string
          whatsapp: string | null
        }
        ComputedFields: never
        Insert: {
          access_until?: string | null
          address?: string | null
          billing?: string | null
          booking_auto_confirm?: boolean
          booking_enabled?: boolean
          booking_link_shared_at?: string | null
          booking_max_days?: number
          booking_min_notice_minutes?: number
          category?: Database["public"]["Enums"]["business_category"]
          city?: string | null
          client_change_min_hours?: number
          cover_path?: string | null
          created_at?: string
          currency?: string
          description?: string | null
          facebook?: string | null
          id?: string
          instagram?: string | null
          last_paid_at?: string | null
          logo_path?: string | null
          maps_url?: string | null
          message_cancelled?: string | null
          message_confirmation?: string | null
          message_reminder?: string | null
          message_rescheduled?: string | null
          name: string
          phone?: string | null
          plan?: Database["public"]["Enums"]["business_plan"]
          plan_requested_at?: string | null
          requested_billing?: string | null
          requested_plan?: Database["public"]["Enums"]["business_plan"] | null
          slug: string
          tiktok?: string | null
          timezone?: string
          updated_at?: string
          whatsapp?: string | null
        }
        Update: {
          access_until?: string | null
          address?: string | null
          billing?: string | null
          booking_auto_confirm?: boolean
          booking_enabled?: boolean
          booking_link_shared_at?: string | null
          booking_max_days?: number
          booking_min_notice_minutes?: number
          category?: Database["public"]["Enums"]["business_category"]
          city?: string | null
          client_change_min_hours?: number
          cover_path?: string | null
          created_at?: string
          currency?: string
          description?: string | null
          facebook?: string | null
          id?: string
          instagram?: string | null
          last_paid_at?: string | null
          logo_path?: string | null
          maps_url?: string | null
          message_cancelled?: string | null
          message_confirmation?: string | null
          message_reminder?: string | null
          message_rescheduled?: string | null
          name?: string
          phone?: string | null
          plan?: Database["public"]["Enums"]["business_plan"]
          plan_requested_at?: string | null
          requested_billing?: string | null
          requested_plan?: Database["public"]["Enums"]["business_plan"] | null
          slug?: string
          tiktok?: string | null
          timezone?: string
          updated_at?: string
          whatsapp?: string | null
        }
        Relationships: []
      }
      clients: {
        Row: {
          business_id: string
          created_at: string
          full_name: string
          id: string
          notes: string | null
          phone: string | null
          phone_key: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          created_at?: string
          full_name: string
          id?: string
          notes?: string | null
          phone?: string | null
          phone_key?: never
          updated_at?: string
        }
        Update: {
          business_id?: string
          created_at?: string
          full_name?: string
          id?: string
          notes?: string | null
          phone?: string | null
          phone_key?: never
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "clients_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount: number
          appointment_id: string
          business_id: string
          client_id: string | null
          created_at: string
          created_by: string | null
          id: string
          member_id: string
          method: Database["public"]["Enums"]["payment_method"]
          note: string | null
          paid_at: string
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          appointment_id: string
          business_id: string
          client_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          member_id: string
          method: Database["public"]["Enums"]["payment_method"]
          note?: string | null
          paid_at?: string
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Update: {
          amount?: number
          appointment_id?: string
          business_id?: string
          client_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          member_id?: string
          method?: Database["public"]["Enums"]["payment_method"]
          note?: string | null
          paid_at?: string
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payments_business_id_appointment_id_fkey"
            columns: ["business_id", "appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["business_id", "id"]
          },
          {
            foreignKeyName: "payments_business_id_client_id_fkey"
            columns: ["business_id", "client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["business_id", "id"]
          },
          {
            foreignKeyName: "payments_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_business_id_member_id_fkey"
            columns: ["business_id", "member_id"]
            isOneToOne: false
            referencedRelation: "business_members"
            referencedColumns: ["business_id", "id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          full_name: string | null
          id: string
          phone: string | null
          updated_at: string
          username: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          full_name?: string | null
          id: string
          phone?: string | null
          updated_at?: string
          username?: string | null
        }
        Update: {
          created_at?: string
          full_name?: string | null
          id?: string
          phone?: string | null
          updated_at?: string
          username?: string | null
        }
        Relationships: []
      }
      services: {
        Row: {
          business_id: string
          created_at: string
          description: string | null
          duration_minutes: number
          id: string
          is_active: boolean
          name: string
          price: number
          price_type: Database["public"]["Enums"]["price_type"]
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          created_at?: string
          description?: string | null
          duration_minutes: number
          id?: string
          is_active?: boolean
          name: string
          price?: number
          price_type?: Database["public"]["Enums"]["price_type"]
          sort_order?: number
          updated_at?: string
        }
        Update: {
          business_id?: string
          created_at?: string
          description?: string | null
          duration_minutes?: number
          id?: string
          is_active?: boolean
          name?: string
          price?: number
          price_type?: Database["public"]["Enums"]["price_type"]
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "services_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      time_off: {
        Row: {
          all_day: boolean
          business_id: string
          created_at: string
          created_by: string | null
          ends_at: string
          id: string
          member_id: string | null
          reason: string | null
          starts_at: string
        }
        ComputedFields: never
        Insert: {
          all_day?: boolean
          business_id: string
          created_at?: string
          created_by?: string | null
          ends_at: string
          id?: string
          member_id?: string | null
          reason?: string | null
          starts_at: string
        }
        Update: {
          all_day?: boolean
          business_id?: string
          created_at?: string
          created_by?: string | null
          ends_at?: string
          id?: string
          member_id?: string | null
          reason?: string | null
          starts_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "time_off_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "time_off_member_fk"
            columns: ["business_id", "member_id"]
            isOneToOne: false
            referencedRelation: "business_members"
            referencedColumns: ["business_id", "id"]
          },
        ]
      }
      working_hours: {
        Row: {
          business_id: string
          created_at: string
          end_time: string
          id: string
          member_id: string
          start_time: string
          weekday: number
        }
        ComputedFields: never
        Insert: {
          business_id: string
          created_at?: string
          end_time: string
          id?: string
          member_id: string
          start_time: string
          weekday: number
        }
        Update: {
          business_id?: string
          created_at?: string
          end_time?: string
          id?: string
          member_id?: string
          start_time?: string
          weekday?: number
        }
        Relationships: [
          {
            foreignKeyName: "working_hours_member_fk"
            columns: ["business_id", "member_id"]
            isOneToOne: false
            referencedRelation: "business_members"
            referencedColumns: ["business_id", "id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      add_time_off: {
        Args: {
          p_end_date?: string
          p_end_time?: string
          p_member_id?: string
          p_reason?: string
          p_start_date: string
          p_start_time?: string
        }
        Returns: string
      }
      admin_businesses: {
        Args: Record<PropertyKey, never>
        Returns: {
          access_until: string
          appointments_30d: number
          appointments_total: number
          billing: string
          business_whatsapp: string
          created_at: string
          id: string
          last_paid_at: string
          last_seen_at: string
          name: string
          online_30d: number
          owner_email: string
          owner_name: string
          owner_phone: string
          plan: Database["public"]["Enums"]["business_plan"]
          plan_requested_at: string
          requested_billing: string
          requested_plan: Database["public"]["Enums"]["business_plan"]
          services_active: number
          slug: string
        }[]
      }
      admin_cancel_request: {
        Args: { p_business_id: string }
        Returns: undefined
      }
      admin_confirm_payment: {
        Args: { p_business_id: string; p_mode: string }
        Returns: string
      }
      admin_extend_access: {
        Args: { p_business_id: string; p_days: number }
        Returns: undefined
      }
      admin_payments: {
        Args: Record<PropertyKey, never>
        Returns: {
          amount: number
          business_id: string
          business_name: string
          can_undo: boolean
          created_at: string
          id: string
          mode: string
          plan: Database["public"]["Enums"]["business_plan"]
          slug: string
          undone_at: string
        }[]
      }
      admin_undo_payment: { Args: { p_payment_id: string }; Returns: undefined }
      admin_update_business: {
        Args: {
          p_access_until: string
          p_business_id: string
          p_plan: Database["public"]["Enums"]["business_plan"]
        }
        Returns: undefined
      }
      book_appointment: {
        Args: {
          p_date: string
          p_honeypot?: string
          p_name: string
          p_notes?: string
          p_phone: string
          p_service_id: string
          p_slug: string
          p_time: string
        }
        Returns: {
          appointment_id: string
          duration_minutes: number
          manage_token: string
          price: number
          price_type: Database["public"]["Enums"]["price_type"]
          service_name: string
          status: Database["public"]["Enums"]["appointment_status"]
        }[]
      }
      client_appointment: {
        Args: { p_token: string }
        Returns: {
          booking_enabled: boolean
          business_address: string
          business_city: string
          business_logo_path: string
          business_maps_url: string
          business_name: string
          business_slug: string
          business_whatsapp: string
          can_change: boolean
          can_confirm: boolean
          can_reschedule: boolean
          change_until: string
          client_action: string
          client_name: string
          day: string
          end_time: string
          price: number
          price_type: Database["public"]["Enums"]["price_type"]
          service_name: string
          start_time: string
          status: Database["public"]["Enums"]["appointment_status"]
          timezone: string
          token: string
          was_rescheduled: boolean
        }[]
      }
      client_cancel_appointment: {
        Args: { p_reason?: string; p_token: string }
        Returns: undefined
      }
      client_confirm_appointment: {
        Args: { p_token: string }
        Returns: undefined
      }
      client_overview: {
        Args: { p_business_id: string; p_member_id?: string }
        Returns: {
          created_at: string
          full_name: string
          id: string
          last_visit: string
          next_appointment: string
          no_shows: number
          notes: string
          phone: string
          total_paid: number
          visits: number
        }[]
      }
      client_reschedule_appointment: {
        Args: { p_date: string; p_time: string; p_token: string }
        Returns: string
      }
      client_reschedule_slots: {
        Args: { p_days?: number; p_from: string; p_token: string }
        Returns: {
          day: string
          slot: string
        }[]
      }
      create_appointment: {
        Args: {
          p_client_id: string
          p_date: string
          p_duration_minutes?: number
          p_member_id: string
          p_notes?: string
          p_service_id: string
          p_source?: Database["public"]["Enums"]["appointment_source"]
          p_status?: Database["public"]["Enums"]["appointment_status"]
          p_time: string
        }
        Returns: string
      }
      create_business: {
        Args: {
          p_category: Database["public"]["Enums"]["business_category"]
          p_city?: string
          p_name: string
          p_phone?: string
          p_slug: string
          p_whatsapp?: string
        }
        Returns: string
      }
      finish_appointment: {
        Args: {
          p_amount?: number
          p_appointment_id: string
          p_method?: Database["public"]["Enums"]["payment_method"]
        }
        Returns: undefined
      }
      is_platform_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_slug_available: { Args: { p_slug: string }; Returns: boolean }
      is_username_available: { Args: { p_username: string }; Returns: boolean }
      mark_booking_link_shared: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      monthly_appointment_count: {
        Args: { p_business_id: string }
        Returns: number
      }
      public_availability: {
        Args: {
          p_days?: number
          p_from: string
          p_service_id: string
          p_slug: string
        }
        Returns: {
          day: string
          slot: string
        }[]
      }
      public_business: {
        Args: { p_slug: string }
        Returns: {
          address: string
          booking_enabled: boolean
          booking_max_days: number
          category: Database["public"]["Enums"]["business_category"]
          city: string
          cover_path: string
          description: string
          facebook: string
          instagram: string
          logo_path: string
          maps_url: string
          name: string
          slug: string
          tiktok: string
          timezone: string
          whatsapp: string
        }[]
      }
      public_business_hours: { Args: { p_slug: string }; Returns: Json }
      public_services: {
        Args: { p_slug: string }
        Returns: {
          description: string
          duration_minutes: number
          id: string
          name: string
          price: number
          price_type: Database["public"]["Enums"]["price_type"]
        }[]
      }
      record_payment: {
        Args: {
          p_amount: number
          p_appointment_id: string
          p_method: Database["public"]["Enums"]["payment_method"]
          p_note?: string
        }
        Returns: string
      }
      request_plan: {
        Args: {
          p_billing?: string
          p_plan: Database["public"]["Enums"]["business_plan"]
        }
        Returns: undefined
      }
      reschedule_appointment: {
        Args: {
          p_appointment_id: string
          p_date: string
          p_duration_minutes?: number
          p_time: string
        }
        Returns: string
      }
      set_appointment_status: {
        Args: {
          p_appointment_id: string
          p_cancel_reason?: string
          p_status: Database["public"]["Enums"]["appointment_status"]
        }
        Returns: undefined
      }
      set_working_hours: {
        Args: { p_hours: Json; p_member_id: string }
        Returns: undefined
      }
      void_payment: {
        Args: { p_payment_id: string; p_reason?: string }
        Returns: undefined
      }
    }
    Enums: {
      appointment_source: "manual" | "online"
      appointment_status:
        | "pending"
        | "confirmed"
        | "in_progress"
        | "completed"
        | "cancelled"
        | "no_show"
      business_category:
        | "beauty"
        | "health"
        | "wellness"
        | "education"
        | "professional"
        | "pets"
        | "automotive"
        | "tattoo"
        | "other"
      business_plan: "basico" | "profesional" | "empresa"
      member_role: "owner" | "admin" | "staff"
      payment_method: "cash" | "transfer"
      price_type: "fixed" | "from"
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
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
      appointment_source: ["manual", "online"],
      appointment_status: [
        "pending",
        "confirmed",
        "in_progress",
        "completed",
        "cancelled",
        "no_show",
      ],
      business_category: [
        "beauty",
        "health",
        "wellness",
        "education",
        "professional",
        "pets",
        "automotive",
        "tattoo",
        "other",
      ],
      business_plan: ["basico", "profesional", "empresa"],
      member_role: ["owner", "admin", "staff"],
      payment_method: ["cash", "transfer"],
      price_type: ["fixed", "from"],
    },
  },
} as const
