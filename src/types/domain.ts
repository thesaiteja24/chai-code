export type UserRole = "resident" | "guard" | "admin";

export type Membership = {
  id: string;
  society_id: string;
  user_id: string;
  role: UserRole;
  status: "invited" | "active" | "suspended" | "left";
};

export type Profile = {
  id: string;
  full_name: string;
  phone: string | null;
  avatar_url: string | null;
};
