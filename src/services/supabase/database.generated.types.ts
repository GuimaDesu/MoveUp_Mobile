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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      account_profiles: {
        Row: {
          avatar_path: string | null
          created_at: string
          display_name: string
          member_number: string | null
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          avatar_path?: string | null
          created_at?: string
          display_name: string
          member_number?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_path?: string | null
          created_at?: string
          display_name?: string
          member_number?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      account_roles: {
        Row: {
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          role: string
          user_id: string
        }
        Update: {
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "account_roles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "account_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      admin_audit_log: {
        Row: {
          action: string
          actor_id: string
          correlation_id: string
          entity_id: string | null
          entity_name: string
          id: number
          occurred_at: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id: string
          correlation_id: string
          entity_id?: string | null
          entity_name: string
          id?: never
          occurred_at?: string
        }
        Update: {
          action?: string
          actor_id?: string
          correlation_id?: string
          entity_id?: string | null
          entity_name?: string
          id?: never
          occurred_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "admin_audit_log_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "account_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      announcement_recipients: {
        Row: {
          announcement_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          announcement_id: string
          user_id: string
        }
        Update: {
          announcement_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "announcement_recipients_announcement_id_fkey"
            columns: ["announcement_id"]
            isOneToOne: false
            referencedRelation: "announcements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "announcement_recipients_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "account_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      announcements: {
        Row: {
          audience: string
          body: string
          created_at: string
          expires_at: string | null
          id: string
          image_path: string | null
          published_at: string
          title: string
        }
        ComputedFields: never
        Insert: {
          audience: string
          body: string
          created_at?: string
          expires_at?: string | null
          id?: string
          image_path?: string | null
          published_at?: string
          title: string
        }
        Update: {
          audience?: string
          body?: string
          created_at?: string
          expires_at?: string | null
          id?: string
          image_path?: string | null
          published_at?: string
          title?: string
        }
        Relationships: []
      }
      appointments: {
        Row: {
          ends_at: string
          id: string
          kind: string
          member_id: string
          professional_id: string
          starts_at: string
          status: string
        }
        ComputedFields: never
        Insert: {
          ends_at: string
          id?: string
          kind: string
          member_id: string
          professional_id: string
          starts_at: string
          status: string
        }
        Update: {
          ends_at?: string
          id?: string
          kind?: string
          member_id?: string
          professional_id?: string
          starts_at?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "appointments_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "account_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "appointments_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "account_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      attendance_visits: {
        Row: {
          entered_at: string
          exited_at: string | null
          id: string
          member_id: string
          source: string
          verified_by: string | null
        }
        ComputedFields: never
        Insert: {
          entered_at: string
          exited_at?: string | null
          id?: string
          member_id: string
          source: string
          verified_by?: string | null
        }
        Update: {
          entered_at?: string
          exited_at?: string | null
          id?: string
          member_id?: string
          source?: string
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "attendance_visits_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "account_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "attendance_visits_verified_by_fkey"
            columns: ["verified_by"]
            isOneToOne: false
            referencedRelation: "account_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      class_activities: {
        Row: {
          active: boolean
          description: string
          icon: string
          id: string
          muscles: string[]
          name: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          description?: string
          icon?: string
          id?: string
          muscles?: string[]
          name: string
        }
        Update: {
          active?: boolean
          description?: string
          icon?: string
          id?: string
          muscles?: string[]
          name?: string
        }
        Relationships: []
      }
      class_reservation_events: {
        Row: {
          actor_id: string
          id: number
          new_status: string
          occurred_at: string
          previous_status: string | null
          reservation_id: string
        }
        ComputedFields: never
        Insert: {
          actor_id: string
          id?: never
          new_status: string
          occurred_at?: string
          previous_status?: string | null
          reservation_id: string
        }
        Update: {
          actor_id?: string
          id?: never
          new_status?: string
          occurred_at?: string
          previous_status?: string | null
          reservation_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "class_reservation_events_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "account_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "class_reservation_events_reservation_id_fkey"
            columns: ["reservation_id"]
            isOneToOne: false
            referencedRelation: "class_reservations"
            referencedColumns: ["id"]
          },
        ]
      }
      class_reservations: {
        Row: {
          class_id: string
          created_at: string
          id: string
          member_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          class_id: string
          created_at?: string
          id?: string
          member_id: string
          status: string
          updated_at?: string
        }
        Update: {
          class_id?: string
          created_at?: string
          id?: string
          member_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "class_reservations_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "class_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "class_reservations_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "account_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      class_sessions: {
        Row: {
          activity_id: string
          cancellation_closes_at: string
          cancelled: boolean
          capacity: number
          confirmed_count: number
          ends_at: string
          id: string
          instructor_id: string | null
          location: string
          registration_closes_at: string
          registration_opens_at: string
          starts_at: string
        }
        ComputedFields: never
        Insert: {
          activity_id: string
          cancellation_closes_at: string
          cancelled?: boolean
          capacity: number
          confirmed_count?: number
          ends_at: string
          id?: string
          instructor_id?: string | null
          location?: string
          registration_closes_at: string
          registration_opens_at: string
          starts_at: string
        }
        Update: {
          activity_id?: string
          cancellation_closes_at?: string
          cancelled?: boolean
          capacity?: number
          confirmed_count?: number
          ends_at?: string
          id?: string
          instructor_id?: string | null
          location?: string
          registration_closes_at?: string
          registration_opens_at?: string
          starts_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "class_sessions_activity_id_fkey"
            columns: ["activity_id"]
            isOneToOne: false
            referencedRelation: "class_activities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "class_sessions_instructor_id_fkey"
            columns: ["instructor_id"]
            isOneToOne: false
            referencedRelation: "account_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      class_waitlist: {
        Row: {
          class_id: string
          created_at: string
          member_id: string
          notified_at: string | null
        }
        ComputedFields: never
        Insert: {
          class_id: string
          created_at?: string
          member_id: string
          notified_at?: string | null
        }
        Update: {
          class_id?: string
          created_at?: string
          member_id?: string
          notified_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "class_waitlist_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "class_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "class_waitlist_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "account_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      coaching_assignments: {
        Row: {
          active: boolean
          ends_at: string | null
          member_id: string
          professional_id: string
          role: string
          starts_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          ends_at?: string | null
          member_id: string
          professional_id: string
          role: string
          starts_at?: string
        }
        Update: {
          active?: boolean
          ends_at?: string | null
          member_id?: string
          professional_id?: string
          role?: string
          starts_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "coaching_assignments_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "account_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "coaching_assignments_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "account_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      conversations: {
        Row: {
          created_at: string
          id: string
          member_id: string
          professional_id: string
          role: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          member_id: string
          professional_id: string
          role: string
        }
        Update: {
          created_at?: string
          id?: string
          member_id?: string
          professional_id?: string
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversations_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "account_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "conversations_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "account_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      equipment: {
        Row: {
          active: boolean
          category_id: string | null
          id: string
          identifier: string
          instructions: string
          name: string
          qr_code: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          category_id?: string | null
          id?: string
          identifier: string
          instructions?: string
          name: string
          qr_code: string
        }
        Update: {
          active?: boolean
          category_id?: string | null
          id?: string
          identifier?: string
          instructions?: string
          name?: string
          qr_code?: string
        }
        Relationships: [
          {
            foreignKeyName: "equipment_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "equipment_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      equipment_categories: {
        Row: {
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          name: string
        }
        Update: {
          id?: string
          name?: string
        }
        Relationships: []
      }
      equipment_exercises: {
        Row: {
          equipment_id: string
          exercise_id: string
        }
        ComputedFields: never
        Insert: {
          equipment_id: string
          exercise_id: string
        }
        Update: {
          equipment_id?: string
          exercise_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "equipment_exercises_equipment_id_fkey"
            columns: ["equipment_id"]
            isOneToOne: false
            referencedRelation: "equipment"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "equipment_exercises_exercise_id_fkey"
            columns: ["exercise_id"]
            isOneToOne: false
            referencedRelation: "exercises"
            referencedColumns: ["id"]
          },
        ]
      }
      equipment_media: {
        Row: {
          alt_text: string
          equipment_id: string
          id: string
          storage_path: string
        }
        ComputedFields: never
        Insert: {
          alt_text?: string
          equipment_id: string
          id?: string
          storage_path: string
        }
        Update: {
          alt_text?: string
          equipment_id?: string
          id?: string
          storage_path?: string
        }
        Relationships: [
          {
            foreignKeyName: "equipment_media_equipment_id_fkey"
            columns: ["equipment_id"]
            isOneToOne: false
            referencedRelation: "equipment"
            referencedColumns: ["id"]
          },
        ]
      }
      exercise_categories: {
        Row: {
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          name: string
        }
        Update: {
          id?: string
          name?: string
        }
        Relationships: []
      }
      exercise_media: {
        Row: {
          alt_text: string
          exercise_id: string
          id: string
          media_type: string
          sort_order: number
          storage_path: string
        }
        ComputedFields: never
        Insert: {
          alt_text?: string
          exercise_id: string
          id?: string
          media_type: string
          sort_order?: number
          storage_path: string
        }
        Update: {
          alt_text?: string
          exercise_id?: string
          id?: string
          media_type?: string
          sort_order?: number
          storage_path?: string
        }
        Relationships: [
          {
            foreignKeyName: "exercise_media_exercise_id_fkey"
            columns: ["exercise_id"]
            isOneToOne: false
            referencedRelation: "exercises"
            referencedColumns: ["id"]
          },
        ]
      }
      exercises: {
        Row: {
          active: boolean
          category_id: string | null
          description: string
          id: string
          instructions: string[]
          muscles: string[]
          name: string
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          category_id?: string | null
          description?: string
          id?: string
          instructions?: string[]
          muscles?: string[]
          name: string
          slug: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          category_id?: string | null
          description?: string
          id?: string
          instructions?: string[]
          muscles?: string[]
          name?: string
          slug?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "exercises_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "exercise_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      message_reads: {
        Row: {
          message_id: string
          read_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          message_id: string
          read_at?: string
          user_id: string
        }
        Update: {
          message_id?: string
          read_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "message_reads_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_reads_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "account_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      messages: {
        Row: {
          attachment_path: string | null
          body: string
          conversation_id: string
          id: string
          sender_id: string
          sent_at: string
        }
        ComputedFields: never
        Insert: {
          attachment_path?: string | null
          body?: string
          conversation_id: string
          id?: string
          sender_id?: string
          sent_at?: string
        }
        Update: {
          attachment_path?: string | null
          body?: string
          conversation_id?: string
          id?: string
          sender_id?: string
          sent_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "account_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      notification_deliveries: {
        Row: {
          body: string
          category: string
          created_at: string
          hidden_at: string | null
          id: string
          read_at: string | null
          source_key: string
          target_id: string | null
          target_kind: string | null
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          category: string
          created_at?: string
          hidden_at?: string | null
          id?: string
          read_at?: string | null
          source_key: string
          target_id?: string | null
          target_kind?: string | null
          title: string
          user_id: string
        }
        Update: {
          body?: string
          category?: string
          created_at?: string
          hidden_at?: string | null
          id?: string
          read_at?: string | null
          source_key?: string
          target_id?: string | null
          target_kind?: string | null
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_deliveries_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "account_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      nutrition_notes: {
        Row: {
          body: string
          created_at: string
          id: string
          member_id: string
          professional_id: string
          visible_to_member: boolean
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          member_id: string
          professional_id?: string
          visible_to_member?: boolean
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          member_id?: string
          professional_id?: string
          visible_to_member?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "nutrition_notes_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "account_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "nutrition_notes_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "account_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      personal_plan_exercises: {
        Row: {
          created_at: string
          exercise_id: string
          id: string
          member_id: string
          plan_id: string
          position: number
          target_reps: number | null
          target_sets: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          exercise_id: string
          id?: string
          member_id: string
          plan_id: string
          position: number
          target_reps?: number | null
          target_sets?: number
        }
        Update: {
          created_at?: string
          exercise_id?: string
          id?: string
          member_id?: string
          plan_id?: string
          position?: number
          target_reps?: number | null
          target_sets?: number
        }
        Relationships: [
          {
            foreignKeyName: "personal_plan_exercises_exercise_id_fkey"
            columns: ["exercise_id"]
            isOneToOne: false
            referencedRelation: "exercises"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "personal_plan_exercises_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "account_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "personal_plan_exercises_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "training_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      prescribed_exercises: {
        Row: {
          exercise_id: string
          id: string
          plan_id: string
          position: number
          professional_notes: string
          rest_seconds: number | null
          suggested_load_kg: number | null
          target_reps: number | null
          target_sets: number
        }
        ComputedFields: never
        Insert: {
          exercise_id: string
          id?: string
          plan_id: string
          position: number
          professional_notes?: string
          rest_seconds?: number | null
          suggested_load_kg?: number | null
          target_reps?: number | null
          target_sets: number
        }
        Update: {
          exercise_id?: string
          id?: string
          plan_id?: string
          position?: number
          professional_notes?: string
          rest_seconds?: number | null
          suggested_load_kg?: number | null
          target_reps?: number | null
          target_sets?: number
        }
        Relationships: [
          {
            foreignKeyName: "prescribed_exercises_exercise_id_fkey"
            columns: ["exercise_id"]
            isOneToOne: false
            referencedRelation: "exercises"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prescribed_exercises_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "training_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      training_plans: {
        Row: {
          created_at: string
          id: string
          program_id: string
          status: string
          title: string
          training_days: number[]
          version: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          program_id: string
          status?: string
          title: string
          training_days?: number[]
          version?: number
        }
        Update: {
          created_at?: string
          id?: string
          program_id?: string
          status?: string
          title?: string
          training_days?: number[]
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "training_plans_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "training_programs"
            referencedColumns: ["id"]
          },
        ]
      }
      training_profiles: {
        Row: {
          age_years: number | null
          goals: string
          height_cm: number | null
          rest_days: number[]
          setup_complete: boolean
          training_days: number[]
          updated_at: string
          user_id: string
          weight_kg: number | null
        }
        ComputedFields: never
        Insert: {
          age_years?: number | null
          goals?: string
          height_cm?: number | null
          rest_days?: number[]
          setup_complete?: boolean
          training_days?: number[]
          updated_at?: string
          user_id: string
          weight_kg?: number | null
        }
        Update: {
          age_years?: number | null
          goals?: string
          height_cm?: number | null
          rest_days?: number[]
          setup_complete?: boolean
          training_days?: number[]
          updated_at?: string
          user_id?: string
          weight_kg?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "training_profiles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "account_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      training_programs: {
        Row: {
          created_at: string
          ends_on: string | null
          id: string
          member_id: string
          prescribed_by: string
          starts_on: string | null
          status: string
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          ends_on?: string | null
          id?: string
          member_id: string
          prescribed_by: string
          starts_on?: string | null
          status?: string
          title: string
        }
        Update: {
          created_at?: string
          ends_on?: string | null
          id?: string
          member_id?: string
          prescribed_by?: string
          starts_on?: string | null
          status?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "training_programs_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "account_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "training_programs_prescribed_by_fkey"
            columns: ["prescribed_by"]
            isOneToOne: false
            referencedRelation: "account_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      user_preferences: {
        Row: {
          home_sections: NonNullable<Json>
          notify_classes: boolean
          notify_coaching: boolean
          notify_gym: boolean
          onboarding_completed_at: string | null
          theme: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          home_sections?: NonNullable<Json>
          notify_classes?: boolean
          notify_coaching?: boolean
          notify_gym?: boolean
          onboarding_completed_at?: string | null
          theme?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          home_sections?: NonNullable<Json>
          notify_classes?: boolean
          notify_coaching?: boolean
          notify_gym?: boolean
          onboarding_completed_at?: string | null
          theme?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_preferences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "account_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      workout_exercises: {
        Row: {
          added_by_member: boolean
          exercise_id: string
          id: string
          member_id: string
          position: number
          session_id: string
          snapshot_name: string
        }
        ComputedFields: never
        Insert: {
          added_by_member?: boolean
          exercise_id: string
          id: string
          member_id: string
          position: number
          session_id: string
          snapshot_name: string
        }
        Update: {
          added_by_member?: boolean
          exercise_id?: string
          id?: string
          member_id?: string
          position?: number
          session_id?: string
          snapshot_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "workout_exercises_exercise_id_fkey"
            columns: ["exercise_id"]
            isOneToOne: false
            referencedRelation: "exercises"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workout_exercises_session_id_member_id_fkey"
            columns: ["session_id", "member_id"]
            isOneToOne: false
            referencedRelation: "workout_sessions"
            referencedColumns: ["id", "member_id"]
          },
        ]
      }
      workout_sessions: {
        Row: {
          completed_at: string | null
          created_at: string
          duration_seconds: number | null
          id: string
          member_id: string
          notes: string
          plan_id: string | null
          snapshot_title: string
          source: string
          started_at: string
          status: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          duration_seconds?: number | null
          id: string
          member_id: string
          notes?: string
          plan_id?: string | null
          snapshot_title: string
          source: string
          started_at: string
          status?: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          duration_seconds?: number | null
          id?: string
          member_id?: string
          notes?: string
          plan_id?: string | null
          snapshot_title?: string
          source?: string
          started_at?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "workout_sessions_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "account_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "workout_sessions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "training_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      workout_sets: {
        Row: {
          id: string
          load_kg: number
          member_id: string
          recorded_at: string
          repetitions: number
          session_id: string
          set_number: number
          workout_exercise_id: string
        }
        ComputedFields: never
        Insert: {
          id: string
          load_kg: number
          member_id: string
          recorded_at: string
          repetitions: number
          session_id: string
          set_number: number
          workout_exercise_id: string
        }
        Update: {
          id?: string
          load_kg?: number
          member_id?: string
          recorded_at?: string
          repetitions?: number
          session_id?: string
          set_number?: number
          workout_exercise_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workout_sets_workout_exercise_id_session_id_member_id_fkey"
            columns: ["workout_exercise_id", "session_id", "member_id"]
            isOneToOne: false
            referencedRelation: "workout_exercises"
            referencedColumns: ["id", "session_id", "member_id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      book_class: { Args: { p_class_id: string }; Returns: string }
      cancel_class: { Args: { p_class_id: string }; Returns: boolean }
      unwatch_class: { Args: { p_class_id: string }; Returns: boolean }
      watch_class: { Args: { p_class_id: string }; Returns: boolean }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
