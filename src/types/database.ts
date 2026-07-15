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
      society_memberships: {
        Row: {
          id: string;
          society_id: string;
          user_id: string;
          role: "resident" | "guard" | "admin";
          status: "invited" | "active" | "suspended" | "left";
          created_at: string;
          updated_at: string;
        };
      };
    };
  };
};
