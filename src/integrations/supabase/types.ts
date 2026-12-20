export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.17";
  };
  public: {
    Tables: {
      anthropometric_measurements: {
        Row: {
          age: number | null;
          created_at: string;
          height_cm: number | null;
          id: string;
          measurement_date: string;
          p_abdominal: number | null;
          p_arm_contracted: number | null;
          p_arm_relaxed: number | null;
          p_calves: number | null;
          p_chest: number | null;
          p_hip: number | null;
          p_shoulders: number | null;
          p_thigh: number | null;
          p_waist: number | null;
          s_abdominal: number | null;
          s_axillary: number | null;
          s_biceps: number | null;
          s_calves: number | null;
          s_pectoral: number | null;
          s_quadriceps: number | null;
          s_subscapular: number | null;
          s_suprailiac: number | null;
          s_supraspinal: number | null;
          s_triceps: number | null;
          sex: Database["public"]["Enums"]["sex_type"] | null;
          updated_at: string;
          user_id: string;
          weight_kg: number | null;
        };
        ComputedFields: never;
        Insert: {
          age?: number | null;
          created_at?: string;
          height_cm?: number | null;
          id?: string;
          measurement_date?: string;
          p_abdominal?: number | null;
          p_arm_contracted?: number | null;
          p_arm_relaxed?: number | null;
          p_calves?: number | null;
          p_chest?: number | null;
          p_hip?: number | null;
          p_shoulders?: number | null;
          p_thigh?: number | null;
          p_waist?: number | null;
          s_abdominal?: number | null;
          s_axillary?: number | null;
          s_biceps?: number | null;
          s_calves?: number | null;
          s_pectoral?: number | null;
          s_quadriceps?: number | null;
          s_subscapular?: number | null;
          s_suprailiac?: number | null;
          s_supraspinal?: number | null;
          s_triceps?: number | null;
          sex?: Database["public"]["Enums"]["sex_type"] | null;
          updated_at?: string;
          user_id: string;
          weight_kg?: number | null;
        };
        Update: {
          age?: number | null;
          created_at?: string;
          height_cm?: number | null;
          id?: string;
          measurement_date?: string;
          p_abdominal?: number | null;
          p_arm_contracted?: number | null;
          p_arm_relaxed?: number | null;
          p_calves?: number | null;
          p_chest?: number | null;
          p_hip?: number | null;
          p_shoulders?: number | null;
          p_thigh?: number | null;
          p_waist?: number | null;
          s_abdominal?: number | null;
          s_axillary?: number | null;
          s_biceps?: number | null;
          s_calves?: number | null;
          s_pectoral?: number | null;
          s_quadriceps?: number | null;
          s_subscapular?: number | null;
          s_suprailiac?: number | null;
          s_supraspinal?: number | null;
          s_triceps?: number | null;
          sex?: Database["public"]["Enums"]["sex_type"] | null;
          updated_at?: string;
          user_id?: string;
          weight_kg?: number | null;
        };
        Relationships: [];
      };
      documents: {
        Row: {
          category: Database["public"]["Enums"]["document_category"];
          created_at: string;
          document_date: string;
          id: string;
          mime_type: string | null;
          nutritionist_comment: string | null;
          original_filename: string;
          patient_comment: string | null;
          size_bytes: number | null;
          storage_path: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          category: Database["public"]["Enums"]["document_category"];
          created_at?: string;
          document_date?: string;
          id?: string;
          mime_type?: string | null;
          nutritionist_comment?: string | null;
          original_filename: string;
          patient_comment?: string | null;
          size_bytes?: number | null;
          storage_path: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          category?: Database["public"]["Enums"]["document_category"];
          created_at?: string;
          document_date?: string;
          id?: string;
          mime_type?: string | null;
          nutritionist_comment?: string | null;
          original_filename?: string;
          patient_comment?: string | null;
          size_bytes?: number | null;
          storage_path?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      features: {
        Row: {
          description: string;
          is_system: boolean;
          key: string;
          name: string;
          sort_order: number;
        };
        ComputedFields: never;
        Insert: {
          description: string;
          is_system?: boolean;
          key: string;
          name: string;
          sort_order: number;
        };
        Update: {
          description?: string;
          is_system?: boolean;
          key?: string;
          name?: string;
          sort_order?: number;
        };
        Relationships: [];
      };
      goals: {
        Row: {
          description: string;
          key: string;
          name: string;
          sort_order: number;
        };
        ComputedFields: never;
        Insert: {
          description?: string;
          key?: string;
          name: string;
          sort_order?: number;
        };
        Update: {
          description?: string;
          key?: string;
          name?: string;
          sort_order?: number;
        };
        Relationships: [];
      };
      material_categories: {
        Row: {
          created_at: string;
          created_by: string;
          id: string;
          name: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by: string;
          id?: string;
          name: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          created_by?: string;
          id?: string;
          name?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      measurement_references: {
        Row: {
          created_at: string;
          field_key: string;
          id: string;
          mime_type: string | null;
          original_filename: string;
          size_bytes: number | null;
          storage_path: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          field_key: string;
          id?: string;
          mime_type?: string | null;
          original_filename: string;
          size_bytes?: number | null;
          storage_path: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          field_key?: string;
          id?: string;
          mime_type?: string | null;
          original_filename?: string;
          size_bytes?: number | null;
          storage_path?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      module_labels: {
        Row: {
          created_at: string;
          description: string | null;
          module_id: string;
          title: string;
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          description?: string | null;
          module_id: string;
          title: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          created_at?: string;
          description?: string | null;
          module_id?: string;
          title?: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [];
      };
      monthly_surveys: {
        Row: {
          answers: NonNullable<Json>;
          completed_at: string | null;
          created_at: string;
          id: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          answers?: NonNullable<Json>;
          completed_at?: string | null;
          created_at?: string;
          id?: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          answers?: NonNullable<Json>;
          completed_at?: string | null;
          created_at?: string;
          id?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      notifications: {
        Row: {
          body: string | null;
          created_at: string;
          id: string;
          link: string | null;
          read_at: string | null;
          title: string;
          type: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          body?: string | null;
          created_at?: string;
          id?: string;
          link?: string | null;
          read_at?: string | null;
          title: string;
          type: string;
          user_id: string;
        };
        Update: {
          body?: string | null;
          created_at?: string;
          id?: string;
          link?: string | null;
          read_at?: string | null;
          title?: string;
          type?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      nutri_photos: {
        Row: {
          caption: string | null;
          created_at: string;
          created_by: string | null;
          id: string;
          section: string;
          sort_order: number;
          storage_path: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          caption?: string | null;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          section?: string;
          sort_order?: number;
          storage_path: string;
          updated_at?: string;
        };
        Update: {
          caption?: string | null;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          section?: string;
          sort_order?: number;
          storage_path?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      nutri_profile: {
        Row: {
          academic_items: NonNullable<Json>;
          academic_title: string;
          athletes_items: NonNullable<Json>;
          athletes_title: string;
          created_at: string;
          cta_label: string;
          id: string;
          is_visible: boolean;
          message_body: string | null;
          message_title: string;
          name: string;
          panel_title: string;
          personal_body: string | null;
          personal_items: NonNullable<Json>;
          personal_title: string;
          photo_path: string | null;
          professional_items: NonNullable<Json>;
          professional_title: string;
          role_title: string;
          section_order: NonNullable<Json>;
          updated_at: string;
          updated_by: string | null;
          who_body: string | null;
          who_title: string;
          why_body: string | null;
          why_title: string;
        };
        ComputedFields: never;
        Insert: {
          academic_items?: NonNullable<Json>;
          academic_title?: string;
          athletes_items?: NonNullable<Json>;
          athletes_title?: string;
          created_at?: string;
          cta_label?: string;
          id?: string;
          is_visible?: boolean;
          message_body?: string | null;
          message_title?: string;
          name?: string;
          panel_title?: string;
          personal_body?: string | null;
          personal_items?: NonNullable<Json>;
          personal_title?: string;
          photo_path?: string | null;
          professional_items?: NonNullable<Json>;
          professional_title?: string;
          role_title?: string;
          section_order?: NonNullable<Json>;
          updated_at?: string;
          updated_by?: string | null;
          who_body?: string | null;
          who_title?: string;
          why_body?: string | null;
          why_title?: string;
        };
        Update: {
          academic_items?: NonNullable<Json>;
          academic_title?: string;
          athletes_items?: NonNullable<Json>;
          athletes_title?: string;
          created_at?: string;
          cta_label?: string;
          id?: string;
          is_visible?: boolean;
          message_body?: string | null;
          message_title?: string;
          name?: string;
          panel_title?: string;
          personal_body?: string | null;
          personal_items?: NonNullable<Json>;
          personal_title?: string;
          photo_path?: string | null;
          professional_items?: NonNullable<Json>;
          professional_title?: string;
          role_title?: string;
          section_order?: NonNullable<Json>;
          updated_at?: string;
          updated_by?: string | null;
          who_body?: string | null;
          who_title?: string;
          why_body?: string | null;
          why_title?: string;
        };
        Relationships: [];
      };
      nutrition_plans: {
        Row: {
          created_at: string;
          id: string;
          original_filename: string;
          size_bytes: number | null;
          storage_path: string;
          updated_at: string;
          uploaded_by: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          original_filename: string;
          size_bytes?: number | null;
          storage_path: string;
          updated_at?: string;
          uploaded_by?: string | null;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          original_filename?: string;
          size_bytes?: number | null;
          storage_path?: string;
          updated_at?: string;
          uploaded_by?: string | null;
          user_id?: string;
        };
        Relationships: [];
      };
      patient_goal_history: {
        Row: {
          changed_at: string;
          changed_by: string | null;
          goal: string | null;
          id: number;
          patient_id: string;
        };
        ComputedFields: never;
        Insert: {
          changed_at?: string;
          changed_by?: string | null;
          goal?: string | null;
          id?: never;
          patient_id: string;
        };
        Update: {
          changed_at?: string;
          changed_by?: string | null;
          goal?: string | null;
          id?: never;
          patient_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "patient_goal_history_changed_by_fkey";
            columns: ["changed_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "patient_goal_history_goal_fkey";
            columns: ["goal"];
            isOneToOne: false;
            referencedRelation: "goals";
            referencedColumns: ["key"];
          },
          {
            foreignKeyName: "patient_goal_history_patient_id_fkey";
            columns: ["patient_id"];
            isOneToOne: false;
            referencedRelation: "patients";
            referencedColumns: ["id"];
          },
        ];
      };
      patients: {
        Row: {
          birth_date: string | null;
          created_at: string;
          goal: string | null;
          height_cm: number | null;
          id: string;
          next_consultation_date: string | null;
          program_end_date: string | null;
          program_start_date: string | null;
          sport: string | null;
          updated_at: string;
          weight_kg: number | null;
        };
        ComputedFields: never;
        Insert: {
          birth_date?: string | null;
          created_at?: string;
          goal?: string | null;
          height_cm?: number | null;
          id: string;
          next_consultation_date?: string | null;
          program_end_date?: string | null;
          program_start_date?: string | null;
          sport?: string | null;
          updated_at?: string;
          weight_kg?: number | null;
        };
        Update: {
          birth_date?: string | null;
          created_at?: string;
          goal?: string | null;
          height_cm?: number | null;
          id?: string;
          next_consultation_date?: string | null;
          program_end_date?: string | null;
          program_start_date?: string | null;
          sport?: string | null;
          updated_at?: string;
          weight_kg?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "patients_goal_fkey";
            columns: ["goal"];
            isOneToOne: false;
            referencedRelation: "goals";
            referencedColumns: ["key"];
          },
          {
            foreignKeyName: "patients_id_fkey";
            columns: ["id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "patients_sport_fkey";
            columns: ["sport"];
            isOneToOne: false;
            referencedRelation: "sports";
            referencedColumns: ["key"];
          },
        ];
      };
      permissions: {
        Row: {
          action: string;
          description: string;
          feature: string;
          key: string;
          name: string;
          sort_order: number;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          description: string;
          feature: string;
          key: string;
          name: string;
          sort_order: number;
        };
        Update: {
          action?: string;
          description?: string;
          feature?: string;
          key?: string;
          name?: string;
          sort_order?: number;
        };
        Relationships: [
          {
            foreignKeyName: "permissions_feature_fkey";
            columns: ["feature"];
            isOneToOne: false;
            referencedRelation: "features";
            referencedColumns: ["key"];
          },
        ];
      };
      photo_reference: {
        Row: {
          created_at: string;
          id: string;
          mime_type: string | null;
          original_filename: string;
          size_bytes: number | null;
          storage_path: string;
          title: string | null;
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          mime_type?: string | null;
          original_filename: string;
          size_bytes?: number | null;
          storage_path: string;
          title?: string | null;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          created_at?: string;
          id?: string;
          mime_type?: string | null;
          original_filename?: string;
          size_bytes?: number | null;
          storage_path?: string;
          title?: string | null;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [];
      };
      photo_sessions: {
        Row: {
          created_at: string;
          id: string;
          session_date: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          session_date?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          session_date?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      photos: {
        Row: {
          angle: Database["public"]["Enums"]["photo_angle"];
          created_at: string;
          id: string;
          nutritionist_comment: string | null;
          patient_comment: string | null;
          session_id: string;
          storage_path: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          angle: Database["public"]["Enums"]["photo_angle"];
          created_at?: string;
          id?: string;
          nutritionist_comment?: string | null;
          patient_comment?: string | null;
          session_id: string;
          storage_path: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          angle?: Database["public"]["Enums"]["photo_angle"];
          created_at?: string;
          id?: string;
          nutritionist_comment?: string | null;
          patient_comment?: string | null;
          session_id?: string;
          storage_path?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "photos_session_id_fkey";
            columns: ["session_id"];
            isOneToOne: false;
            referencedRelation: "photo_sessions";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          avatar_url: string | null;
          created_at: string;
          email: string | null;
          full_name: string | null;
          id: string;
          status: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          avatar_url?: string | null;
          created_at?: string;
          email?: string | null;
          full_name?: string | null;
          id: string;
          status?: string;
          updated_at?: string;
        };
        Update: {
          avatar_url?: string | null;
          created_at?: string;
          email?: string | null;
          full_name?: string | null;
          id?: string;
          status?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "profiles_status_fkey";
            columns: ["status"];
            isOneToOne: false;
            referencedRelation: "user_statuses";
            referencedColumns: ["key"];
          },
        ];
      };
      program_resources: {
        Row: {
          category: string;
          created_at: string;
          description: string | null;
          external_url: string | null;
          id: string;
          material_category_id: string | null;
          mime_type: string | null;
          original_filename: string | null;
          resource_type: string;
          size_bytes: number | null;
          storage_path: string | null;
          title: string;
          updated_at: string;
          uploaded_by: string;
        };
        ComputedFields: never;
        Insert: {
          category: string;
          created_at?: string;
          description?: string | null;
          external_url?: string | null;
          id?: string;
          material_category_id?: string | null;
          mime_type?: string | null;
          original_filename?: string | null;
          resource_type?: string;
          size_bytes?: number | null;
          storage_path?: string | null;
          title: string;
          updated_at?: string;
          uploaded_by: string;
        };
        Update: {
          category?: string;
          created_at?: string;
          description?: string | null;
          external_url?: string | null;
          id?: string;
          material_category_id?: string | null;
          mime_type?: string | null;
          original_filename?: string | null;
          resource_type?: string;
          size_bytes?: number | null;
          storage_path?: string | null;
          title?: string;
          updated_at?: string;
          uploaded_by?: string;
        };
        Relationships: [
          {
            foreignKeyName: "program_resources_material_category_id_fkey";
            columns: ["material_category_id"];
            isOneToOne: false;
            referencedRelation: "material_categories";
            referencedColumns: ["id"];
          },
        ];
      };
      role_permissions: {
        Row: {
          permission: string;
          role: string;
        };
        ComputedFields: never;
        Insert: {
          permission: string;
          role: string;
        };
        Update: {
          permission?: string;
          role?: string;
        };
        Relationships: [
          {
            foreignKeyName: "role_permissions_permission_fkey";
            columns: ["permission"];
            isOneToOne: false;
            referencedRelation: "permissions";
            referencedColumns: ["key"];
          },
          {
            foreignKeyName: "role_permissions_role_fkey";
            columns: ["role"];
            isOneToOne: false;
            referencedRelation: "roles";
            referencedColumns: ["key"];
          },
        ];
      };
      roles: {
        Row: {
          created_at: string;
          description: string | null;
          is_system: boolean;
          key: string;
          name: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          description?: string | null;
          is_system?: boolean;
          key: string;
          name: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          description?: string | null;
          is_system?: boolean;
          key?: string;
          name?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      social_video_categories: {
        Row: {
          created_at: string;
          created_by: string;
          id: string;
          name: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by: string;
          id?: string;
          name: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          created_by?: string;
          id?: string;
          name?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      social_videos: {
        Row: {
          category_id: string;
          created_at: string;
          created_by: string;
          id: string;
          platform: string;
          title: string;
          updated_at: string;
          url: string;
        };
        ComputedFields: never;
        Insert: {
          category_id: string;
          created_at?: string;
          created_by: string;
          id?: string;
          platform: string;
          title: string;
          updated_at?: string;
          url: string;
        };
        Update: {
          category_id?: string;
          created_at?: string;
          created_by?: string;
          id?: string;
          platform?: string;
          title?: string;
          updated_at?: string;
          url?: string;
        };
        Relationships: [
          {
            foreignKeyName: "social_videos_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "social_video_categories";
            referencedColumns: ["id"];
          },
        ];
      };
      sports: {
        Row: {
          created_at: string;
          description: string;
          key: string;
          name: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          description?: string;
          key?: string;
          name: string;
        };
        Update: {
          created_at?: string;
          description?: string;
          key?: string;
          name?: string;
        };
        Relationships: [];
      };
      training_days: {
        Row: {
          created_at: string;
          day_number: number;
          day_type: Database["public"]["Enums"]["training_day_type"];
          id: string;
          plan_id: string;
          title: string | null;
          updated_at: string;
          week_number: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          day_number: number;
          day_type?: Database["public"]["Enums"]["training_day_type"];
          id?: string;
          plan_id: string;
          title?: string | null;
          updated_at?: string;
          week_number: number;
        };
        Update: {
          created_at?: string;
          day_number?: number;
          day_type?: Database["public"]["Enums"]["training_day_type"];
          id?: string;
          plan_id?: string;
          title?: string | null;
          updated_at?: string;
          week_number?: number;
        };
        Relationships: [
          {
            foreignKeyName: "training_days_plan_id_fkey";
            columns: ["plan_id"];
            isOneToOne: false;
            referencedRelation: "training_plans";
            referencedColumns: ["id"];
          },
        ];
      };
      training_exercises: {
        Row: {
          comment: string | null;
          completed_at: string | null;
          created_at: string;
          day_id: string;
          exercise_name: string;
          id: string;
          muscle_group: string | null;
          order_num: number;
          patient_comment: string | null;
          programmed_reps: string | null;
          programmed_sets: number;
          rest_seconds: number | null;
          updated_at: string;
          video_url: string | null;
          warmup_sets: number;
        };
        ComputedFields: never;
        Insert: {
          comment?: string | null;
          completed_at?: string | null;
          created_at?: string;
          day_id: string;
          exercise_name?: string;
          id?: string;
          muscle_group?: string | null;
          order_num?: number;
          patient_comment?: string | null;
          programmed_reps?: string | null;
          programmed_sets?: number;
          rest_seconds?: number | null;
          updated_at?: string;
          video_url?: string | null;
          warmup_sets?: number;
        };
        Update: {
          comment?: string | null;
          completed_at?: string | null;
          created_at?: string;
          day_id?: string;
          exercise_name?: string;
          id?: string;
          muscle_group?: string | null;
          order_num?: number;
          patient_comment?: string | null;
          programmed_reps?: string | null;
          programmed_sets?: number;
          rest_seconds?: number | null;
          updated_at?: string;
          video_url?: string | null;
          warmup_sets?: number;
        };
        Relationships: [
          {
            foreignKeyName: "training_exercises_day_id_fkey";
            columns: ["day_id"];
            isOneToOne: false;
            referencedRelation: "training_days";
            referencedColumns: ["id"];
          },
        ];
      };
      training_plans: {
        Row: {
          created_at: string;
          created_by: string | null;
          current_week: number;
          days_per_week: number;
          id: string;
          objective: string | null;
          start_date: string;
          title: string;
          updated_at: string;
          user_id: string;
          weeks_count: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string | null;
          current_week?: number;
          days_per_week?: number;
          id?: string;
          objective?: string | null;
          start_date?: string;
          title?: string;
          updated_at?: string;
          user_id: string;
          weeks_count?: number;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          current_week?: number;
          days_per_week?: number;
          id?: string;
          objective?: string | null;
          start_date?: string;
          title?: string;
          updated_at?: string;
          user_id?: string;
          weeks_count?: number;
        };
        Relationships: [];
      };
      training_session_history: {
        Row: {
          completed_at: string;
          created_at: string;
          day_id: string | null;
          day_number: number;
          day_type: string | null;
          exercises: NonNullable<Json>;
          id: string;
          plan_id: string;
          total_load: number;
          user_id: string;
          week_number: number;
        };
        ComputedFields: never;
        Insert: {
          completed_at?: string;
          created_at?: string;
          day_id?: string | null;
          day_number: number;
          day_type?: string | null;
          exercises?: NonNullable<Json>;
          id?: string;
          plan_id: string;
          total_load?: number;
          user_id: string;
          week_number: number;
        };
        Update: {
          completed_at?: string;
          created_at?: string;
          day_id?: string | null;
          day_number?: number;
          day_type?: string | null;
          exercises?: NonNullable<Json>;
          id?: string;
          plan_id?: string;
          total_load?: number;
          user_id?: string;
          week_number?: number;
        };
        Relationships: [
          {
            foreignKeyName: "training_session_history_day_id_fkey";
            columns: ["day_id"];
            isOneToOne: false;
            referencedRelation: "training_days";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "training_session_history_plan_id_fkey";
            columns: ["plan_id"];
            isOneToOne: false;
            referencedRelation: "training_plans";
            referencedColumns: ["id"];
          },
        ];
      };
      training_sets: {
        Row: {
          created_at: string;
          exercise_id: string;
          id: string;
          reps: number | null;
          rir: string | null;
          set_number: number;
          updated_at: string;
          weight: number | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          exercise_id: string;
          id?: string;
          reps?: number | null;
          rir?: string | null;
          set_number: number;
          updated_at?: string;
          weight?: number | null;
        };
        Update: {
          created_at?: string;
          exercise_id?: string;
          id?: string;
          reps?: number | null;
          rir?: string | null;
          set_number?: number;
          updated_at?: string;
          weight?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "training_sets_exercise_id_fkey";
            columns: ["exercise_id"];
            isOneToOne: false;
            referencedRelation: "training_exercises";
            referencedColumns: ["id"];
          },
        ];
      };
      user_roles: {
        Row: {
          created_at: string;
          id: string;
          role: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          role: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          role?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "user_roles_role_fkey";
            columns: ["role"];
            isOneToOne: false;
            referencedRelation: "roles";
            referencedColumns: ["key"];
          },
        ];
      };
      user_statuses: {
        Row: {
          allows_access: boolean;
          description: string;
          key: string;
          name: string;
          sort_order: number;
        };
        ComputedFields: never;
        Insert: {
          allows_access: boolean;
          description: string;
          key: string;
          name: string;
          sort_order: number;
        };
        Update: {
          allows_access?: boolean;
          description?: string;
          key?: string;
          name?: string;
          sort_order?: number;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      catalog_key_base: { Args: { _name: string }; Returns: string };
      create_feature: {
        Args: {
          _actions: string[];
          _description: string;
          _key: string;
          _name: string;
        };
        Returns: undefined;
      };
      has_permission: {
        Args: { _permission: string; _user_id: string };
        Returns: boolean;
      };
      has_role: { Args: { _role: string; _user_id: string }; Returns: boolean };
      is_patient: { Args: { _user_id: string }; Returns: boolean };
      my_permissions: { Args: Record<PropertyKey, never>; Returns: string[] };
      send_daily_reminder: {
        Args: { _body: string; _title: string };
        Returns: undefined;
      };
      set_feature_actions: {
        Args: { _actions: string[]; _key: string; _name: string };
        Returns: undefined;
      };
      update_feature: {
        Args: {
          _actions: string[];
          _description: string;
          _key: string;
          _name: string;
        };
        Returns: undefined;
      };
    };
    Enums: {
      document_category:
        | "examenes_laboratorio"
        | "examen_bioimpedancia"
        | "ficha_nutricional"
        | "tratamiento_medico_actual";
      photo_angle: "frontal" | "posterior" | "perfil_izquierdo" | "perfil_derecho";
      sex_type: "hombre" | "mujer";
      training_day_type:
        "push_day" | "pull_day" | "full_leg" | "full_torso" | "full_gluteo" | "custom";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      document_category: [
        "examenes_laboratorio",
        "examen_bioimpedancia",
        "ficha_nutricional",
        "tratamiento_medico_actual",
      ],
      photo_angle: ["frontal", "posterior", "perfil_izquierdo", "perfil_derecho"],
      sex_type: ["hombre", "mujer"],
      training_day_type: [
        "push_day",
        "pull_day",
        "full_leg",
        "full_torso",
        "full_gluteo",
        "custom",
      ],
    },
  },
} as const;
