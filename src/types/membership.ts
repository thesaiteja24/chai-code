import type { Database } from "@/types/database";

export type Membership = Database["public"]["Tables"]["society_memberships"]["Row"];
export type UserRole = Membership["role"];
export type MembershipStatus = Membership["status"];
