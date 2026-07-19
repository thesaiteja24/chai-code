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
      };
      platform_admins: {
        Row: {
          user_id: string;
          created_at: string;
        };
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
      };
    };
  };
};
