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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      assessment_answer_keys: {
        Row: {
          correct_answer: string | null
          explanation: string | null
          question_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          correct_answer?: string | null
          explanation?: string | null
          question_id: string
          updated_at?: string
        }
        Update: {
          correct_answer?: string | null
          explanation?: string | null
          question_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "assessment_answer_keys_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: true
            referencedRelation: "assessment_questions"
            referencedColumns: ["id"]
          },
        ]
      }
      assessment_attempts: {
        Row: {
          answers: NonNullable<Json>
          assessment_id: string
          attempt_number: number
          feedback: string | null
          graded_at: string | null
          graded_by: string | null
          id: string
          score: number | null
          status: string
          submitted_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          answers?: NonNullable<Json>
          assessment_id: string
          attempt_number: number
          feedback?: string | null
          graded_at?: string | null
          graded_by?: string | null
          id?: string
          score?: number | null
          status?: string
          submitted_at?: string
          user_id: string
        }
        Update: {
          answers?: NonNullable<Json>
          assessment_id?: string
          attempt_number?: number
          feedback?: string | null
          graded_at?: string | null
          graded_by?: string | null
          id?: string
          score?: number | null
          status?: string
          submitted_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "assessment_attempts_assessment_id_fkey"
            columns: ["assessment_id"]
            isOneToOne: false
            referencedRelation: "assessments"
            referencedColumns: ["id"]
          },
        ]
      }
      assessment_questions: {
        Row: {
          assessment_id: string
          created_at: string
          id: string
          options: NonNullable<Json>
          order_number: number
          points: number
          prompt: string
          question_type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assessment_id: string
          created_at?: string
          id?: string
          options?: NonNullable<Json>
          order_number?: number
          points?: number
          prompt: string
          question_type: string
          updated_at?: string
        }
        Update: {
          assessment_id?: string
          created_at?: string
          id?: string
          options?: NonNullable<Json>
          order_number?: number
          points?: number
          prompt?: string
          question_type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "assessment_questions_assessment_id_fkey"
            columns: ["assessment_id"]
            isOneToOne: false
            referencedRelation: "assessments"
            referencedColumns: ["id"]
          },
        ]
      }
      assessments: {
        Row: {
          assessment_type: string
          attempts_allowed: number
          course_id: string
          created_at: string
          created_by: string
          description: string | null
          id: string
          lesson_id: string | null
          module_id: string | null
          passing_score: number
          published_at: string | null
          published_by: string | null
          review_notes: string | null
          template_storage_path: string | null
          template_original_filename: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assessment_type: string
          attempts_allowed?: number
          course_id: string
          created_at?: string
          created_by: string
          description?: string | null
          id?: string
          lesson_id?: string | null
          module_id?: string | null
          passing_score?: number
          published_at?: string | null
          published_by?: string | null
          review_notes?: string | null
          template_storage_path?: string | null
          template_original_filename?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          assessment_type?: string
          attempts_allowed?: number
          course_id?: string
          created_at?: string
          created_by?: string
          description?: string | null
          id?: string
          lesson_id?: string | null
          module_id?: string | null
          passing_score?: number
          published_at?: string | null
          published_by?: string | null
          review_notes?: string | null
          template_storage_path?: string | null
          template_original_filename?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "assessments_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assessments_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assessments_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "course_modules"
            referencedColumns: ["id"]
          },
        ]
      }
      course_certificates: {
        Row: {
          certificate_code: string
          course_id: string
          course_title: string
          enrollment_id: string
          holder_name: string
          id: string
          issued_at: string
          issued_by: string | null
          metadata: NonNullable<Json>
          revocation_reason: string | null
          revoked_at: string | null
          revoked_by: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          certificate_code: string
          course_id: string
          course_title: string
          enrollment_id: string
          holder_name: string
          id?: string
          issued_at?: string
          issued_by?: string | null
          metadata?: NonNullable<Json>
          revocation_reason?: string | null
          revoked_at?: string | null
          revoked_by?: string | null
          status?: string
          user_id: string
        }
        Update: {
          certificate_code?: string
          course_id?: string
          course_title?: string
          enrollment_id?: string
          holder_name?: string
          id?: string
          issued_at?: string
          issued_by?: string | null
          metadata?: NonNullable<Json>
          revocation_reason?: string | null
          revoked_at?: string | null
          revoked_by?: string | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_certificates_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "course_certificates_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: true
            referencedRelation: "enrollments"
            referencedColumns: ["id"]
          },
        ]
      }
      course_authoring_context: {
        Row: { course_id: string; shared_context: string; updated_by: string; updated_at: string }
        Insert: { course_id: string; shared_context?: string; updated_by: string; updated_at?: string }
        Update: { course_id?: string; shared_context?: string; updated_by?: string; updated_at?: string }
        Relationships: [
          { foreignKeyName: "course_authoring_context_course_id_fkey"; columns: ["course_id"]; isOneToOne: true; referencedRelation: "courses"; referencedColumns: ["id"] },
          { foreignKeyName: "course_authoring_context_updated_by_fkey"; columns: ["updated_by"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["id"] }
        ]
        ComputedFields: never
      }
      course_edit_locks: {
        Row: { course_id: string; editor_id: string; acquired_at: string; last_heartbeat_at: string; expires_at: string }
        Insert: { course_id: string; editor_id: string; acquired_at?: string; last_heartbeat_at?: string; expires_at?: string }
        Update: { course_id?: string; editor_id?: string; acquired_at?: string; last_heartbeat_at?: string; expires_at?: string }
        Relationships: [
          { foreignKeyName: "course_edit_locks_course_id_fkey"; columns: ["course_id"]; isOneToOne: true; referencedRelation: "courses"; referencedColumns: ["id"] },
          { foreignKeyName: "course_edit_locks_editor_id_fkey"; columns: ["editor_id"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["id"] }
        ]
        ComputedFields: never
      }
      course_modules: {
        Row: {
          course_id: string
          created_at: string
          description: string | null
          id: string
          order_number: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          course_id: string
          created_at?: string
          description?: string | null
          id?: string
          order_number: number
          title: string
          updated_at?: string
        }
        Update: {
          course_id?: string
          created_at?: string
          description?: string | null
          id?: string
          order_number?: number
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_modules_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      courses: {
        Row: {
          category: string | null
          course_code: string | null
          duration_value: number | null
          duration_unit: string
          created_at: string | null
          currency: string
          description: string | null
          duration_hours: number | null
          id: string
          image: string | null
          instructor_id: string | null
          learning_objectives: NonNullable<Json>
          level: string | null
          price: number
          published_at: string | null
          published_by: string | null
          review_notes: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          course_code?: string | null
          duration_value?: number | null
          duration_unit?: string
          created_at?: string | null
          currency?: string
          description?: string | null
          duration_hours?: number | null
          id?: string
          image?: string | null
          instructor_id?: string | null
          learning_objectives?: NonNullable<Json>
          level?: string | null
          price?: number
          published_at?: string | null
          published_by?: string | null
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          course_code?: string | null
          duration_value?: number | null
          duration_unit?: string
          category?: string | null
          created_at?: string | null
          currency?: string
          description?: string | null
          duration_hours?: number | null
          id?: string
          image?: string | null
          instructor_id?: string | null
          learning_objectives?: NonNullable<Json>
          level?: string | null
          price?: number
          published_at?: string | null
          published_by?: string | null
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "courses_instructor_id_profiles_fkey"
            columns: ["instructor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      enrollments: {
        Row: {
          course_id: string
          created_at: string | null
          id: string
          progress: number
          status: string
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          course_id: string
          created_at?: string | null
          id?: string
          progress?: number
          status?: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          course_id?: string
          created_at?: string | null
          id?: string
          progress?: number
          status?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "enrollments_course_id_courses_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      grader_authorizations: {
        Row: {
          id: string
          user_id: string
          course_id: string
          status: string
          approved_by: string
          approved_at: string | null
          revoked_at: string | null
          created_at: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          user_id: string
          course_id: string
          status?: string
          approved_by: string
          approved_at?: string | null
          revoked_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          course_id?: string
          status?: string
          approved_by?: string
          approved_at?: string | null
          revoked_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "grader_authorizations_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "grader_authorizations_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "grader_authorizations_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      project_submissions: {
        Row: {
          id: string
          assessment_id: string
          user_id: string
          enrollment_id: string
          attempt_number: number
          storage_path: string
          original_filename: string
          mime_type: string
          file_size_bytes: number
          status: string
          ai_score: number | null
          ai_feedback: string | null
          ai_criteria_scores: NonNullable<Json>
          ai_confidence: number | null
          ai_model: string | null
          review_required: boolean
          final_score: number | null
          final_feedback: string | null
          reviewed_by: string | null
          reviewed_at: string | null
          submitted_at: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          assessment_id: string
          user_id: string
          enrollment_id: string
          attempt_number: number
          storage_path: string
          original_filename: string
          mime_type?: string
          file_size_bytes: number
          status?: string
          ai_score?: number | null
          ai_feedback?: string | null
          ai_criteria_scores?: NonNullable<Json>
          ai_confidence?: number | null
          ai_model?: string | null
          review_required?: boolean
          final_score?: number | null
          final_feedback?: string | null
          reviewed_by?: string | null
          reviewed_at?: string | null
          submitted_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          assessment_id?: string
          user_id?: string
          enrollment_id?: string
          attempt_number?: number
          storage_path?: string
          original_filename?: string
          mime_type?: string
          file_size_bytes?: number
          status?: string
          ai_score?: number | null
          ai_feedback?: string | null
          ai_criteria_scores?: NonNullable<Json>
          ai_confidence?: number | null
          ai_model?: string | null
          review_required?: boolean
          final_score?: number | null
          final_feedback?: string | null
          reviewed_by?: string | null
          reviewed_at?: string | null
          submitted_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_submissions_assessment_id_fkey"
            columns: ["assessment_id"]
            isOneToOne: false
            referencedRelation: "assessments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_submissions_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollments"
            referencedColumns: ["id"]
          },
        ]
      }
      lesson_progress: {
        Row: {
          completed: boolean
          completed_at: string | null
          created_at: string | null
          id: string
          lesson_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed?: boolean
          completed_at?: string | null
          created_at?: string | null
          id?: string
          lesson_id: string
          user_id: string
        }
        Update: {
          completed?: boolean
          completed_at?: string | null
          created_at?: string | null
          id?: string
          lesson_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lesson_progress_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      lessons: {
        Row: {
          content: string | null
          course_id: string
          created_at: string | null
          description: string | null
          id: string
          lesson_type: string
          module_id: string | null
          order_number: number | null
          resource_links: NonNullable<Json>
          review_notes: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          title: string
          updated_at: string
          video_url: string | null
        }
        ComputedFields: never
        Insert: {
          content?: string | null
          course_id: string
          created_at?: string | null
          description?: string | null
          id?: string
          lesson_type?: string
          module_id?: string | null
          order_number?: number | null
          resource_links?: NonNullable<Json>
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          title: string
          updated_at?: string
          video_url?: string | null
        }
        Update: {
          content?: string | null
          course_id?: string
          created_at?: string | null
          description?: string | null
          id?: string
          lesson_type?: string
          module_id?: string | null
          order_number?: number | null
          resource_links?: NonNullable<Json>
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          title?: string
          updated_at?: string
          video_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lessons_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lessons_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "course_modules"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          admin_note: string | null
          amount: number
          course_id: string
          created_at: string | null
          currency: string
          full_name: string | null
          id: string
          payment_method: string
          reference: string
          status: string
          user_id: string
          verified_at: string | null
          verified_by: string | null
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          amount?: number
          course_id: string
          created_at?: string | null
          currency?: string
          full_name?: string | null
          id?: string
          payment_method?: string
          reference: string
          status?: string
          user_id: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          admin_note?: string | null
          amount?: number
          course_id?: string
          created_at?: string | null
          currency?: string
          full_name?: string | null
          id?: string
          payment_method?: string
          reference?: string
          status?: string
          user_id?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payments_course_id_courses_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string | null
          email: string | null
          full_name: string
          id: string
          role: string
          updated_at: string
          access_active: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          email?: string | null
          full_name: string
          id?: string
          role?: string
          updated_at?: string
          access_active?: boolean
        }
        Update: {
          created_at?: string | null
          email?: string | null
          full_name?: string
          id?: string
          role?: string
          updated_at?: string
          access_active?: boolean
        }
        Relationships: []
      }
      staff_access_audit: {
        Row: { id: string; actor_id: string; target_id: string | null; target_email: string | null; action: string; old_role: string | null; new_role: string | null; created_at: string }
        Insert: { id?: string; actor_id: string; target_id?: string | null; target_email?: string | null; action: string; old_role?: string | null; new_role?: string | null; created_at?: string }
        Update: { id?: string; actor_id?: string; target_id?: string | null; target_email?: string | null; action?: string; old_role?: string | null; new_role?: string | null; created_at?: string }
        Relationships: []
      }
      users: {
        Row: {
          created_at: string | null
          email: string | null
          full_name: string | null
          id: string
          role: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          email?: string | null
          full_name?: string | null
          id?: string
          role?: string | null
        }
        Update: {
          created_at?: string | null
          email?: string | null
          full_name?: string | null
          id?: string
          role?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      acquire_course_edit_lock: { Args: { target_course_id: string }; Returns: Json }
      consume_lms_assistant_quota: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      approve_payment_and_enroll: {
        Args: { target_payment_id: string }
        Returns: string
      }
      grade_assessment_attempt: {
        Args: {
          grade_feedback: string
          grade_score: number
          target_attempt_id: string
        }
        Returns: string
      }
      issue_course_certificate: {
        Args: { target_course_id: string }
        Returns: string
      }
      revoke_course_certificate: {
        Args: { revocation_note: string; target_certificate_id: string }
        Returns: boolean
      }
      submit_project_submission: {
        Args: {
          target_assessment_id: string
          target_storage_path: string
          target_original_filename: string
          target_file_size_bytes: number
          target_ai_score?: number | null
          target_ai_feedback?: string | null
          target_ai_criteria_scores?: Json
          target_ai_confidence?: number | null
          target_ai_model?: string | null
        }
        Returns: string
      }
      finalize_project_submission: {
        Args: { target_submission_id: string; grade_score: number; grade_feedback: string }
        Returns: string
      }
      submit_assessment_attempt: {
        Args: { attempt_answers: Json; target_assessment_id: string }
        Returns: string
      }
      update_course_progress: {
        Args: { target_course_id: string }
        Returns: number
      }
      verify_course_certificate: {
        Args: { target_certificate_code: string }
        Returns: {
          certificate_code: string
          course_title: string
          holder_name: string
          issued_at: string
          status: string
        }[]
      }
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
