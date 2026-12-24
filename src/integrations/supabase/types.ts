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
      booking_requests: {
        Row: {
          contact: string
          created_at: string
          id: string
          message: string | null
          name: string
          notes: string | null
          shoot_date: string | null
          shoot_type: string
          source: string | null
          status: string
          wished_date: string | null
        }
        ComputedFields: never
        Insert: {
          contact: string
          created_at?: string
          id?: string
          message?: string | null
          name: string
          notes?: string | null
          shoot_date?: string | null
          shoot_type?: string
          source?: string | null
          status?: string
          wished_date?: string | null
        }
        Update: {
          contact?: string
          created_at?: string
          id?: string
          message?: string | null
          name?: string
          notes?: string | null
          shoot_date?: string | null
          shoot_type?: string
          source?: string | null
          status?: string
          wished_date?: string | null
        }
        Relationships: []
      }
      client_deliveries: {
        Row: {
          brand: Json | null
          client_email: string | null
          client_id: string | null
          client_name: string | null
          cover_file: string | null
          created_at: string
          expires_at: string | null
          expiry_reminded_at: string | null
          id: string
          is_active: boolean
          message: string | null
          password_hash: string | null
          review_asked_at: string | null
          title: string
          token: string
          updated_at: string
          watermark: boolean
        }
        ComputedFields: never
        Insert: {
          brand?: Json | null
          client_email?: string | null
          client_id?: string | null
          client_name?: string | null
          cover_file?: string | null
          created_at?: string
          expires_at?: string | null
          expiry_reminded_at?: string | null
          id?: string
          is_active?: boolean
          message?: string | null
          password_hash?: string | null
          review_asked_at?: string | null
          title?: string
          token: string
          updated_at?: string
          watermark?: boolean
        }
        Update: {
          brand?: Json | null
          client_email?: string | null
          client_id?: string | null
          client_name?: string | null
          cover_file?: string | null
          created_at?: string
          expires_at?: string | null
          expiry_reminded_at?: string | null
          id?: string
          is_active?: boolean
          message?: string | null
          password_hash?: string | null
          review_asked_at?: string | null
          title?: string
          token?: string
          updated_at?: string
          watermark?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "client_deliveries_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "studio_clients"
            referencedColumns: ["id"]
          },
        ]
      }
      client_delivery_events: {
        Row: {
          created_at: string
          delivery_id: string
          file_id: string | null
          id: string
          kind: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          delivery_id: string
          file_id?: string | null
          id?: string
          kind: string
        }
        Update: {
          created_at?: string
          delivery_id?: string
          file_id?: string | null
          id?: string
          kind?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_delivery_events_delivery_id_fkey"
            columns: ["delivery_id"]
            isOneToOne: false
            referencedRelation: "client_deliveries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_delivery_events_file_id_fkey"
            columns: ["file_id"]
            isOneToOne: false
            referencedRelation: "client_delivery_files"
            referencedColumns: ["id"]
          },
        ]
      }
      client_delivery_files: {
        Row: {
          branded_path: string | null
          client_note: string | null
          created_at: string
          delivery_id: string
          favorite: boolean
          file_name: string
          folder: string | null
          h: number | null
          id: string
          position: number
          preview_path: string | null
          preview_wm_path: string | null
          size: number
          storage_path: string
          w: number | null
        }
        ComputedFields: never
        Insert: {
          branded_path?: string | null
          client_note?: string | null
          created_at?: string
          delivery_id: string
          favorite?: boolean
          file_name: string
          folder?: string | null
          h?: number | null
          id?: string
          position?: number
          preview_path?: string | null
          preview_wm_path?: string | null
          size?: number
          storage_path: string
          w?: number | null
        }
        Update: {
          branded_path?: string | null
          client_note?: string | null
          created_at?: string
          delivery_id?: string
          favorite?: boolean
          file_name?: string
          folder?: string | null
          h?: number | null
          id?: string
          position?: number
          preview_path?: string | null
          preview_wm_path?: string | null
          size?: number
          storage_path?: string
          w?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "client_delivery_files_delivery_id_fkey"
            columns: ["delivery_id"]
            isOneToOne: false
            referencedRelation: "client_deliveries"
            referencedColumns: ["id"]
          },
        ]
      }
      client_portals: {
        Row: {
          client_id: string | null
          created_at: string
          email: string | null
          name: string | null
          token: string
        }
        ComputedFields: never
        Insert: {
          client_id?: string | null
          created_at?: string
          email?: string | null
          name?: string | null
          token: string
        }
        Update: {
          client_id?: string | null
          created_at?: string
          email?: string | null
          name?: string | null
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_portals_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: true
            referencedRelation: "studio_clients"
            referencedColumns: ["id"]
          },
        ]
      }
      media: {
        Row: {
          album: string | null
          created_at: string
          full_src: string
          h: number
          id: string
          origin_category: string | null
          sm: string
          source_piece_id: string | null
          source_url: string | null
          src: string
          storage_path: string | null
          tags: string[]
          w: number
        }
        ComputedFields: never
        Insert: {
          album?: string | null
          created_at?: string
          full_src: string
          h: number
          id?: string
          origin_category?: string | null
          sm: string
          source_piece_id?: string | null
          source_url?: string | null
          src: string
          storage_path?: string | null
          tags?: string[]
          w: number
        }
        Update: {
          album?: string | null
          created_at?: string
          full_src?: string
          h?: number
          id?: string
          origin_category?: string | null
          sm?: string
          source_piece_id?: string | null
          source_url?: string | null
          src?: string
          storage_path?: string | null
          tags?: string[]
          w?: number
        }
        Relationships: []
      }
      message_templates: {
        Row: {
          body: string
          created_at: string
          id: string
          lang: string
          title: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          lang?: string
          title: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          lang?: string
          title?: string
        }
        Relationships: []
      }
      page_views: {
        Row: {
          country: string | null
          created_at: string
          device: string | null
          id: number
          path: string
          referrer: string | null
          visitor: string
        }
        ComputedFields: never
        Insert: {
          country?: string | null
          created_at?: string
          device?: string | null
          id?: never
          path: string
          referrer?: string | null
          visitor: string
        }
        Update: {
          country?: string | null
          created_at?: string
          device?: string | null
          id?: never
          path?: string
          referrer?: string | null
          visitor?: string
        }
        Relationships: []
      }
      photoshoot_images: {
        Row: {
          media_id: string
          photoshoot_id: string
          position: number
        }
        ComputedFields: never
        Insert: {
          media_id: string
          photoshoot_id: string
          position?: number
        }
        Update: {
          media_id?: string
          photoshoot_id?: string
          position?: number
        }
        Relationships: [
          {
            foreignKeyName: "photoshoot_images_media_id_fkey"
            columns: ["media_id"]
            isOneToOne: false
            referencedRelation: "media"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "photoshoot_images_photoshoot_id_fkey"
            columns: ["photoshoot_id"]
            isOneToOne: false
            referencedRelation: "photoshoots"
            referencedColumns: ["id"]
          },
        ]
      }
      photoshoots: {
        Row: {
          album: string | null
          also_in: string[]
          category: string
          cover_media_id: string | null
          created_at: string
          id: string
          import_batch: string | null
          location: string | null
          review_status: string | null
          sort_order: number
          source_album: string | null
          source_url: string | null
          status: string
          title: string
          updated_at: string
          year: number | null
        }
        ComputedFields: never
        Insert: {
          album?: string | null
          also_in?: string[]
          category: string
          cover_media_id?: string | null
          created_at?: string
          id?: string
          import_batch?: string | null
          location?: string | null
          review_status?: string | null
          sort_order?: number
          source_album?: string | null
          source_url?: string | null
          status?: string
          title?: string
          updated_at?: string
          year?: number | null
        }
        Update: {
          album?: string | null
          also_in?: string[]
          category?: string
          cover_media_id?: string | null
          created_at?: string
          id?: string
          import_batch?: string | null
          location?: string | null
          review_status?: string | null
          sort_order?: number
          source_album?: string | null
          source_url?: string | null
          status?: string
          title?: string
          updated_at?: string
          year?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "photoshoots_cover_media_id_fkey"
            columns: ["cover_media_id"]
            isOneToOne: false
            referencedRelation: "media"
            referencedColumns: ["id"]
          },
        ]
      }
      reviews: {
        Row: {
          avatar_url: string | null
          body: string
          created_at: string
          delivery_id: string | null
          id: string
          name: string
          photoshoot_id: string | null
          rating: number | null
          source_key: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          body: string
          created_at?: string
          delivery_id?: string | null
          id?: string
          name: string
          photoshoot_id?: string | null
          rating?: number | null
          source_key?: string | null
          status?: string
        }
        Update: {
          avatar_url?: string | null
          body?: string
          created_at?: string
          delivery_id?: string | null
          id?: string
          name?: string
          photoshoot_id?: string | null
          rating?: number | null
          source_key?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviews_delivery_id_fkey"
            columns: ["delivery_id"]
            isOneToOne: false
            referencedRelation: "client_deliveries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_photoshoot_id_fkey"
            columns: ["photoshoot_id"]
            isOneToOne: false
            referencedRelation: "photoshoots"
            referencedColumns: ["id"]
          },
        ]
      }
      site_settings: {
        Row: {
          about_image: Json | null
          categories: Json | null
          featured_columns: number | null
          featured_columns_mobile: number | null
          featured_spotlight: Json | null
          featured_work: Json | null
          hero_slides: Json | null
          id: number
          reminders_checked_at: string | null
          report_week: string | null
          updated_at: string
          whatsapp_url: string | null
        }
        ComputedFields: never
        Insert: {
          about_image?: Json | null
          categories?: Json | null
          featured_columns?: number | null
          featured_columns_mobile?: number | null
          featured_spotlight?: Json | null
          featured_work?: Json | null
          hero_slides?: Json | null
          id?: number
          reminders_checked_at?: string | null
          report_week?: string | null
          updated_at?: string
          whatsapp_url?: string | null
        }
        Update: {
          about_image?: Json | null
          categories?: Json | null
          featured_columns?: number | null
          featured_columns_mobile?: number | null
          featured_spotlight?: Json | null
          featured_work?: Json | null
          hero_slides?: Json | null
          id?: number
          reminders_checked_at?: string | null
          report_week?: string | null
          updated_at?: string
          whatsapp_url?: string | null
        }
        Relationships: []
      }
      studio_clients: {
        Row: {
          company: string | null
          created_at: string
          email: string | null
          id: string
          lang: string
          name: string
          notes: string | null
          phone: string | null
          template_id: string | null
        }
        ComputedFields: never
        Insert: {
          company?: string | null
          created_at?: string
          email?: string | null
          id?: string
          lang?: string
          name: string
          notes?: string | null
          phone?: string | null
          template_id?: string | null
        }
        Update: {
          company?: string | null
          created_at?: string
          email?: string | null
          id?: string
          lang?: string
          name?: string
          notes?: string | null
          phone?: string | null
          template_id?: string | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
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
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin"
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
      app_role: ["admin"],
    },
  },
} as const
