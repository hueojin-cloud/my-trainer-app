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
      attendance_logs: {
        Row: {
          created_at: string | null
          id: string
          log_date: string
          month_key: string
          user_id: string
          workout_log_id: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          log_date?: string
          month_key?: string
          user_id: string
          workout_log_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          log_date?: string
          month_key?: string
          user_id?: string
          workout_log_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "attendance_logs_workout_log_id_fkey"
            columns: ["workout_log_id"]
            isOneToOne: false
            referencedRelation: "workout_logs"
            referencedColumns: ["id"]
          },
        ]
      }
      body_compositions: {
        Row: {
          bench_press: number | null
          bmr: number | null
          body_fat: number | null
          created_at: string | null
          deadlift: number | null
          id: string
          measurement_date: string
          skeletal_muscle_mass: number | null
          squat: number | null
          user_id: string
          weight: number | null
        }
        Insert: {
          bench_press?: number | null
          bmr?: number | null
          body_fat?: number | null
          created_at?: string | null
          deadlift?: number | null
          id?: string
          measurement_date?: string
          skeletal_muscle_mass?: number | null
          squat?: number | null
          user_id: string
          weight?: number | null
        }
        Update: {
          bench_press?: number | null
          bmr?: number | null
          body_fat?: number | null
          created_at?: string | null
          deadlift?: number | null
          id?: string
          measurement_date?: string
          skeletal_muscle_mass?: number | null
          squat?: number | null
          user_id?: string
          weight?: number | null
        }
        Relationships: []
      }
      exercises: {
        Row: {
          category: string | null
          created_at: string | null
          description: string | null
          difficulty: string | null
          id: string
          media_url: string | null
          name: string
          steps: string[] | null
          target_muscle: string | null
          tips: string[] | null
        }
        Insert: {
          category?: string | null
          created_at?: string | null
          description?: string | null
          difficulty?: string | null
          id?: string
          media_url?: string | null
          name: string
          steps?: string[] | null
          target_muscle?: string | null
          tips?: string[] | null
        }
        Update: {
          category?: string | null
          created_at?: string | null
          description?: string | null
          difficulty?: string | null
          id?: string
          media_url?: string | null
          name?: string
          steps?: string[] | null
          target_muscle?: string | null
          tips?: string[] | null
        }
        Relationships: []
      }
      meal_logs: {
        Row: {
          calories: number | null
          carbs: number | null
          created_at: string | null
          fat: number | null
          food_name: string
          id: string
          log_date: string
          meal_type: string
          notes: string | null
          photo_url: string | null
          protein: number | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          calories?: number | null
          carbs?: number | null
          created_at?: string | null
          fat?: number | null
          food_name?: string
          id?: string
          log_date?: string
          meal_type: string
          notes?: string | null
          photo_url?: string | null
          protein?: number | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          calories?: number | null
          carbs?: number | null
          created_at?: string | null
          fat?: number | null
          food_name?: string
          id?: string
          log_date?: string
          meal_type?: string
          notes?: string | null
          photo_url?: string | null
          protein?: number | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      member_notifications: {
        Row: {
          created_at: string
          id: string
          is_read: boolean
          message: string
          type: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_read?: boolean
          message?: string
          type?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_read?: boolean
          message?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      menstrual_cycles: {
        Row: {
          created_at: string | null
          end_date: string | null
          id: string
          notes: string | null
          start_date: string
          user_id: string
        }
        Insert: {
          created_at?: string | null
          end_date?: string | null
          id?: string
          notes?: string | null
          start_date: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          end_date?: string | null
          id?: string
          notes?: string | null
          start_date?: string
          user_id?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          admin_user_id: string
          created_at: string
          id: string
          is_read: boolean
          member_name: string
          member_user_id: string
          message: string
          type: string
        }
        Insert: {
          admin_user_id: string
          created_at?: string
          id?: string
          is_read?: boolean
          member_name?: string
          member_user_id: string
          message?: string
          type?: string
        }
        Update: {
          admin_user_id?: string
          created_at?: string
          id?: string
          is_read?: boolean
          member_name?: string
          member_user_id?: string
          message?: string
          type?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          after_photos: Json | null
          age: number | null
          avatar: string | null
          before_photos: string[] | null
          created_at: string | null
          gender: string | null
          goal: string | null
          id: string
          join_date: string | null
          name: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          after_photos?: Json | null
          age?: number | null
          avatar?: string | null
          before_photos?: string[] | null
          created_at?: string | null
          gender?: string | null
          goal?: string | null
          id?: string
          join_date?: string | null
          name?: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          after_photos?: Json | null
          age?: number | null
          avatar?: string | null
          before_photos?: string[] | null
          created_at?: string | null
          gender?: string | null
          goal?: string | null
          id?: string
          join_date?: string | null
          name?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      ranking_prizes: {
        Row: {
          created_at: string | null
          id: string
          month_key: string
          prize_image_url: string | null
          prize_name: string
          rank_position: number
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          month_key?: string
          prize_image_url?: string | null
          prize_name?: string
          rank_position: number
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          month_key?: string
          prize_image_url?: string | null
          prize_name?: string
          rank_position?: number
          updated_at?: string | null
        }
        Relationships: []
      }
      trainer_schedules: {
        Row: {
          admin_user_id: string
          content: string
          created_at: string | null
          day_of_week: number
          id: string
          time_slot: string
          updated_at: string | null
          week_start: string
        }
        Insert: {
          admin_user_id: string
          content?: string
          created_at?: string | null
          day_of_week: number
          id?: string
          time_slot: string
          updated_at?: string | null
          week_start: string
        }
        Update: {
          admin_user_id?: string
          content?: string
          created_at?: string | null
          day_of_week?: number
          id?: string
          time_slot?: string
          updated_at?: string | null
          week_start?: string
        }
        Relationships: []
      }
      user_badges: {
        Row: {
          awarded_by: string | null
          badge_month: string
          badge_type: string
          created_at: string | null
          custom_label: string | null
          id: string
          user_id: string
        }
        Insert: {
          awarded_by?: string | null
          badge_month: string
          badge_type: string
          created_at?: string | null
          custom_label?: string | null
          id?: string
          user_id: string
        }
        Update: {
          awarded_by?: string | null
          badge_month?: string
          badge_type?: string
          created_at?: string | null
          custom_label?: string | null
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      user_levels: {
        Row: {
          character_type: string
          created_at: string | null
          id: string
          last_attendance_date: string | null
          last_calorie_reward_date: string | null
          last_character_change: string | null
          last_macro_reward_date: string | null
          last_meal_xp_date: string | null
          last_workout_xp_date: string | null
          level: number
          total_xp: number
          updated_at: string | null
          user_id: string
        }
        Insert: {
          character_type?: string
          created_at?: string | null
          id?: string
          last_attendance_date?: string | null
          last_calorie_reward_date?: string | null
          last_character_change?: string | null
          last_macro_reward_date?: string | null
          last_meal_xp_date?: string | null
          last_workout_xp_date?: string | null
          level?: number
          total_xp?: number
          updated_at?: string | null
          user_id: string
        }
        Update: {
          character_type?: string
          created_at?: string | null
          id?: string
          last_attendance_date?: string | null
          last_calorie_reward_date?: string | null
          last_character_change?: string | null
          last_macro_reward_date?: string | null
          last_meal_xp_date?: string | null
          last_workout_xp_date?: string | null
          level?: number
          total_xp?: number
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      user_settings: {
        Row: {
          created_at: string | null
          id: string
          preferences: Json | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          preferences?: Json | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          preferences?: Json | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      water_logs: {
        Row: {
          amount_ml: number
          created_at: string | null
          id: string
          log_date: string
          user_id: string
        }
        Insert: {
          amount_ml?: number
          created_at?: string | null
          id?: string
          log_date?: string
          user_id: string
        }
        Update: {
          amount_ml?: number
          created_at?: string | null
          id?: string
          log_date?: string
          user_id?: string
        }
        Relationships: []
      }
      workout_logs: {
        Row: {
          created_at: string | null
          id: string
          log_date: string
          notes: string | null
          trainer_feedback: string | null
          user_id: string
          video_url: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          log_date?: string
          notes?: string | null
          trainer_feedback?: string | null
          user_id: string
          video_url?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          log_date?: string
          notes?: string | null
          trainer_feedback?: string | null
          user_id?: string
          video_url?: string | null
        }
        Relationships: []
      }
      workout_sets: {
        Row: {
          created_at: string | null
          exercise_name: string
          id: string
          reps: number
          set_number: number
          weight: number
          workout_log_id: string
        }
        Insert: {
          created_at?: string | null
          exercise_name: string
          id?: string
          reps?: number
          set_number?: number
          weight?: number
          workout_log_id: string
        }
        Update: {
          created_at?: string | null
          exercise_name?: string
          id?: string
          reps?: number
          set_number?: number
          weight?: number
          workout_log_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workout_sets_workout_log_id_fkey"
            columns: ["workout_log_id"]
            isOneToOne: false
            referencedRelation: "workout_logs"
            referencedColumns: ["id"]
          },
        ]
      }
      xp_logs: {
        Row: {
          created_at: string | null
          id: string
          reason: string
          user_id: string
          xp_amount: number
        }
        Insert: {
          created_at?: string | null
          id?: string
          reason?: string
          user_id: string
          xp_amount: number
        }
        Update: {
          created_at?: string | null
          id?: string
          reason?: string
          user_id?: string
          xp_amount?: number
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      calculate_level: { Args: { xp: number }; Returns: number }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_female: { Args: { _user_id: string }; Returns: boolean }
      is_owner: { Args: { _user_id: string }; Returns: boolean }
    }
    Enums: {
      app_role: "admin" | "user"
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
      app_role: ["admin", "user"],
    },
  },
} as const
