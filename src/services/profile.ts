import { supabase } from "@/lib/supabase";

import type { CurrentIdentity } from "@/types/identity";
import type { Membership } from "@/types/membership";
import type { StaffMember } from "@/types/staff";

export async function getCurrentIdentityRequest(userId: string): Promise<CurrentIdentity> {
  const [profileResult, membershipResult, platformRoleResult] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, full_name, phone, avatar_url, created_at, updated_at")
      .eq("id", userId)
      .single(),
    supabase
      .from("society_memberships")
      .select("id, society_id, user_id, role, status, created_at, updated_at")
      .eq("user_id", userId)
      .eq("status", "active")
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("platform_admins")
      .select("user_id")
      .eq("user_id", userId)
      .maybeSingle()
  ]);

  if (profileResult.error) {
    throw profileResult.error;
  }

  if (membershipResult.error) {
    throw membershipResult.error;
  }

  if (platformRoleResult.error) {
    throw platformRoleResult.error;
  }

  const membership = membershipResult.data as Membership | null;
  const staffMemberResult = membership?.role === "staff"
    ? await supabase
        .from("staff_members")
        .select("id, society_id, membership_id, name, staff_type, phone, shift_label, is_active, created_at")
        .eq("membership_id", membership.id)
        .maybeSingle()
    : null;

  if (staffMemberResult?.error) {
    throw staffMemberResult.error;
  }

  return {
    profile: profileResult.data,
    membership,
    isSuperAdmin: Boolean(platformRoleResult.data),
    staffMember: (staffMemberResult?.data as StaffMember | null | undefined) ?? null
  };
}
