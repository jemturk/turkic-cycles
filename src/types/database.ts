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
    PostgrestVersion: "14.17"
  }
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      app_admins: {
        Row: {
          created_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          user_id?: string
        }
        Relationships: []
      }
      app_min_builds: {
        Row: {
          min_build: number
          platform: string
          updated_at: string
        }
        Insert: {
          min_build?: number
          platform: string
          updated_at?: string
        }
        Update: {
          min_build?: number
          platform?: string
          updated_at?: string
        }
        Relationships: []
      }
      blocked_users: {
        Row: {
          blocked_id: string
          blocker_id: string
          created_at: string
        }
        Insert: {
          blocked_id: string
          blocker_id: string
          created_at?: string
        }
        Update: {
          blocked_id?: string
          blocker_id?: string
          created_at?: string
        }
        Relationships: []
      }
      circle_events: {
        Row: {
          circle_id: string
          created_at: string
          description: string | null
          ends_at: string | null
          going_count: number
          id: string
          interested_count: number
          location: string | null
          starts_at: string
          title: string
        }
        Insert: {
          circle_id: string
          created_at?: string
          description?: string | null
          ends_at?: string | null
          going_count?: number
          id?: string
          interested_count?: number
          location?: string | null
          starts_at: string
          title: string
        }
        Update: {
          circle_id?: string
          created_at?: string
          description?: string | null
          ends_at?: string | null
          going_count?: number
          id?: string
          interested_count?: number
          location?: string | null
          starts_at?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "circle_events_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
        ]
      }
      circle_members: {
        Row: {
          circle_id: string
          joined_at: string
          role: string
          user_id: string
        }
        Insert: {
          circle_id: string
          joined_at?: string
          role?: string
          user_id: string
        }
        Update: {
          circle_id?: string
          joined_at?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "circle_members_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
        ]
      }
      circle_post_reads: {
        Row: {
          circle_id: string
          read_at: string
          user_id: string
        }
        Insert: {
          circle_id: string
          read_at?: string
          user_id: string
        }
        Update: {
          circle_id?: string
          read_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "circle_post_reads_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
        ]
      }
      circle_posts: {
        Row: {
          author_id: string
          body: string
          circle_id: string
          created_at: string
          id: string
        }
        Insert: {
          author_id: string
          body: string
          circle_id: string
          created_at?: string
          id?: string
        }
        Update: {
          author_id?: string
          body?: string
          circle_id?: string
          created_at?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "circle_posts_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
        ]
      }
      circles: {
        Row: {
          city: string | null
          country: string | null
          created_at: string
          description: string | null
          id: string
          latitude: number | null
          longitude: number | null
          member_count: number
          name: string
          slug: string
          state: string | null
          topic: string
          updated_at: string
        }
        Insert: {
          city?: string | null
          country?: string | null
          created_at?: string
          description?: string | null
          id?: string
          latitude?: number | null
          longitude?: number | null
          member_count?: number
          name: string
          slug: string
          state?: string | null
          topic: string
          updated_at?: string
        }
        Update: {
          city?: string | null
          country?: string | null
          created_at?: string
          description?: string | null
          id?: string
          latitude?: number | null
          longitude?: number | null
          member_count?: number
          name?: string
          slug?: string
          state?: string | null
          topic?: string
          updated_at?: string
        }
        Relationships: []
      }
      connection_feedback: {
        Row: {
          created_at: string
          id: string
          match_id: string
          met: boolean
          met_format: string | null
          other_id: string
          rater_id: string
          rating: number | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          match_id: string
          met: boolean
          met_format?: string | null
          other_id: string
          rater_id: string
          rating?: number | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          match_id?: string
          met?: boolean
          met_format?: string | null
          other_id?: string
          rater_id?: string
          rating?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      connection_log: {
        Row: {
          circle_id: string | null
          connection_type: string | null
          created_at: string
          id: string
          match_id: string
          user_a: string
          user_b: string
        }
        Insert: {
          circle_id?: string | null
          connection_type?: string | null
          created_at?: string
          id?: string
          match_id: string
          user_a: string
          user_b: string
        }
        Update: {
          circle_id?: string | null
          connection_type?: string | null
          created_at?: string
          id?: string
          match_id?: string
          user_a?: string
          user_b?: string
        }
        Relationships: []
      }
      consent_records: {
        Row: {
          field_key: string
          granted: boolean
          granted_at: string
          id: string
          purpose: string
          revoked_at: string | null
          user_id: string
        }
        Insert: {
          field_key: string
          granted: boolean
          granted_at?: string
          id?: string
          purpose: string
          revoked_at?: string | null
          user_id: string
        }
        Update: {
          field_key?: string
          granted?: boolean
          granted_at?: string
          id?: string
          purpose?: string
          revoked_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      event_cancellation_notices: {
        Row: {
          calendar_recipients: string[]
          circle_id: string | null
          circle_name: string
          created_at: string
          ends_at: string | null
          event_id: string | null
          event_title: string
          id: string
          kind: string
          recipients: string[]
          starts_at: string
        }
        Insert: {
          calendar_recipients?: string[]
          circle_id?: string | null
          circle_name: string
          created_at?: string
          ends_at?: string | null
          event_id?: string | null
          event_title: string
          id?: string
          kind: string
          recipients: string[]
          starts_at: string
        }
        Update: {
          calendar_recipients?: string[]
          circle_id?: string | null
          circle_name?: string
          created_at?: string
          ends_at?: string | null
          event_id?: string | null
          event_title?: string
          id?: string
          kind?: string
          recipients?: string[]
          starts_at?: string
        }
        Relationships: []
      }
      event_rsvp_emails: {
        Row: {
          event_id: string
          sent_at: string
          user_id: string
        }
        Insert: {
          event_id: string
          sent_at?: string
          user_id: string
        }
        Update: {
          event_id?: string
          sent_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_rsvp_emails_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "circle_events"
            referencedColumns: ["id"]
          },
        ]
      }
      event_rsvps: {
        Row: {
          event_id: string
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          event_id: string
          status: string
          updated_at?: string
          user_id: string
        }
        Update: {
          event_id?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_rsvps_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "circle_events"
            referencedColumns: ["id"]
          },
        ]
      }
      interaction_log: {
        Row: {
          action: string
          actor_id: string
          circle_id: string | null
          created_at: string
          id: string
          target_id: string
        }
        Insert: {
          action: string
          actor_id: string
          circle_id?: string | null
          created_at?: string
          id?: string
          target_id: string
        }
        Update: {
          action?: string
          actor_id?: string
          circle_id?: string | null
          created_at?: string
          id?: string
          target_id?: string
        }
        Relationships: []
      }
      matches: {
        Row: {
          circle_id: string | null
          connection_type: string | null
          created_at: string
          id: string
          user_a: string
          user_b: string
        }
        Insert: {
          circle_id?: string | null
          connection_type?: string | null
          created_at?: string
          id?: string
          user_a: string
          user_b: string
        }
        Update: {
          circle_id?: string | null
          connection_type?: string | null
          created_at?: string
          id?: string
          user_a?: string
          user_b?: string
        }
        Relationships: [
          {
            foreignKeyName: "matches_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
        ]
      }
      matching_config: {
        Row: {
          active: boolean
          config: Json
          created_at: string
          version: string
        }
        Insert: {
          active?: boolean
          config: Json
          created_at?: string
          version: string
        }
        Update: {
          active?: boolean
          config?: Json
          created_at?: string
          version?: string
        }
        Relationships: []
      }
      matching_preferences: {
        Row: {
          age_max: number | null
          age_min: number | null
          boosts: Json
          languages: string[]
          max_distance_miles: number | null
          updated_at: string
          user_id: string
        }
        Insert: {
          age_max?: number | null
          age_min?: number | null
          boosts?: Json
          languages?: string[]
          max_distance_miles?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          age_max?: number | null
          age_min?: number | null
          boosts?: Json
          languages?: string[]
          max_distance_miles?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      message_reactions: {
        Row: {
          created_at: string
          emoji: string
          message_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          emoji: string
          message_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          emoji?: string
          message_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "message_reactions_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          body: string
          created_at: string
          delivered_at: string | null
          id: string
          match_id: string
          read_at: string | null
          reply_to_id: string | null
          sender_id: string
        }
        Insert: {
          body: string
          created_at?: string
          delivered_at?: string | null
          id?: string
          match_id: string
          read_at?: string | null
          reply_to_id?: string | null
          sender_id: string
        }
        Update: {
          body?: string
          created_at?: string
          delivered_at?: string | null
          id?: string
          match_id?: string
          read_at?: string | null
          reply_to_id?: string | null
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_reply_to_id_fkey"
            columns: ["reply_to_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
        ]
      }
      mock_users: {
        Row: {
          user_id: string
        }
        Insert: {
          user_id: string
        }
        Update: {
          user_id?: string
        }
        Relationships: []
      }
      photo_moderation: {
        Row: {
          created_at: string
          id: string
          safe_search: Json
          storage_path: string
          user_id: string
          verdict: string
        }
        Insert: {
          created_at?: string
          id?: string
          safe_search: Json
          storage_path: string
          user_id: string
          verdict: string
        }
        Update: {
          created_at?: string
          id?: string
          safe_search?: Json
          storage_path?: string
          user_id?: string
          verdict?: string
        }
        Relationships: []
      }
      plus_waitlist: {
        Row: {
          created_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          user_id?: string
        }
        Relationships: []
      }
      profile_locations: {
        Row: {
          city: string | null
          geocoded_at: string | null
          geocoded_query: string | null
          latitude: number | null
          longitude: number | null
          state: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          city?: string | null
          geocoded_at?: string | null
          geocoded_query?: string | null
          latitude?: number | null
          longitude?: number | null
          state?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          city?: string | null
          geocoded_at?: string | null
          geocoded_query?: string | null
          latitude?: number | null
          longitude?: number | null
          state?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      profile_photos: {
        Row: {
          created_at: string
          id: string
          position: number
          storage_path: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          position: number
          storage_path: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          position?: number
          storage_path?: string
          user_id?: string
        }
        Relationships: []
      }
      profile_sensitive: {
        Row: {
          citizenship_status_detail: string | null
          created_at: string
          origin_countries: string[]
          updated_at: string
          user_id: string
        }
        Insert: {
          citizenship_status_detail?: string | null
          created_at?: string
          origin_countries?: string[]
          updated_at?: string
          user_id: string
        }
        Update: {
          citizenship_status_detail?: string | null
          created_at?: string
          origin_countries?: string[]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          app_locale: string
          availability: string[]
          avatar_url: string | null
          bio: string | null
          birthdate: string | null
          city: string | null
          country: string | null
          created_at: string
          discoverable: boolean
          display_name: string
          email_notifications_enabled: boolean
          european_citizenship: boolean
          hobbies: string[]
          id: string
          interests: string[]
          languages: string[]
          location_visibility: string
          meeting_format: string | null
          occupation: string | null
          onboarding_completed_at: string | null
          onboarding_step: number
          profile_visibility: string
          push_notifications_enabled: boolean
          state: string | null
          text_size: string
          theme_preference: string
          travel_frequency: string | null
          travel_style: string[]
          updated_at: string
          us_citizenship: boolean
          us_residency: boolean
        }
        Insert: {
          app_locale?: string
          availability?: string[]
          avatar_url?: string | null
          bio?: string | null
          birthdate?: string | null
          city?: string | null
          country?: string | null
          created_at?: string
          discoverable?: boolean
          display_name?: string
          email_notifications_enabled?: boolean
          european_citizenship?: boolean
          hobbies?: string[]
          id: string
          interests?: string[]
          languages?: string[]
          location_visibility?: string
          meeting_format?: string | null
          occupation?: string | null
          onboarding_completed_at?: string | null
          onboarding_step?: number
          profile_visibility?: string
          push_notifications_enabled?: boolean
          state?: string | null
          text_size?: string
          theme_preference?: string
          travel_frequency?: string | null
          travel_style?: string[]
          updated_at?: string
          us_citizenship?: boolean
          us_residency?: boolean
        }
        Update: {
          app_locale?: string
          availability?: string[]
          avatar_url?: string | null
          bio?: string | null
          birthdate?: string | null
          city?: string | null
          country?: string | null
          created_at?: string
          discoverable?: boolean
          display_name?: string
          email_notifications_enabled?: boolean
          european_citizenship?: boolean
          hobbies?: string[]
          id?: string
          interests?: string[]
          languages?: string[]
          location_visibility?: string
          meeting_format?: string | null
          occupation?: string | null
          onboarding_completed_at?: string | null
          onboarding_step?: number
          profile_visibility?: string
          push_notifications_enabled?: boolean
          state?: string | null
          text_size?: string
          theme_preference?: string
          travel_frequency?: string | null
          travel_style?: string[]
          updated_at?: string
          us_citizenship?: boolean
          us_residency?: boolean
        }
        Relationships: []
      }
      push_tokens: {
        Row: {
          created_at: string
          id: string
          platform: string
          token: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          platform: string
          token: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          platform?: string
          token?: string
          user_id?: string
        }
        Relationships: []
      }
      questionnaire_responses: {
        Row: {
          answers: Json
          core: Json
          created_at: string
          schema_version: number
          updated_at: string
          user_id: string
        }
        Insert: {
          answers?: Json
          core?: Json
          created_at?: string
          schema_version?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          answers?: Json
          core?: Json
          created_at?: string
          schema_version?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      reports: {
        Row: {
          created_at: string
          details: string | null
          id: string
          reason: string
          reported_user_id: string
          reporter_id: string
          status: string
        }
        Insert: {
          created_at?: string
          details?: string | null
          id?: string
          reason: string
          reported_user_id: string
          reporter_id: string
          status?: string
        }
        Update: {
          created_at?: string
          details?: string | null
          id?: string
          reason?: string
          reported_user_id?: string
          reporter_id?: string
          status?: string
        }
        Relationships: []
      }
      safety_plans: {
        Row: {
          auto_checkin_minutes: number
          checked_in_at: string | null
          created_at: string
          id: string
          location: string | null
          meeting_at: string
          meeting_with: string
          status: string
          trusted_contacts: Json
          user_id: string
        }
        Insert: {
          auto_checkin_minutes?: number
          checked_in_at?: string | null
          created_at?: string
          id?: string
          location?: string | null
          meeting_at: string
          meeting_with: string
          status?: string
          trusted_contacts?: Json
          user_id: string
        }
        Update: {
          auto_checkin_minutes?: number
          checked_in_at?: string | null
          created_at?: string
          id?: string
          location?: string | null
          meeting_at?: string
          meeting_with?: string
          status?: string
          trusted_contacts?: Json
          user_id?: string
        }
        Relationships: []
      }
      sample_circles: {
        Row: {
          circle_id: string
        }
        Insert: {
          circle_id: string
        }
        Update: {
          circle_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sample_circles_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: true
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
        ]
      }
      subscriptions: {
        Row: {
          current_period_end: string | null
          product_id: string | null
          status: string
          stripe_customer_id: string | null
          stripe_subscription_id: string | null
          tier: string
          updated_at: string
          user_id: string
          verification_purchased: boolean
        }
        Insert: {
          current_period_end?: string | null
          product_id?: string | null
          status?: string
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          tier?: string
          updated_at?: string
          user_id: string
          verification_purchased?: boolean
        }
        Update: {
          current_period_end?: string | null
          product_id?: string | null
          status?: string
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          tier?: string
          updated_at?: string
          user_id?: string
          verification_purchased?: boolean
        }
        Relationships: []
      }
      suggestion_log: {
        Row: {
          connection_type: string
          created_at: string
          criterion_scores: Json
          id: string
          match: number | null
          model_version: string
          other_id: string
          other_score: number | null
          shown_on: string
          viewer_id: string
          viewer_score: number | null
          viewer_weights: Json
        }
        Insert: {
          connection_type: string
          created_at?: string
          criterion_scores?: Json
          id?: string
          match?: number | null
          model_version: string
          other_id: string
          other_score?: number | null
          shown_on?: string
          viewer_id: string
          viewer_score?: number | null
          viewer_weights?: Json
        }
        Update: {
          connection_type?: string
          created_at?: string
          criterion_scores?: Json
          id?: string
          match?: number | null
          model_version?: string
          other_id?: string
          other_score?: number | null
          shown_on?: string
          viewer_id?: string
          viewer_score?: number | null
          viewer_weights?: Json
        }
        Relationships: []
      }
      swipes: {
        Row: {
          action: string
          actor_id: string
          circle_id: string | null
          created_at: string
          target_id: string
          updated_at: string
        }
        Insert: {
          action: string
          actor_id: string
          circle_id?: string | null
          created_at?: string
          target_id: string
          updated_at?: string
        }
        Update: {
          action?: string
          actor_id?: string
          circle_id?: string | null
          created_at?: string
          target_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "swipes_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
        ]
      }
      test_accounts: {
        Row: {
          created_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          user_id?: string
        }
        Relationships: []
      }
      tier_testers: {
        Row: {
          added_at: string
          user_id: string
        }
        Insert: {
          added_at?: string
          user_id: string
        }
        Update: {
          added_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_connection_types: {
        Row: {
          connection_type: string
          created_at: string
          user_id: string
        }
        Insert: {
          connection_type: string
          created_at?: string
          user_id: string
        }
        Update: {
          connection_type?: string
          created_at?: string
          user_id?: string
        }
        Relationships: []
      }
      verification_checks: {
        Row: {
          created_at: string
          outcome: string | null
          paid_with: string
          session_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          outcome?: string | null
          paid_with: string
          session_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          outcome?: string | null
          paid_with?: string
          session_id?: string
          user_id?: string
        }
        Relationships: []
      }
      verification_status: {
        Row: {
          status: string
          stripe_identity_session_id: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          status?: string
          stripe_identity_session_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          status?: string
          stripe_identity_session_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      photo_moderation_offenders: {
        Row: {
          checked: number | null
          display_name: string | null
          flagged: number | null
          last_rejected_at: string | null
          rejected: number | null
          user_id: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      can_host: { Args: never; Returns: boolean }
      can_view_profile: { Args: { target: string }; Returns: boolean }
      count_incoming_likes: { Args: never; Returns: number }
      create_circle: {
        Args: {
          p_city: string
          p_country: string
          p_description: string
          p_latitude: number | null
          p_longitude: number | null
          p_name: string
          p_state: string
          p_topic: string
        }
        Returns: string
      }
      delete_circle: { Args: { p_circle_id: string }; Returns: undefined }
      delete_event: { Args: { p_event_id: string }; Returns: undefined }
      get_origin_countries_with_consent: {
        Args: { target_ids: string[] }
        Returns: {
          origin_countries: string[]
          user_id: string
        }[]
      }
      gets_plus: { Args: { uid: string }; Returns: boolean }
      has_answered: {
        Args: {
          every_scope: boolean
          target: string
          target_circle: string
          viewer: string
        }
        Returns: boolean
      }
      has_plus: { Args: { uid: string }; Returns: boolean }
      interest_tag: { Args: { label: string }; Returns: string }
      is_app_admin: { Args: never; Returns: boolean }
      is_blocked: { Args: { a: string; b: string }; Returns: boolean }
      is_test_account: { Args: never; Returns: boolean }
      is_tier_tester: { Args: never; Returns: boolean }
      is_visible_circle: { Args: { target: string }; Returns: boolean }
      is_visible_person: { Args: { target: string }; Returns: boolean }
      likes_are_free: { Args: never; Returns: boolean }
      likes_left_today: { Args: never; Returns: number }
      list_circle_discover_candidates: {
        Args: { target_circle: string }
        Returns: {
          user_id: string
        }[]
      }
      list_global_discover_candidates: {
        Args: { max_count?: number }
        Returns: {
          user_id: string
        }[]
      }
      list_incoming_likes: {
        Args: never
        Returns: {
          circle_id: string
          liked_at: string
          user_id: string
        }[]
      }
      miles_between: {
        Args: { lat1: number; lat2: number; lon1: number; lon2: number }
        Returns: number
      }
      my_circle_allowance: {
        Args: never
        Returns: {
          max_circles: number
          owned: number
        }[]
      }
      pass_cooldown_days: { Args: never; Returns: number }
      passes_discover_filters: {
        Args: { target: string; viewer: string }
        Returns: boolean
      }
      pending_incoming_likes: {
        Args: never
        Returns: {
          circle_id: string
          liked_at: string
          user_id: string
        }[]
      }
      plus_limits_on: { Args: never; Returns: boolean }
      process_overdue_safety_checkins: { Args: never; Returns: undefined }
      purge_old_matching_logs: { Args: never; Returns: undefined }
      queue_event_cancellation: {
        Args: { p_event_id: string; p_kind: string }
        Returns: undefined
      }
      refresh_sample_world: { Args: never; Returns: undefined }
      register_push_token: {
        Args: { p_platform: string; p_token: string }
        Returns: undefined
      }
      remove_connection: { Args: { p_match_id: string }; Returns: boolean }
      sample_shift: { Args: { n: number; t: string }; Returns: string }
      sees_mocks: { Args: never; Returns: boolean }
      set_my_test_tier: { Args: { p_tier: string }; Returns: undefined }
      set_my_test_verified: {
        Args: { p_verified: boolean }
        Returns: undefined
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const
