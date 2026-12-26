export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "13.0.5";
  };
  public: {
    Tables: {
      boost_events: {
        Row: {
          created_at: string;
          id: string;
          order_id: string;
          payment: string;
          type: string;
        };
        Insert: {
          created_at?: string;
          id: string;
          order_id: string;
          payment: string;
          type: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          order_id?: string;
          payment?: string;
          type?: string;
        };
        Relationships: [
          {
            foreignKeyName: "boost_events_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "boost_orders";
            referencedColumns: ["id"];
          },
        ];
      };
      boost_orders: {
        Row: {
          amount: number;
          created_at: string;
          currency: string;
          days: number;
          id: string;
          listing_id: string | null;
          live: boolean;
          owner_id: string | null;
          paid_at: string | null;
          payment: string;
          payment_intent: string | null;
          problem: string | null;
          refunded_amount: number;
          session_id: string | null;
          title: string;
          updated_at: string;
        };
        Insert: {
          amount: number;
          created_at?: string;
          currency: string;
          days: number;
          id?: string;
          listing_id?: string | null;
          live: boolean;
          owner_id?: string | null;
          paid_at?: string | null;
          payment?: string;
          payment_intent?: string | null;
          problem?: string | null;
          refunded_amount?: number;
          session_id?: string | null;
          title: string;
          updated_at?: string;
        };
        Update: {
          amount?: number;
          created_at?: string;
          currency?: string;
          days?: number;
          id?: string;
          listing_id?: string | null;
          live?: boolean;
          owner_id?: string | null;
          paid_at?: string | null;
          payment?: string;
          payment_intent?: string | null;
          problem?: string | null;
          refunded_amount?: number;
          session_id?: string | null;
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "boost_orders_listing_id_fkey";
            columns: ["listing_id"];
            isOneToOne: false;
            referencedRelation: "listings";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "boost_orders_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      account_blocks: {
        Row: {
          user_id: string;
          reason: string;
          until: string | null;
          created_at: string;
        };
        // Only through admin_block_member().
        Insert: never;
        Update: never;
        Relationships: [];
      };
      member_blocks: {
        Row: { blocker_id: string; blocked_id: string; created_at: string };
        Insert: { blocker_id: string; blocked_id: string; created_at?: string };
        Update: { blocker_id?: string; blocked_id?: string };
        Relationships: [];
      };
      applications: {
        Row: {
          applicant_id: string;
          cover_letter: string | null;
          created_at: string | null;
          id: string;
          job_id: string;
          resume_url: string | null;
          status: string | null;
          updated_at: string | null;
        };
        Insert: {
          applicant_id: string;
          cover_letter?: string | null;
          created_at?: string | null;
          id?: string;
          job_id: string;
          resume_url?: string | null;
          status?: string | null;
          updated_at?: string | null;
        };
        Update: {
          applicant_id?: string;
          cover_letter?: string | null;
          created_at?: string | null;
          id?: string;
          job_id?: string;
          resume_url?: string | null;
          status?: string | null;
          updated_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "applications_applicant_id_fkey";
            columns: ["applicant_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "applications_job_id_fkey";
            columns: ["job_id"];
            isOneToOne: false;
            referencedRelation: "jobs";
            referencedColumns: ["id"];
          },
        ];
      };
      contact_submissions: {
        Row: {
          created_at: string | null;
          email: string;
          id: string;
          message: string;
          name: string;
          status: string | null;
          subject: string;
          updated_at: string | null;
          user_id: string | null;
        };
        Insert: {
          created_at?: string | null;
          email: string;
          id?: string;
          message: string;
          name: string;
          status?: string | null;
          subject: string;
          updated_at?: string | null;
          user_id?: string | null;
        };
        Update: {
          created_at?: string | null;
          email?: string;
          id?: string;
          message?: string;
          name?: string;
          status?: string | null;
          subject?: string;
          updated_at?: string | null;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "contact_submissions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      conversations: {
        Row: {
          created_at: string | null;
          id: string;
          last_message: string | null;
          last_message_at: string | null;
          last_message_sender_id: string | null;
          participant_ids: string[];
          topic_ref_id: string | null;
          topic_ref_type: string | null;
          type: string;
          unread_by: string[] | null;
          updated_at: string | null;
        };
        Insert: {
          created_at?: string | null;
          id?: string;
          last_message?: string | null;
          last_message_at?: string | null;
          last_message_sender_id?: string | null;
          participant_ids: string[];
          topic_ref_id?: string | null;
          topic_ref_type?: string | null;
          type: string;
          unread_by?: string[] | null;
          updated_at?: string | null;
        };
        Update: {
          created_at?: string | null;
          id?: string;
          last_message?: string | null;
          last_message_at?: string | null;
          last_message_sender_id?: string | null;
          participant_ids?: string[];
          topic_ref_id?: string | null;
          topic_ref_type?: string | null;
          type?: string;
          unread_by?: string[] | null;
          updated_at?: string | null;
        };
        Relationships: [];
      };
      cookie_policies: {
        Row: {
          category: string;
          cookies: Json | null;
          created_at: string | null;
          description: string;
          expiry: string;
          id: string;
          name: string;
          required: boolean;
          updated_at: string | null;
        };
        Insert: {
          category: string;
          cookies?: Json | null;
          created_at?: string | null;
          description: string;
          expiry: string;
          id?: string;
          name: string;
          required?: boolean;
          updated_at?: string | null;
        };
        Update: {
          category?: string;
          cookies?: Json | null;
          created_at?: string | null;
          description?: string;
          expiry?: string;
          id?: string;
          name?: string;
          required?: boolean;
          updated_at?: string | null;
        };
        Relationships: [];
      };
      data_requests: {
        Row: {
          completed_at: string | null;
          created_at: string | null;
          description: string | null;
          id: string;
          metadata: Json | null;
          request_type: string;
          requested_at: string | null;
          status: string;
          updated_at: string | null;
          user_id: string;
        };
        Insert: {
          completed_at?: string | null;
          created_at?: string | null;
          description?: string | null;
          id?: string;
          metadata?: Json | null;
          request_type: string;
          requested_at?: string | null;
          status?: string;
          updated_at?: string | null;
          user_id: string;
        };
        Update: {
          completed_at?: string | null;
          created_at?: string | null;
          description?: string | null;
          id?: string;
          metadata?: Json | null;
          request_type?: string;
          requested_at?: string | null;
          status?: string;
          updated_at?: string | null;
          user_id?: string;
        };
        Relationships: [];
      };
      employer_reviews: {
        Row: {
          id: string;
          employer_id: string;
          author_id: string;
          worked_from: string;
          worked_to: string;
          role: string;
          rating_pay: number;
          rating_conditions: number;
          rating_accommodation: number | null;
          would_return: boolean;
          text: string;
          show_name: boolean;
          status: string;
          moderator_reason: string | null;
          employer_reply: string | null;
          approved_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: never;
        Update: never;
        Relationships: [
          {
            foreignKeyName: "employer_reviews_employer_id_fkey";
            columns: ["employer_id"];
            isOneToOne: false;
            referencedRelation: "employers";
            referencedColumns: ["id"];
          },
        ];
      };
      employers: {
        Row: {
          id: string;
          name: string;
          town: string;
          country_code: string;
          kind: string;
          slug: string;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      feedback: {
        Row: {
          attachments: Json | null;
          category: string | null;
          created_at: string | null;
          description: string;
          id: string;
          priority: string | null;
          status: string | null;
          title: string;
          type: string;
          updated_at: string | null;
          url: string | null;
          user_agent: string | null;
          user_id: string;
        };
        Insert: {
          attachments?: Json | null;
          category?: string | null;
          created_at?: string | null;
          description: string;
          id?: string;
          priority?: string | null;
          status?: string | null;
          title: string;
          type: string;
          updated_at?: string | null;
          url?: string | null;
          user_agent?: string | null;
          user_id: string;
        };
        Update: {
          attachments?: Json | null;
          category?: string | null;
          created_at?: string | null;
          description?: string;
          id?: string;
          priority?: string | null;
          status?: string | null;
          title?: string;
          type?: string;
          updated_at?: string | null;
          url?: string | null;
          user_agent?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "feedback_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      feedback_comments: {
        Row: {
          created_at: string | null;
          feedback_id: string;
          id: string;
          text: string;
          updated_at: string | null;
          user_id: string;
        };
        Insert: {
          created_at?: string | null;
          feedback_id: string;
          id?: string;
          text: string;
          updated_at?: string | null;
          user_id: string;
        };
        Update: {
          created_at?: string | null;
          feedback_id?: string;
          id?: string;
          text?: string;
          updated_at?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "feedback_comments_feedback_id_fkey";
            columns: ["feedback_id"];
            isOneToOne: false;
            referencedRelation: "feedback";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "feedback_comments_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      feedback_votes: {
        Row: {
          created_at: string | null;
          feedback_id: string;
          id: string;
          user_id: string;
          vote_type: string;
        };
        Insert: {
          created_at?: string | null;
          feedback_id: string;
          id?: string;
          user_id: string;
          vote_type: string;
        };
        Update: {
          created_at?: string | null;
          feedback_id?: string;
          id?: string;
          user_id?: string;
          vote_type?: string;
        };
        Relationships: [
          {
            foreignKeyName: "feedback_votes_feedback_id_fkey";
            columns: ["feedback_id"];
            isOneToOne: false;
            referencedRelation: "feedback";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "feedback_votes_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      gdpr_config: {
        Row: {
          contact_email: string;
          cookie_expiry_days: number;
          created_at: string | null;
          data_protection_officer: string | null;
          enable_analytics: boolean;
          enable_consent_management: boolean;
          enable_cookie_banner: boolean;
          enable_data_requests: boolean;
          enable_marketing: boolean;
          enable_privacy_settings: boolean;
          id: string;
          privacy_policy_url: string | null;
          require_explicit_consent: boolean;
          terms_of_service_url: string | null;
          updated_at: string | null;
        };
        Insert: {
          contact_email: string;
          cookie_expiry_days?: number;
          created_at?: string | null;
          data_protection_officer?: string | null;
          enable_analytics?: boolean;
          enable_consent_management?: boolean;
          enable_cookie_banner?: boolean;
          enable_data_requests?: boolean;
          enable_marketing?: boolean;
          enable_privacy_settings?: boolean;
          id?: string;
          privacy_policy_url?: string | null;
          require_explicit_consent?: boolean;
          terms_of_service_url?: string | null;
          updated_at?: string | null;
        };
        Update: {
          contact_email?: string;
          cookie_expiry_days?: number;
          created_at?: string | null;
          data_protection_officer?: string | null;
          enable_analytics?: boolean;
          enable_consent_management?: boolean;
          enable_cookie_banner?: boolean;
          enable_data_requests?: boolean;
          enable_marketing?: boolean;
          enable_privacy_settings?: boolean;
          id?: string;
          privacy_policy_url?: string | null;
          require_explicit_consent?: boolean;
          terms_of_service_url?: string | null;
          updated_at?: string | null;
        };
        Relationships: [];
      };
      gdpr_consents: {
        Row: {
          consent_type: string;
          consent_version: string;
          created_at: string | null;
          granted: boolean;
          granted_at: string | null;
          id: string;
          ip_address: unknown;
          metadata: Json | null;
          revoked_at: string | null;
          updated_at: string | null;
          user_agent: string | null;
          user_id: string;
        };
        Insert: {
          consent_type: string;
          consent_version?: string;
          created_at?: string | null;
          granted?: boolean;
          granted_at?: string | null;
          id?: string;
          ip_address?: unknown;
          metadata?: Json | null;
          revoked_at?: string | null;
          updated_at?: string | null;
          user_agent?: string | null;
          user_id: string;
        };
        Update: {
          consent_type?: string;
          consent_version?: string;
          created_at?: string | null;
          granted?: boolean;
          granted_at?: string | null;
          id?: string;
          ip_address?: unknown;
          metadata?: Json | null;
          revoked_at?: string | null;
          updated_at?: string | null;
          user_agent?: string | null;
          user_id?: string;
        };
        Relationships: [];
      };
      group_members: {
        Row: {
          group_id: string;
          joined_at: string | null;
          role: string | null;
          user_id: string;
        };
        Insert: {
          group_id: string;
          joined_at?: string | null;
          role?: string | null;
          user_id: string;
        };
        Update: {
          group_id?: string;
          joined_at?: string | null;
          role?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "group_members_group_id_fkey";
            columns: ["group_id"];
            isOneToOne: false;
            referencedRelation: "groups";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "group_members_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      groups: {
        Row: {
          created_at: string | null;
          description: string | null;
          id: string;
          is_public: boolean | null;
          name: string;
          owner_id: string;
          updated_at: string | null;
        };
        Insert: {
          created_at?: string | null;
          description?: string | null;
          id?: string;
          is_public?: boolean | null;
          name: string;
          owner_id: string;
          updated_at?: string | null;
        };
        Update: {
          created_at?: string | null;
          description?: string | null;
          id?: string;
          is_public?: boolean | null;
          name?: string;
          owner_id?: string;
          updated_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "groups_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      imported_jobs: {
        Row: {
          company: string | null;
          created_at: string | null;
          description: string | null;
          error_message: string | null;
          external_id: string;
          id: string;
          imported_at: string | null;
          job_id: string | null;
          location: string | null;
          raw_data: Json;
          source: string;
          status: string;
          title: string;
          updated_at: string | null;
        };
        Insert: {
          company?: string | null;
          created_at?: string | null;
          description?: string | null;
          error_message?: string | null;
          external_id: string;
          id?: string;
          imported_at?: string | null;
          job_id?: string | null;
          location?: string | null;
          raw_data: Json;
          source?: string;
          status?: string;
          title: string;
          updated_at?: string | null;
        };
        Update: {
          company?: string | null;
          created_at?: string | null;
          description?: string | null;
          error_message?: string | null;
          external_id?: string;
          id?: string;
          imported_at?: string | null;
          job_id?: string | null;
          location?: string | null;
          raw_data?: Json;
          source?: string;
          status?: string;
          title?: string;
          updated_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "imported_jobs_job_id_fkey";
            columns: ["job_id"];
            isOneToOne: false;
            referencedRelation: "jobs";
            referencedColumns: ["id"];
          },
        ];
      };
      jobs: {
        Row: {
          closed_at: string | null;
          accommodation: boolean | null;
          apply_url: string | null;
          source: string | null;
          author_id: string;
          category: string;
          company: string;
          country: string | null;
          created_at: string | null;
          description: string;
          duration: string;
          employment_type: string | null;
          id: string;
          latitude: number | null;
          listed: boolean;
          location: string;
          longitude: number | null;
          perks: string[];
          relevant_at: string;
          salary: number;
          salary_amount: number | null;
          salary_currency: string | null;
          salary_frequency: string | null;
          tags: string[] | null;
          title: string;
          updated_at: string | null;
          valid_until: string | null;
        };
        Insert: {
          closed_at?: string | null;
          accommodation?: boolean | null;
          apply_url?: string | null;
          source?: string | null;
          author_id: string;
          category: string;
          company: string;
          country?: string | null;
          created_at?: string | null;
          description: string;
          duration: string;
          employment_type?: string | null;
          id?: string;
          latitude?: number | null;
          listed?: boolean;
          location: string;
          longitude?: number | null;
          perks?: string[];
          salary: number;
          salary_amount?: number | null;
          salary_currency?: string | null;
          salary_frequency?: string | null;
          tags?: string[] | null;
          title: string;
          updated_at?: string | null;
          valid_until?: string | null;
        };
        Update: {
          closed_at?: string | null;
          accommodation?: boolean | null;
          apply_url?: string | null;
          source?: string | null;
          author_id?: string;
          category?: string;
          company?: string;
          country?: string | null;
          created_at?: string | null;
          description?: string;
          duration?: string;
          employment_type?: string | null;
          id?: string;
          latitude?: number | null;
          listed?: boolean;
          location?: string;
          longitude?: number | null;
          perks?: string[];
          salary?: number;
          salary_amount?: number | null;
          salary_currency?: string | null;
          salary_frequency?: string | null;
          tags?: string[] | null;
          title?: string;
          updated_at?: string | null;
          valid_until?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "jobs_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      listing_locations: {
        Row: {
          city: string | null;
          country: string | null;
          created_at: string | null;
          id: string;
          is_primary: boolean | null;
          latitude: number | null;
          listing_id: string;
          longitude: number | null;
        };
        Insert: {
          city?: string | null;
          country?: string | null;
          created_at?: string | null;
          id?: string;
          is_primary?: boolean | null;
          latitude?: number | null;
          listing_id: string;
          longitude?: number | null;
        };
        Update: {
          city?: string | null;
          country?: string | null;
          created_at?: string | null;
          id?: string;
          is_primary?: boolean | null;
          latitude?: number | null;
          listing_id?: string;
          longitude?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "listing_locations_listing_id_fkey";
            columns: ["listing_id"];
            isOneToOne: false;
            referencedRelation: "listings";
            referencedColumns: ["id"];
          },
        ];
      };
      listing_offers: {
        Row: {
          buyer_id: string;
          created_at: string | null;
          currency: string | null;
          id: string;
          listing_id: string;
          message: string | null;
          offered_price: number;
          read_by_buyer: boolean | null;
          read_by_seller: boolean | null;
          status: string | null;
          updated_at: string | null;
          counter_at: string | null;
          counter_message: string | null;
          counter_price: number | null;
          seller_id: string | null;
        };
        Insert: {
          buyer_id: string;
          created_at?: string | null;
          currency?: string | null;
          id?: string;
          listing_id: string;
          message?: string | null;
          offered_price: number;
          read_by_buyer?: boolean | null;
          read_by_seller?: boolean | null;
          status?: string | null;
          updated_at?: string | null;
          counter_at?: string | null;
          counter_message?: string | null;
          counter_price?: number | null;
          seller_id?: string | null;
        };
        Update: {
          buyer_id?: string;
          created_at?: string | null;
          currency?: string | null;
          id?: string;
          listing_id?: string;
          message?: string | null;
          offered_price?: number;
          read_by_buyer?: boolean | null;
          read_by_seller?: boolean | null;
          status?: string | null;
          updated_at?: string | null;
          counter_at?: string | null;
          counter_message?: string | null;
          counter_price?: number | null;
          seller_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "listing_offers_buyer_id_fkey";
            columns: ["buyer_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "listing_offers_listing_id_fkey";
            columns: ["listing_id"];
            isOneToOne: false;
            referencedRelation: "listings";
            referencedColumns: ["id"];
          },
        ];
      };
      listing_promotions: {
        Row: {
          credit_id: string | null;
          ends_at: string;
          id: string;
          listing_id: string;
          live: boolean;
          order_id: string | null;
          starts_at: string;
        };
        Insert: {
          credit_id?: string | null;
          ends_at: string;
          id?: string;
          listing_id: string;
          live: boolean;
          order_id?: string | null;
          starts_at: string;
        };
        Update: {
          credit_id?: string | null;
          ends_at?: string;
          id?: string;
          listing_id?: string;
          live?: boolean;
          order_id?: string | null;
          starts_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "listing_promotions_listing_id_fkey";
            columns: ["listing_id"];
            isOneToOne: false;
            referencedRelation: "listings";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "listing_promotions_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: true;
            referencedRelation: "boost_orders";
            referencedColumns: ["id"];
          },
        ];
      };
      listing_sales: {
        Row: {
          created_at: string | null;
          currency: string | null;
          id: string;
          is_top: boolean | null;
          listing_id: string;
          price: number;
          status: string | null;
          top_until: string | null;
          updated_at: string | null;
        };
        Insert: {
          created_at?: string | null;
          currency?: string | null;
          id?: string;
          is_top?: boolean | null;
          listing_id: string;
          price: number;
          status?: string | null;
          top_until?: string | null;
          updated_at?: string | null;
        };
        Update: {
          created_at?: string | null;
          currency?: string | null;
          id?: string;
          is_top?: boolean | null;
          listing_id?: string;
          price?: number;
          status?: string | null;
          top_until?: string | null;
          updated_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "listing_sales_listing_id_fkey";
            columns: ["listing_id"];
            isOneToOne: false;
            referencedRelation: "listings";
            referencedColumns: ["id"];
          },
        ];
      };
      listing_transfer_notifications: {
        Row: {
          created_at: string | null;
          id: string;
          message: string;
          read: boolean | null;
          title: string;
          transfer_id: string;
          type: string;
          user_id: string;
        };
        Insert: {
          created_at?: string | null;
          id?: string;
          message: string;
          read?: boolean | null;
          title: string;
          transfer_id: string;
          type: string;
          user_id: string;
        };
        Update: {
          created_at?: string | null;
          id?: string;
          message?: string;
          read?: boolean | null;
          title?: string;
          transfer_id?: string;
          type?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "listing_transfer_notifications_transfer_id_fkey";
            columns: ["transfer_id"];
            isOneToOne: false;
            referencedRelation: "listing_transfers";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "listing_transfer_notifications_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      listing_transfers: {
        Row: {
          buyer_confirmed: boolean | null;
          buyer_email: string;
          buyer_id: string;
          completed_at: string | null;
          created_at: string | null;
          currency: string | null;
          final_price: number;
          id: string;
          listing_id: string;
          offer_id: string | null;
          seller_confirmed: boolean | null;
          seller_id: string;
          status: string | null;
          updated_at: string | null;
        };
        Insert: {
          buyer_confirmed?: boolean | null;
          buyer_email: string;
          buyer_id: string;
          completed_at?: string | null;
          created_at?: string | null;
          currency?: string | null;
          final_price: number;
          id?: string;
          listing_id: string;
          offer_id?: string | null;
          seller_confirmed?: boolean | null;
          seller_id: string;
          status?: string | null;
          updated_at?: string | null;
        };
        Update: {
          buyer_confirmed?: boolean | null;
          buyer_email?: string;
          buyer_id?: string;
          completed_at?: string | null;
          created_at?: string | null;
          currency?: string | null;
          final_price?: number;
          id?: string;
          listing_id?: string;
          offer_id?: string | null;
          seller_confirmed?: boolean | null;
          seller_id?: string;
          status?: string | null;
          updated_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "listing_transfers_buyer_id_fkey";
            columns: ["buyer_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "listing_transfers_listing_id_fkey";
            columns: ["listing_id"];
            isOneToOne: false;
            referencedRelation: "listings";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "listing_transfers_offer_id_fkey";
            columns: ["offer_id"];
            isOneToOne: false;
            referencedRelation: "listing_offers";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "listing_transfers_seller_id_fkey";
            columns: ["seller_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      listing_vehicle_details: {
        Row: {
          created_at: string | null;
          equipment: string[] | null;
          inspection_notes: string | null;
          inspection_valid_until: string | null;
          listing_id: string;
          make: string;
          mileage_km: number | null;
          model: string;
          updated_at: string | null;
          vin: string | null;
          year: number;
        };
        Insert: {
          created_at?: string | null;
          equipment?: string[] | null;
          inspection_notes?: string | null;
          inspection_valid_until?: string | null;
          listing_id: string;
          make: string;
          mileage_km?: number | null;
          model: string;
          updated_at?: string | null;
          vin?: string | null;
          year: number;
        };
        Update: {
          created_at?: string | null;
          equipment?: string[] | null;
          inspection_notes?: string | null;
          inspection_valid_until?: string | null;
          listing_id?: string;
          make?: string;
          mileage_km?: number | null;
          model?: string;
          updated_at?: string | null;
          vin?: string | null;
          year?: number;
        };
        Relationships: [
          {
            foreignKeyName: "listing_vehicle_details_listing_id_fkey";
            columns: ["listing_id"];
            isOneToOne: true;
            referencedRelation: "listings";
            referencedColumns: ["id"];
          },
        ];
      };
      listing_vins: {
        Row: { listing_id: string; vin: string };
        Insert: { listing_id: string; vin: string };
        Update: { listing_id?: string; vin?: string };
        Relationships: [
          {
            foreignKeyName: "listing_vins_listing_id_fkey";
            columns: ["listing_id"];
            isOneToOne: true;
            referencedRelation: "listings";
            referencedColumns: ["id"];
          },
        ];
      };
      listing_watch_hits: {
        Row: { created_at: string; listing_id: string; watch_id: string };
        Insert: { created_at?: string; listing_id: string; watch_id: string };
        Update: { created_at?: string; listing_id?: string; watch_id?: string };
        Relationships: [];
      };
      listing_watches: {
        Row: {
          armed_at: string;
          checked_at: string;
          kind: string;
          name: string | null;
          paused_at: string | null;
          country: string | null;
          perks: string[];
          duration: string | null;
          to_place: string | null;
          date_from: string | null;
          date_to: string | null;
          category: string | null;
          created_at: string;
          currency: string | null;
          id: string;
          last_used_at: string | null;
          max_price: number | null;
          owner_id: string;
          place: string | null;
          search: string | null;
        };
        Insert: {
          kind?: string;
          name?: string | null;
          country?: string | null;
          perks?: string[];
          duration?: string | null;
          to_place?: string | null;
          date_from?: string | null;
          date_to?: string | null;
          category?: string | null;
          created_at?: string;
          currency?: string | null;
          id?: string;
          last_used_at?: string | null;
          max_price?: number | null;
          owner_id: string;
          place?: string | null;
          search?: string | null;
        };
        Update: {
          name?: string | null;
          paused_at?: string | null;
          country?: string | null;
          perks?: string[];
          duration?: string | null;
          to_place?: string | null;
          date_from?: string | null;
          date_to?: string | null;
          category?: string | null;
          currency?: string | null;
          max_price?: number | null;
          place?: string | null;
          search?: string | null;
        };
        Relationships: [];
      };
      listings: {
        Row: {
          category: string;
          condition: string | null;
          created_at: string | null;
          description: string;
          id: string;
          owner_id: string;
          photos: string[] | null;
          status: string | null;
          title: string;
          updated_at: string | null;
        };
        Insert: {
          category: string;
          condition?: string | null;
          created_at?: string | null;
          description: string;
          id?: string;
          owner_id: string;
          photos?: string[] | null;
          status?: string | null;
          title: string;
          updated_at?: string | null;
        };
        Update: {
          category?: string;
          condition?: string | null;
          created_at?: string | null;
          description?: string;
          id?: string;
          owner_id?: string;
          photos?: string[] | null;
          status?: string | null;
          title?: string;
          updated_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "listings_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      member_contact: {
        Row: { user_id: string; language: string; unsubscribe_token: string };
        Insert: { user_id: string; language?: string };
        Update: { user_id?: string; language?: string };
        Relationships: [];
      };
      member_notifications: {
        Row: {
          id: string;
          user_id: string;
          subject: string;
          kind: string;
          params: Json;
          link: string;
          created_at: string;
          read_at: string | null;
          delivered_at: string | null;
          attempts: number;
        };
        Insert: never;
        Update: { read_at?: string | null };
        Relationships: [];
      };
      member_stays: {
        Row: {
          id: string;
          member_id: string;
          town: string;
          country_code: string;
          from_date: string;
          to_date: string;
          note: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          member_id: string;
          town: string;
          country_code: string;
          from_date: string;
          to_date: string;
          note?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          member_id?: string;
          town?: string;
          country_code?: string;
          from_date?: string;
          to_date?: string;
          note?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      messages: {
        Row: {
          attachments: Json | null;
          conversation_id: string;
          created_at: string | null;
          id: string;
          read_by: string[] | null;
          sender_id: string;
          text: string;
        };
        Insert: {
          attachments?: Json | null;
          conversation_id: string;
          created_at?: string | null;
          id?: string;
          read_by?: string[] | null;
          sender_id: string;
          text: string;
        };
        Update: {
          attachments?: Json | null;
          conversation_id?: string;
          created_at?: string | null;
          id?: string;
          read_by?: string[] | null;
          sender_id?: string;
          text?: string;
        };
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey";
            columns: ["conversation_id"];
            isOneToOne: false;
            referencedRelation: "conversations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "messages_sender_id_fkey";
            columns: ["sender_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      privacy_policy_versions: {
        Row: {
          created_at: string | null;
          effective_date: string;
          id: string;
          last_updated: string | null;
          sections: Json | null;
          updated_at: string | null;
          version: string;
        };
        Insert: {
          created_at?: string | null;
          effective_date: string;
          id?: string;
          last_updated?: string | null;
          sections?: Json | null;
          updated_at?: string | null;
          version: string;
        };
        Update: {
          created_at?: string | null;
          effective_date?: string;
          id?: string;
          last_updated?: string | null;
          sections?: Json | null;
          updated_at?: string | null;
          version?: string;
        };
        Relationships: [];
      };
      privacy_settings: {
        Row: {
          allow_analytics: boolean;
          allow_communications: boolean;
          allow_cookies: boolean;
          allow_data_processing: boolean;
          allow_marketing: boolean;
          allow_third_party: boolean;
          created_at: string | null;
          last_updated: string | null;
          updated_at: string | null;
          user_id: string;
        };
        Insert: {
          allow_analytics?: boolean;
          allow_communications?: boolean;
          allow_cookies?: boolean;
          allow_data_processing?: boolean;
          allow_marketing?: boolean;
          allow_third_party?: boolean;
          created_at?: string | null;
          last_updated?: string | null;
          updated_at?: string | null;
          user_id: string;
        };
        Update: {
          allow_analytics?: boolean;
          allow_communications?: boolean;
          allow_cookies?: boolean;
          allow_data_processing?: boolean;
          allow_marketing?: boolean;
          allow_third_party?: boolean;
          created_at?: string | null;
          last_updated?: string | null;
          updated_at?: string | null;
          user_id?: string;
        };
        Relationships: [];
      };
      employer_verifications: {
        Row: {
          id: string;
          member_id: string;
          name: string;
          town: string;
          country_code: string;
          name_key: string;
          town_key: string;
          register_url: string;
          website: string | null;
          position: string;
          note: string | null;
          status: string;
          reason: string | null;
          decided_at: string | null;
          created_at: string;
          updated_at: string;
        };
        // Only through request_, withdraw_ and decide_employer_check().
        Insert: never;
        Update: never;
        Relationships: [];
      };
      employer_verification_events: {
        Row: {
          id: number;
          verification_id: string;
          business: string;
          actor_id: string | null;
          action: string;
          reason: string | null;
          created_at: string;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      profile_visibility: {
        Row: {
          user_id: string;
          show_deals: boolean;
          show_travel: boolean;
          show_work: boolean;
          show_volunteer: boolean;
          show_skills: boolean;
          show_logs: boolean;
          show_checked: boolean;
          in_search: boolean;
        };
        Insert: {
          user_id: string;
          show_deals?: boolean;
          show_travel?: boolean;
          show_work?: boolean;
          show_volunteer?: boolean;
          show_skills?: boolean;
          show_logs?: boolean;
          show_checked?: boolean;
          in_search?: boolean;
        };
        Update: {
          user_id?: string;
          show_deals?: boolean;
          show_travel?: boolean;
          show_work?: boolean;
          show_volunteer?: boolean;
          show_skills?: boolean;
          show_logs?: boolean;
          show_checked?: boolean;
          in_search?: boolean;
        };
        Relationships: [];
      };
      reports: {
        Row: {
          id: string;
          reporter_id: string | null;
          target_type: string;
          target_id: string;
          target_owner: string | null;
          reason: string;
          details: string | null;
          link: string;
          evidence: Json;
          status: string;
          created_at: string;
          updated_at: string;
        };
        // Only through create_report() and decide_report().
        Insert: never;
        Update: never;
        Relationships: [];
      };
      report_events: {
        Row: {
          id: number;
          report_id: string;
          actor_id: string | null;
          action: string;
          note: string | null;
          created_at: string;
        };
        Insert: never;
        Update: never;
        Relationships: [
          {
            foreignKeyName: "report_events_report_id_fkey";
            columns: ["report_id"];
            isOneToOne: false;
            referencedRelation: "reports";
            referencedColumns: ["id"];
          },
        ];
      };
      reviews: {
        Row: {
          comment: string | null;
          context_id: string | null;
          context_type: string | null;
          created_at: string | null;
          id: string;
          rating: number;
          reviewed_id: string;
          reviewer_id: string;
          updated_at: string | null;
          verified: boolean;
          hidden_at: string | null;
        };
        Insert: {
          comment?: string | null;
          context_id?: string | null;
          context_type?: string | null;
          created_at?: string | null;
          id?: string;
          rating: number;
          reviewed_id: string;
          reviewer_id: string;
          updated_at?: string | null;
          verified?: boolean;
          hidden_at?: string | null;
        };
        Update: {
          comment?: string | null;
          context_id?: string | null;
          context_type?: string | null;
          created_at?: string | null;
          id?: string;
          rating?: number;
          reviewed_id?: string;
          reviewer_id?: string;
          updated_at?: string | null;
          verified?: boolean;
          hidden_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "reviews_reviewed_id_fkey";
            columns: ["reviewed_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reviews_reviewer_id_fkey";
            columns: ["reviewer_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      listing_rentals: {
        Row: {
          listing_id: string;
          active: boolean;
          price_per_day: number;
          deposit: number;
          currency: string;
          min_days: number;
          max_days: number;
          available_from: string | null;
          available_to: string | null;
          conditions: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: never;
        Update: never;
        Relationships: [
          {
            foreignKeyName: "listing_rentals_listing_id_fkey";
            columns: ["listing_id"];
            isOneToOne: true;
            referencedRelation: "listings";
            referencedColumns: ["id"];
          },
        ];
      };
      rental_periods: {
        Row: {
          id: string;
          listing_id: string;
          first_day: string;
          last_day: string;
          rental_id: string | null;
          created_at: string;
        };
        Insert: {
          listing_id: string;
          first_day: string;
          last_day: string;
        };
        Update: never;
        Relationships: [
          {
            foreignKeyName: "rental_periods_listing_id_fkey";
            columns: ["listing_id"];
            isOneToOne: false;
            referencedRelation: "listings";
            referencedColumns: ["id"];
          },
        ];
      };
      rental_events: {
        Row: {
          id: number;
          rental_id: string | null;
          listing_id: string | null;
          actor_id: string | null;
          action: string;
          details: Json | null;
          created_at: string;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      rentals: {
        Row: {
          id: string;
          listing_id: string | null;
          owner_id: string | null;
          borrower_id: string | null;
          conditions: string | null;
          title: string;
          first_day: string;
          last_day: string;
          price_per_day: number;
          deposit: number;
          currency: string;
          total_price: number;
          status: string;
          status_since: string;
          message: string | null;
          handover_note: string | null;
          created_at: string;
        };
        Insert: never;
        Update: never;
        Relationships: [
          {
            foreignKeyName: "rentals_listing_id_fkey";
            columns: ["listing_id"];
            isOneToOne: false;
            referencedRelation: "listings";
            referencedColumns: ["id"];
          },
        ];
      };
      ride_requests: {
        Row: {
          id: string;
          ride_id: string;
          member_id: string;
          seats: number;
          message: string | null;
          status: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          ride_id: string;
          member_id: string;
          seats: number;
          message?: string | null;
          status?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          ride_id?: string;
          member_id?: string;
          seats?: number;
          message?: string | null;
          status?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "ride_requests_ride_id_fkey";
            columns: ["ride_id"];
            isOneToOne: false;
            referencedRelation: "rides";
            referencedColumns: ["id"];
          },
        ];
      };
      rides: {
        Row: {
          id: string;
          driver_id: string;
          from_town: string;
          to_town: string;
          country_code: string;
          departure_date: string;
          departure_time: string;
          seats: number;
          seats_taken: number;
          contribution: number | null;
          currency: string | null;
          note: string | null;
          cancelled_at: string | null;
          created_at: string;
          from_key: string;
          to_key: string;
        };
        Insert: {
          id?: string;
          driver_id: string;
          from_town: string;
          to_town: string;
          country_code: string;
          departure_date: string;
          departure_time: string;
          seats: number;
          contribution?: number | null;
          currency?: string | null;
          note?: string | null;
          cancelled_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          driver_id?: string;
          from_town?: string;
          to_town?: string;
          country_code?: string;
          departure_date?: string;
          departure_time?: string;
          seats?: number;
          contribution?: number | null;
          currency?: string | null;
          note?: string | null;
          cancelled_at?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      travel_log_reactions: {
        Row: {
          created_at: string;
          emoji: string;
          id: string;
          log_id: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          emoji: string;
          id?: string;
          log_id: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          emoji?: string;
          id?: string;
          log_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "travel_log_reactions_log_id_fkey";
            columns: ["log_id"];
            isOneToOne: false;
            referencedRelation: "travel_logs";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "travel_log_reactions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      travel_logs: {
        Row: {
          content: string | null;
          created_at: string | null;
          id: string;
          location: string | null;
          photos: string[] | null;
          title: string;
          updated_at: string | null;
          user_id: string;
          visibility: string | null;
        };
        Insert: {
          content?: string | null;
          created_at?: string | null;
          id?: string;
          location?: string | null;
          photos?: string[] | null;
          title: string;
          updated_at?: string | null;
          user_id: string;
          visibility?: string | null;
        };
        Update: {
          content?: string | null;
          created_at?: string | null;
          id?: string;
          location?: string | null;
          photos?: string[] | null;
          title?: string;
          updated_at?: string | null;
          user_id?: string;
          visibility?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "travel_logs_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      travel_plans: {
        Row: {
          created_at: string | null;
          destinations: string[] | null;
          end_date: string | null;
          id: string;
          itinerary: Json | null;
          notes: string | null;
          owner_id: string;
          participant_ids: string[] | null;
          start_date: string | null;
          title: string;
          updated_at: string | null;
          visibility: string | null;
        };
        Insert: {
          created_at?: string | null;
          destinations?: string[] | null;
          end_date?: string | null;
          id?: string;
          itinerary?: Json | null;
          notes?: string | null;
          owner_id: string;
          participant_ids?: string[] | null;
          start_date?: string | null;
          title: string;
          updated_at?: string | null;
          visibility?: string | null;
        };
        Update: {
          created_at?: string | null;
          destinations?: string[] | null;
          end_date?: string | null;
          id?: string;
          itinerary?: Json | null;
          notes?: string | null;
          owner_id?: string;
          participant_ids?: string[] | null;
          start_date?: string | null;
          title?: string;
          updated_at?: string | null;
          visibility?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "travel_plans_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      travel_plan_members: {
        Row: {
          plan_id: string;
          user_id: string;
          role: string;
          joined_at: string;
        };
        // Through set_plan_member(), accept_plan_invite() and leave_travel_plan().
        Insert: never;
        Update: never;
        Relationships: [];
      };
      travel_plan_stops: {
        Row: {
          id: string;
          plan_id: string;
          position: number;
          day: string | null;
          title: string;
          place: string | null;
          note: string | null;
          link: string | null;
          cost: number | null;
          currency: string | null;
          version: number;
          updated_at: string;
        };
        // Through save_, move_ and delete_plan_stop().
        Insert: never;
        Update: never;
        Relationships: [];
      };
      travel_plan_changes: {
        Row: {
          id: number;
          plan_id: string;
          actor_id: string | null;
          action: string;
          subject: string | null;
          fields: string[];
          created_at: string;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      travel_plan_links: {
        Row: {
          id: string;
          plan_id: string;
          kind: string;
          role: string | null;
          token_hash: string;
          expires_at: string;
          created_at: string;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      trip_contacts: {
        Row: {
          plan_id: string;
          name: string;
          phone: string;
          note: string | null;
        };
        Insert: {
          plan_id: string;
          name: string;
          phone: string;
          note?: string | null;
        };
        Update: { name?: string; phone?: string; note?: string | null };
        Relationships: [];
      };
      travel_plan_finances: {
        Row: {
          plan_id: string;
          currency: string;
          estimated_total: number | null;
          estimated_per_person: number | null;
          split_method: string;
          shared_costs: string | null;
          individual_costs: string | null;
          deposit_amount: number | null;
          deposit_due: string | null;
          settlement_note: string | null;
          public_note: string | null;
          share_budget: boolean;
          updated_at: string;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      member_experiences: {
        Row: {
          id: string;
          member_id: string;
          section: string;
          title: string;
          country_code: string | null;
          from_year: number | null;
          to_year: number | null;
          details: string | null;
          created_at: string;
          updated_at: string;
          hidden_at: string | null;
        };
        Insert: {
          section: string;
          title: string;
          country_code?: string | null;
          from_year?: number | null;
          to_year?: number | null;
          details?: string | null;
        };
        Update: {
          section?: string;
          title?: string;
          country_code?: string | null;
          from_year?: number | null;
          to_year?: number | null;
          details?: string | null;
        };
        Relationships: [];
      };
      question_revisions: {
        Row: {
          id: number;
          question_id: string;
          post_id: string;
          author_id: string | null;
          title: string | null;
          body: string | null;
          created_at: string;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      newsletter_subscribers: {
        Row: {
          id: string;
          email: string;
          source: string | null;
          user_id: string | null;
          created_at: string;
          unsubscribe_token: string;
          unsubscribed_at: string | null;
        };
        Insert: {
          id?: string;
          email: string;
          source?: string | null;
          user_id?: string | null;
          created_at?: string;
          unsubscribe_token?: string;
          unsubscribed_at?: string | null;
        };
        Update: {
          id?: string;
          email?: string;
          source?: string | null;
          user_id?: string | null;
          created_at?: string;
          unsubscribe_token?: string;
          unsubscribed_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "newsletter_subscribers_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      promotion_credits: {
        Row: {
          created_at: string;
          days: number;
          expires_at: string;
          id: string;
          listing_id: string | null;
          member_id: string;
          reason: string;
          referral_id: string | null;
          used_at: string | null;
        };
        Insert: {
          created_at?: string;
          days: number;
          expires_at?: string;
          id?: string;
          listing_id?: string | null;
          member_id: string;
          reason: string;
          referral_id?: string | null;
          used_at?: string | null;
        };
        Update: {
          created_at?: string;
          days?: number;
          expires_at?: string;
          id?: string;
          listing_id?: string | null;
          member_id?: string;
          reason?: string;
          referral_id?: string | null;
          used_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "promotion_credits_listing_id_fkey";
            columns: ["listing_id"];
            isOneToOne: false;
            referencedRelation: "listings";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "promotion_credits_member_id_fkey";
            columns: ["member_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      referrals: {
        Row: {
          id: string;
          referrer_id: string;
          referred_user_id: string;
          code: string | null;
          created_at: string;
          qualified_at: string | null;
          rewarded: boolean;
        };
        Insert: {
          id?: string;
          referrer_id: string;
          referred_user_id: string;
          code?: string | null;
          created_at?: string;
          qualified_at?: string | null;
          rewarded?: boolean;
        };
        Update: {
          id?: string;
          referrer_id?: string;
          referred_user_id?: string;
          code?: string | null;
          created_at?: string;
          qualified_at?: string | null;
          rewarded?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: "referrals_referrer_id_fkey";
            columns: ["referrer_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "referrals_referred_user_id_fkey";
            columns: ["referred_user_id"];
            isOneToOne: true;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      user_favorites: {
        Row: {
          id: string;
          user_id: string;
          item_type: string;
          item_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          item_type: string;
          item_id: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          item_type?: string;
          item_id?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "user_favorites_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      user_settings: {
        Row: {
          created_at: string | null;
          id: string;
          notifications: Json | null;
          preferences: Json | null;
          privacy: Json | null;
          updated_at: string | null;
          user_id: string | null;
        };
        Insert: {
          created_at?: string | null;
          id?: string;
          notifications?: Json | null;
          preferences?: Json | null;
          privacy?: Json | null;
          updated_at?: string | null;
          user_id?: string | null;
        };
        Update: {
          created_at?: string | null;
          id?: string;
          notifications?: Json | null;
          preferences?: Json | null;
          privacy?: Json | null;
          updated_at?: string | null;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "user_settings_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      users: {
        Row: {
          bio: string | null;
          created_at: string | null;
          date_of_birth: string | null;
          deleted_at: string | null;
          display_name: string | null;
          email: string;
          first_name: string | null;
          id: string;
          is_visible_in_community: boolean | null;
          last_login: string | null;
          last_name: string | null;
          location: string | null;
          name: string;
          nationality: string | null;
          profile_data: Json | null;
          profile_picture: string | null;
          role: string | null;
          travel_experience: string | null;
          updated_at: string | null;
        };
        Insert: {
          bio?: string | null;
          created_at?: string | null;
          date_of_birth?: string | null;
          deleted_at?: string | null;
          display_name?: string | null;
          email: string;
          first_name?: string | null;
          id?: string;
          is_visible_in_community?: boolean | null;
          last_login?: string | null;
          last_name?: string | null;
          location?: string | null;
          name: string;
          nationality?: string | null;
          profile_data?: Json | null;
          profile_picture?: string | null;
          role?: string | null;
          travel_experience?: string | null;
          updated_at?: string | null;
        };
        Update: {
          bio?: string | null;
          created_at?: string | null;
          date_of_birth?: string | null;
          deleted_at?: string | null;
          display_name?: string | null;
          email?: string;
          first_name?: string | null;
          id?: string;
          is_visible_in_community?: boolean | null;
          last_login?: string | null;
          last_name?: string | null;
          location?: string | null;
          name?: string;
          nationality?: string | null;
          profile_data?: Json | null;
          profile_picture?: string | null;
          role?: string | null;
          travel_experience?: string | null;
          updated_at?: string | null;
        };
        Relationships: [];
      };
    };
    Views: {
      public_employer_reviews: {
        Row: {
          id: string;
          employer_slug: string;
          worked_from: string;
          worked_to: string;
          role: string;
          rating_pay: number;
          rating_conditions: number;
          rating_accommodation: number | null;
          would_return: boolean;
          text: string;
          employer_reply: string | null;
          approved_at: string;
          author_name: string | null;
        };
        Relationships: [];
      };
      public_questions: {
        Row: {
          id: string;
          title: string;
          body: string | null;
          country_code: string;
          place: string | null;
          context: string | null;
          tags: string[];
          language: string;
          accepted_answer_id: string | null;
          answer_count: number;
          search: string;
          created_at: string;
          updated_at: string;
          edited_at: string | null;
          author_id: string | null;
          author_name: string | null;
          mine: boolean;
          top_answers: Json;
        };
        Relationships: [];
      };
      public_answers: {
        Row: {
          id: string;
          question_id: string;
          body: string;
          created_at: string;
          edited_at: string | null;
          author_id: string | null;
          author_name: string | null;
          mine: boolean;
          helpful: number;
          voted: boolean;
          log_id: string | null;
          log_title: string | null;
        };
        Relationships: [];
      };
      public_question_comments: {
        Row: {
          id: string;
          question_id: string;
          body: string;
          created_at: string;
          edited_at: string | null;
          author_id: string | null;
          author_name: string | null;
          mine: boolean;
          answer_id: string | null;
        };
        Relationships: [];
      };
      public_employers: {
        Row: {
          id: string;
          slug: string;
          name: string;
          town: string;
          country_code: string;
          kind: string;
          review_count: number;
          rating: number;
          rating_pay: number;
          rating_conditions: number;
          rating_accommodation: number | null;
          would_return_count: number;
          updated_at: string;
        };
        Relationships: [];
      };
    };
    Functions: {
      request_employer_check: {
        Args: {
          p_name: string;
          p_town: string;
          p_country: string;
          p_register_url: string;
          p_position: string;
          p_website?: string;
          p_note?: string;
          p_id?: string;
        };
        Returns: string;
      };
      withdraw_employer_check: { Args: { p_id: string }; Returns: undefined };
      decide_employer_check: {
        Args: {
          p_id: string;
          p_seen: string;
          p_status: string;
          p_reason?: string;
        };
        Returns: undefined;
      };
      job_checked_since: { Args: { p_job: string }; Returns: string | null };
      checked_employers: {
        Args: never;
        Returns: { slug: string; checked_since: string }[];
      };
      job_signals: {
        Args: never;
        Returns: {
          job_id: string;
          title: string;
          company: string;
          author_id: string;
          created_at: string;
          signal: string;
          detail: string;
        }[];
      };
      member_trust: {
        Args: { p_member: string };
        Returns: {
          member_since: string;
          email_confirmed: boolean;
          deals: number | null;
          deal_partners: number | null;
          rating: number | null;
          rating_count: number;
          stars: number[];
        }[];
      };
      member_reviews: {
        Args: { p_member: string; p_limit?: number };
        Returns: {
          id: string;
          rating: number;
          comment: string | null;
          deal: string;
          created_at: string;
        }[];
      };
      create_report: {
        Args: {
          p_type: string;
          p_id: string;
          p_reason: string;
          p_details?: string;
        };
        Returns: boolean;
      };
      admin_overview: { Args: never; Returns: Json };
      admin_members: {
        Args: { p_search?: string; p_filter?: string; p_page?: number };
        Returns: {
          id: string;
          name: string;
          picture: string | null;
          role: string;
          created_at: string;
          last_login: string | null;
          blocked: boolean;
          blocked_until: string | null;
          open_reports: number;
          total: number;
        }[];
      };
      admin_member: { Args: { p_member: string }; Returns: Json };
      admin_content: {
        Args: {
          p_type: string;
          p_state?: string;
          p_search?: string;
          p_member?: string;
          p_page?: number;
        };
        Returns: {
          id: string;
          owner_id: string | null;
          owner_name: string | null;
          title: string | null;
          body: string | null;
          created_at: string;
          state: string;
          link: string;
          reason: string | null;
          total: number;
          photos: string[] | null;
        }[];
      };
      admin_photos_to_delete: {
        Args: Record<string, never>;
        Returns: { bucket: string; name: string }[];
      };
      admin_remove_photos: {
        Args: {
          p_type: string;
          p_id: string;
          p_photos: string[];
          p_reason: string;
        };
        Returns: undefined;
      };
      admin_hide: {
        Args: { p_type: string; p_id: string; p_reason: string };
        Returns: undefined;
      };
      admin_restore: {
        Args: { p_type: string; p_id: string; p_note?: string };
        Returns: undefined;
      };
      admin_block_member: {
        Args: {
          p_member: string;
          p_reason: string;
          p_days?: number;
          p_note?: string;
          p_hide_content?: boolean;
        };
        Returns: undefined;
      };
      admin_unblock_member: {
        Args: { p_member: string; p_note?: string };
        Returns: undefined;
      };
      admin_set_role: {
        Args: { p_member: string; p_role: string; p_note?: string };
        Returns: undefined;
      };
      admin_clean_profile: {
        Args: { p_member: string; p_parts: string[]; p_reason: string };
        Returns: undefined;
      };
      admin_messages: {
        Args: { p_status?: string; p_page?: number };
        Returns: {
          id: string;
          name: string;
          email: string;
          subject: string;
          message: string;
          status: string;
          user_id: string | null;
          created_at: string;
          total: number;
        }[];
      };
      admin_set_message: {
        Args: { p_id: string; p_status: string };
        Returns: undefined;
      };
      admin_feedback: {
        Args: { p_state?: string; p_page?: number };
        Returns: {
          id: string;
          user_id: string;
          user_name: string | null;
          type: string;
          category: string | null;
          title: string;
          description: string;
          status: string;
          page_url: string | null;
          created_at: string;
          votes: number;
          comments: number;
          hidden: boolean;
          total: number;
        }[];
      };
      admin_set_feedback: {
        Args: { p_id: string; p_status: string };
        Returns: undefined;
      };
      admin_history: {
        Args: { p_member?: string; p_page?: number };
        Returns: {
          id: number;
          actor_id: string | null;
          actor_name: string | null;
          action: string;
          target_type: string;
          target_id: string | null;
          member_id: string | null;
          member_name: string | null;
          title: string | null;
          note: string | null;
          created_at: string;
          total: number;
        }[];
      };
      decide_report: {
        Args: {
          p_report: string;
          p_seen: string;
          p_status: string;
          p_note?: string;
          p_take_down?: boolean;
          p_reason?: string;
        };
        Returns: undefined;
      };
      employer_for_job: {
        Args: { p_company: string; p_country?: string; p_location?: string };
        Returns: { slug: string; rating: number; review_count: number }[];
      };
      match_employers: {
        Args: { p_name: string; p_country?: string };
        Returns: {
          slug: string;
          name: string;
          town: string;
          country_code: string;
          kind: string;
        }[];
      };
      save_employer_review: {
        Args: {
          p_worked_from: string;
          p_worked_to: string;
          p_role: string;
          p_rating_pay: number;
          p_rating_conditions: number;
          p_would_return: boolean;
          p_text: string;
          p_rating_accommodation?: number;
          p_show_name?: boolean;
          p_review_id?: string;
          p_employer_slug?: string;
          p_name?: string;
          p_town?: string;
          p_country?: string;
          p_kind?: string;
        };
        Returns: string;
      };
      moderate_employer_review: {
        Args: {
          p_review_id: string;
          p_seen: string;
          p_status: string;
          p_reason?: string;
          p_reply?: string;
        };
        Returns: undefined;
      };
      set_rental_offer: {
        Args: {
          p_active: boolean;
          p_available_from?: string;
          p_available_to?: string;
          p_conditions?: string;
          p_currency: string;
          p_deposit: number;
          p_listing: string;
          p_max_days: number;
          p_min_days: number;
          p_price_per_day: number;
        };
        Returns: undefined;
      };
      rental_busy_days: {
        Args: { p_listing: string };
        Returns: { first_day: string; last_day: string }[];
      };
      request_rental: {
        Args: {
          p_currency: string;
          p_deposit: number;
          p_first_day: string;
          p_last_day: string;
          p_listing: string;
          p_message?: string;
          p_price_per_day: number;
        };
        Returns: string;
      };
      change_rental_days: {
        Args: {
          p_currency: string;
          p_deposit: number;
          p_first_day: string;
          p_last_day: string;
          p_price_per_day: number;
          p_rental: string;
        };
        Returns: undefined;
      };
      answer_rental: {
        Args: {
          p_accept: boolean;
          p_currency: string;
          p_deposit: number;
          p_first_day: string;
          p_handover_note?: string;
          p_last_day: string;
          p_price_per_day: number;
          p_rental: string;
        };
        Returns: undefined;
      };
      reserve_rental_photo: {
        Args: { p_rental: string; p_stage: string };
        Returns: string;
      };
      cancel_rental: { Args: { p_rental: string }; Returns: undefined };
      set_rental_handover: {
        Args: { p_note: string; p_rental: string };
        Returns: undefined;
      };
      advance_rental: {
        Args: { p_rental: string; p_to: string };
        Returns: undefined;
      };
      answer_ride_request: {
        Args: { p_accept: boolean; p_request_id: string };
        Returns: undefined;
      };
      people_nearby: {
        Args: {
          p_country: string;
          p_from: string;
          p_to: string;
          p_town: string;
        };
        Returns: {
          from_date: string;
          member_id: string;
          name: string;
          note: string | null;
          picture: string | null;
          stay_id: string;
          to_date: string;
        }[];
      };
      ride_people: {
        Args: { p_ride_ids: string[] };
        Returns: {
          member_id: string;
          name: string;
          picture: string | null;
          ride_id: string;
        }[];
      };
      withdraw_ride_request: {
        Args: { p_request_id: string };
        Returns: undefined;
      };
      accept_offer: {
        Args: { p_currency?: string; p_offer_id: string; p_price: number };
        Returns: string;
      };
      member_portfolio: {
        Args: { p_member: string };
        Returns: {
          entries: {
            id: string;
            section: "travel" | "work" | "volunteer" | "skills";
            title: string;
            country_code: string | null;
            from_year: number | null;
            to_year: number | null;
            details: string | null;
          }[];
          logs: { id: string; title: string }[];
          checked: {
            name: string;
            town: string;
            country_code: string;
            position: string;
          }[];
          in_search: boolean;
        }[];
      };
      save_question: {
        Args: {
          p_id: string | null;
          p_title: string;
          p_country: string;
          p_body?: string | null;
          p_place?: string | null;
          p_context?: string | null;
          p_tags?: string[];
          p_language?: string;
        };
        Returns: string;
      };
      save_answer: {
        Args: {
          p_id: string | null;
          p_question: string;
          p_body: string;
          p_log?: string | null;
        };
        Returns: undefined;
      };
      save_question_comment: {
        Args: {
          p_id: string | null;
          p_question: string;
          p_answer: string | null;
          p_body: string;
        };
        Returns: undefined;
      };
      delete_question_post: {
        Args: { p_kind: string; p_id: string };
        Returns: undefined;
      };
      vote_answer: {
        Args: { p_answer: string; p_helpful: boolean };
        Returns: undefined;
      };
      accept_answer: {
        Args: { p_question: string; p_answer: string | null };
        Returns: undefined;
      };
      save_plan_stop: {
        Args: {
          p_plan: string;
          p_id: string;
          p_version: number | null;
          p_title: string;
          p_day?: string | null;
          p_place?: string | null;
          p_note?: string | null;
          p_link?: string | null;
          p_cost?: number | null;
          p_currency?: string | null;
        };
        Returns: undefined;
      };
      delete_plan_stop: {
        Args: { p_id: string; p_version: number };
        Returns: undefined;
      };
      move_plan_stop: {
        Args: { p_id: string; p_up: boolean };
        Returns: undefined;
      };
      set_plan_member: {
        Args: { p_plan: string; p_user: string; p_role: string | null };
        Returns: undefined;
      };
      create_plan_link: {
        Args: {
          p_plan: string;
          p_kind: string;
          p_days: number;
          p_role?: string | null;
        };
        Returns: string;
      };
      revoke_plan_link: { Args: { p_id: string }; Returns: undefined };
      plan_invite: {
        Args: { p_secret: string };
        Returns: {
          plan_id: string;
          title: string;
          invited_by: string;
          role: string;
        }[];
      };
      accept_invite: { Args: { p_code?: string }; Returns: boolean };
      use_promotion_credit: {
        Args: { p_credit: string; p_listing: string };
        Returns: string;
      };
      settle_invites: { Args: never; Returns: number };
      accept_plan_invite: { Args: { p_secret: string }; Returns: string };
      save_trip_finances: {
        Args: {
          p_plan: string;
          p_currency: string;
          p_estimated_total?: number | null;
          p_estimated_per_person?: number | null;
          p_split_method?: string;
          p_shared_costs?: string | null;
          p_individual_costs?: string | null;
          p_deposit_amount?: number | null;
          p_deposit_due?: string | null;
          p_settlement_note?: string | null;
          p_public_note?: string | null;
          p_share_budget?: boolean;
        };
        Returns: undefined;
      };
      shared_trip: { Args: { p_secret: string }; Returns: Json };
      leave_travel_plan: { Args: { p_plan_id: string }; Returns: undefined };
      my_blocked_members: {
        Args: never;
        Returns: { id: string; name: string }[];
      };
      remove_job: { Args: { p_job_id: string }; Returns: undefined };
      delete_my_account: { Args: never; Returns: undefined };
      export_my_data: { Args: never; Returns: Json };
      save_push_subscription: {
        Args: { p_endpoint: string };
        Returns: undefined;
      };
      delete_push_subscription: {
        Args: { p_endpoint: string };
        Returns: undefined;
      };
      job_facets: {
        Args: never;
        Returns: { facet: string; value: string; jobs: number }[];
      };
      subscribe_newsletter: {
        Args: { p_email: string; p_source: string; p_filters?: Json };
        Returns: string;
      };
      get_referral_count: {
        Args: { uid: string };
        Returns: number;
      };
      get_my_profile: {
        Args: never;
        Returns: Database["public"]["Tables"]["users"]["Row"][];
      };
      get_user_profile: {
        Args: { p_user_id: string };
        Returns: Database["public"]["Tables"]["users"]["Row"][];
      };
      get_applicant_contacts: {
        Args: { p_job_id: string };
        Returns: { applicant_id: string; email: string }[];
      };
      get_public_profiles: {
        Args: { result_limit?: number };
        Returns: {
          bio: string | null;
          created_at: string | null;
          date_of_birth: string | null;
          deleted_at: string | null;
          display_name: string | null;
          email: string;
          first_name: string | null;
          id: string;
          is_visible_in_community: boolean | null;
          last_login: string | null;
          last_name: string | null;
          location: string | null;
          name: string;
          nationality: string | null;
          profile_data: Json | null;
          profile_picture: string | null;
          role: string | null;
          travel_experience: string | null;
          updated_at: string | null;
        }[];
        SetofOptions: {
          from: "*";
          to: "users";
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      get_user_rating: {
        Args: { user_uuid: string };
        Returns: {
          average_rating: number;
          review_count: number;
        }[];
      };
      is_admin: { Args: { user_id: string }; Returns: boolean };
      mark_messages_read:
        | {
            Args: { p_conversation_id: string; p_user_id: string };
            Returns: undefined;
          }
        | {
            Args: { p_conversation_id: string; p_user_id: string };
            Returns: undefined;
          };
      mark_offer_read_by_buyer: {
        Args: { p_buyer_id: string; p_offer_id: string };
        Returns: undefined;
      };
      mark_offer_read_by_seller: {
        Args: { p_offer_id: string; p_seller_id: string };
        Returns: undefined;
      };
      search_users: {
        Args: { result_limit?: number; search_term: string };
        Returns: {
          bio: string | null;
          created_at: string | null;
          date_of_birth: string | null;
          deleted_at: string | null;
          display_name: string | null;
          email: string;
          first_name: string | null;
          id: string;
          is_visible_in_community: boolean | null;
          last_login: string | null;
          last_name: string | null;
          location: string | null;
          name: string;
          nationality: string | null;
          profile_data: Json | null;
          profile_picture: string | null;
          role: string | null;
          travel_experience: string | null;
          updated_at: string | null;
        }[];
        SetofOptions: {
          from: "*";
          to: "users";
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  "public"
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;
