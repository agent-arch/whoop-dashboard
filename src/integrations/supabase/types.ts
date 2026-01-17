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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      daily_nutrition: {
        Row: {
          calories: number
          created_at: string
          date: string
          id: string
          notes: string | null
          protein_grams: number
          target_calories: number | null
          target_protein_grams: number | null
          updated_at: string
          user_id: string
        }
        Insert: {
          calories?: number
          created_at?: string
          date: string
          id?: string
          notes?: string | null
          protein_grams?: number
          target_calories?: number | null
          target_protein_grams?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          calories?: number
          created_at?: string
          date?: string
          id?: string
          notes?: string | null
          protein_grams?: number
          target_calories?: number | null
          target_protein_grams?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      daily_recovery: {
        Row: {
          created_at: string
          date: string
          hrv_ms: number | null
          id: string
          recovery_score: number | null
          resting_hr: number | null
          skin_temp_celsius: number | null
          spo2_percentage: number | null
          user_id: string
        }
        Insert: {
          created_at?: string
          date: string
          hrv_ms?: number | null
          id?: string
          recovery_score?: number | null
          resting_hr?: number | null
          skin_temp_celsius?: number | null
          spo2_percentage?: number | null
          user_id: string
        }
        Update: {
          created_at?: string
          date?: string
          hrv_ms?: number | null
          id?: string
          recovery_score?: number | null
          resting_hr?: number | null
          skin_temp_celsius?: number | null
          spo2_percentage?: number | null
          user_id?: string
        }
        Relationships: []
      }
      daily_sleep: {
        Row: {
          awake_hours: number | null
          consistency_percentage: number | null
          created_at: string
          date: string
          deep_sleep_hours: number | null
          efficiency_percentage: number | null
          id: string
          light_sleep_hours: number | null
          performance_percentage: number | null
          rem_sleep_hours: number | null
          respiratory_rate: number | null
          total_hours: number | null
          user_id: string
        }
        Insert: {
          awake_hours?: number | null
          consistency_percentage?: number | null
          created_at?: string
          date: string
          deep_sleep_hours?: number | null
          efficiency_percentage?: number | null
          id?: string
          light_sleep_hours?: number | null
          performance_percentage?: number | null
          rem_sleep_hours?: number | null
          respiratory_rate?: number | null
          total_hours?: number | null
          user_id: string
        }
        Update: {
          awake_hours?: number | null
          consistency_percentage?: number | null
          created_at?: string
          date?: string
          deep_sleep_hours?: number | null
          efficiency_percentage?: number | null
          id?: string
          light_sleep_hours?: number | null
          performance_percentage?: number | null
          rem_sleep_hours?: number | null
          respiratory_rate?: number | null
          total_hours?: number | null
          user_id?: string
        }
        Relationships: []
      }
      daily_strain: {
        Row: {
          avg_heart_rate: number | null
          calories_burned: number | null
          created_at: string
          date: string
          id: string
          max_heart_rate: number | null
          strain_score: number | null
          user_id: string
        }
        Insert: {
          avg_heart_rate?: number | null
          calories_burned?: number | null
          created_at?: string
          date: string
          id?: string
          max_heart_rate?: number | null
          strain_score?: number | null
          user_id: string
        }
        Update: {
          avg_heart_rate?: number | null
          calories_burned?: number | null
          created_at?: string
          date?: string
          id?: string
          max_heart_rate?: number | null
          strain_score?: number | null
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          full_name: string
          height_m: number | null
          id: string
          max_heart_rate: number | null
          updated_at: string
          weight_kg: number | null
        }
        Insert: {
          created_at?: string
          full_name?: string
          height_m?: number | null
          id: string
          max_heart_rate?: number | null
          updated_at?: string
          weight_kg?: number | null
        }
        Update: {
          created_at?: string
          full_name?: string
          height_m?: number | null
          id?: string
          max_heart_rate?: number | null
          updated_at?: string
          weight_kg?: number | null
        }
        Relationships: []
      }
      whoop_tokens: {
        Row: {
          access_token: string
          created_at: string
          expires_at: string
          id: string
          refresh_token: string
          updated_at: string
          user_id: string
        }
        Insert: {
          access_token: string
          created_at?: string
          expires_at: string
          id?: string
          refresh_token: string
          updated_at?: string
          user_id: string
        }
        Update: {
          access_token?: string
          created_at?: string
          expires_at?: string
          id?: string
          refresh_token?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      workouts: {
        Row: {
          avg_heart_rate: number | null
          calories: number | null
          created_at: string
          date: string
          duration_minutes: number | null
          id: string
          max_heart_rate: number | null
          strain_score: number | null
          user_id: string
          workout_type: string
        }
        Insert: {
          avg_heart_rate?: number | null
          calories?: number | null
          created_at?: string
          date: string
          duration_minutes?: number | null
          id?: string
          max_heart_rate?: number | null
          strain_score?: number | null
          user_id: string
          workout_type: string
        }
        Update: {
          avg_heart_rate?: number | null
          calories?: number | null
          created_at?: string
          date?: string
          duration_minutes?: number | null
          id?: string
          max_heart_rate?: number | null
          strain_score?: number | null
          user_id?: string
          workout_type?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
