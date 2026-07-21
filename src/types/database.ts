export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          full_name: string;
          phone: string | null;
          avatar_url: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Record<string, unknown>;
        Update: Record<string, unknown>;
        Relationships: [];
      };
      platform_admins: {
        Row: {
          user_id: string;
          created_at: string;
        };
        Insert: Record<string, unknown>;
        Update: Record<string, unknown>;
        Relationships: [];
      };
      society_memberships: {
        Row: {
          id: string;
          society_id: string;
          user_id: string;
          role: "resident" | "staff" | "admin";
          status: "invited" | "active" | "suspended" | "left";
          created_at: string;
          updated_at: string;
        };
        Insert: Record<string, unknown>;
        Update: Record<string, unknown>;
        Relationships: [];
      };
      staff_members: {
        Row: {
          id: string;
          society_id: string;
          membership_id: string | null;
          name: string;
          staff_type: string;
          phone: string | null;
          shift_label: string | null;
          is_active: boolean;
          created_at: string;
        };
        Insert: Record<string, unknown>;
        Update: Record<string, unknown>;
        Relationships: [];
      };
      flats: {
        Row: {
          id: string;
          society_id: string;
          tower_id: string;
          flat_number: string;
          floor_number: number | null;
          created_at: string;
        };
        Insert: Record<string, unknown>;
        Update: Record<string, unknown>;
        Relationships: [];
      };
      flat_members: {
        Row: {
          id: string;
          society_id: string;
          flat_id: string;
          membership_id: string;
          member_type: "owner" | "tenant" | "family_member" | "occupant";
          is_primary: boolean;
          can_approve_visitors: boolean;
          can_book_amenities: boolean;
          move_in_date: string | null;
          move_out_date: string | null;
          created_at: string;
        };
        Insert: Record<string, unknown>;
        Update: Record<string, unknown>;
        Relationships: [];
      };
      visitors: {
        Row: {
          id: string;
          society_id: string;
          full_name: string;
          phone: string | null;
          vehicle_number: string | null;
          visitor_type: "guest" | "delivery" | "cab" | "service_staff" | "other";
          company_name: string | null;
          photo_url: string | null;
          created_at: string;
        };
        Insert: Record<string, unknown>;
        Update: Record<string, unknown>;
        Relationships: [];
      };
      visitor_requests: {
        Row: {
          id: string;
          society_id: string;
          visitor_id: string;
          destination_flat_id: string;
          requested_by: string | null;
          request_source: "guard_request" | "resident_preapproval" | "admin_created";
          status: "pending" | "approved" | "rejected" | "expired" | "cancelled";
          purpose: string | null;
          security_notes: string | null;
          expected_arrival_at: string | null;
          valid_from: string;
          valid_until: string | null;
          guest_count: number;
          pass_token: string;
          pass_pin: string;
          arrived_at: string | null;
          decided_by: string | null;
          decided_at: string | null;
          rejection_reason: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Record<string, unknown>;
        Update: Record<string, unknown>;
        Relationships: [];
      };
      resident_visitors: {
        Row: {
          id: string;
          membership_id: string;
          flat_id: string;
          full_name: string;
          phone: string | null;
          visitor_type: "guest" | "delivery" | "cab" | "service_staff" | "other";
          company_name: string | null;
          vehicle_number: string | null;
          purpose: string | null;
          security_notes: string | null;
          guest_count: number;
          is_favorite: boolean;
          use_count: number;
          last_used_at: string;
          created_at: string;
          updated_at: string;
        };
        Insert: Record<string, unknown>;
        Update: Record<string, unknown>;
        Relationships: [];
      };
      visit_entries: {
        Row: {
          id: string;
          society_id: string;
          visitor_request_id: string | null;
          visitor_id: string;
          flat_id: string;
          entry_gate_id: string | null;
          exit_gate_id: string | null;
          entered_by: string | null;
          exited_by: string | null;
          entered_at: string;
          exited_at: string | null;
          entry_method: "manual" | "preapproved" | "approved_request";
          notes: string | null;
        };
        Insert: Record<string, unknown>;
        Update: Record<string, unknown>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      approve_visitor_request: {
        Args: { p_request_id: string; p_note?: string | null };
        Returns: Database["public"]["Tables"]["visitor_requests"]["Row"];
      };
      reject_visitor_request: {
        Args: { p_request_id: string; p_reason?: string | null };
        Returns: Database["public"]["Tables"]["visitor_requests"]["Row"];
      };
      create_preapproved_visit: {
        Args: {
          p_flat_id: string;
          p_visitor_name: string;
          p_visitor_phone?: string | null;
          p_visitor_type?: Database["public"]["Tables"]["visitors"]["Row"]["visitor_type"];
          p_valid_from?: string;
          p_valid_until?: string | null;
          p_purpose?: string | null;
          p_vehicle_number?: string | null;
          p_company_name?: string | null;
          p_guest_count?: number;
          p_expected_arrival_at?: string | null;
          p_security_notes?: string | null;
        };
        Returns: Database["public"]["Tables"]["visitor_requests"]["Row"];
      };
      create_guard_visitor_request: {
        Args: {
          p_flat_id: string;
          p_visitor_name: string;
          p_visitor_phone?: string | null;
          p_visitor_type?: Database["public"]["Tables"]["visitors"]["Row"]["visitor_type"];
          p_purpose?: string | null;
          p_vehicle_number?: string | null;
          p_company_name?: string | null;
          p_expected_arrival_at?: string;
          p_valid_until?: string | null;
          p_security_notes?: string | null;
        };
        Returns: Database["public"]["Tables"]["visitor_requests"]["Row"];
      };
      update_preapproved_visit: {
        Args: {
          p_request_id: string;
          p_visitor_name: string;
          p_visitor_phone?: string | null;
          p_visitor_type?: Database["public"]["Tables"]["visitors"]["Row"]["visitor_type"];
          p_valid_from?: string;
          p_valid_until?: string | null;
          p_purpose?: string | null;
          p_vehicle_number?: string | null;
          p_company_name?: string | null;
          p_guest_count?: number;
          p_expected_arrival_at?: string | null;
          p_security_notes?: string | null;
        };
        Returns: Database["public"]["Tables"]["visitor_requests"]["Row"];
      };
      cancel_visitor_request: {
        Args: { p_request_id: string };
        Returns: Database["public"]["Tables"]["visitor_requests"]["Row"];
      };
      expire_visitor_requests: {
        Args: Record<string, never>;
        Returns: number;
      };
      verify_visitor_pass: {
        Args: { p_pass_token: string };
        Returns: Database["public"]["Tables"]["visitor_requests"]["Row"];
      };
      verify_visitor_pass_pin: {
        Args: { p_pass_pin: string };
        Returns: Database["public"]["Tables"]["visitor_requests"]["Row"];
      };
      mark_visitor_entry: {
        Args: { p_request_id: string; p_gate_id?: string | null; p_notes?: string | null };
        Returns: Database["public"]["Tables"]["visit_entries"]["Row"];
      };
      mark_visitor_exit: {
        Args: { p_entry_id: string; p_gate_id?: string | null };
        Returns: Database["public"]["Tables"]["visit_entries"]["Row"];
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
