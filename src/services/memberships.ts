import { supabase } from "@/lib/supabase";
import type { Membership, Profile } from "@/types/domain";

export async function loadCurrentIdentity(userId: string) {
  const [profileResult, membershipResult] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, full_name, phone, avatar_url")
      .eq("id", userId)
      .single(),
    supabase
      .from("society_memberships")
      .select("id, society_id, user_id, role, status")
      .eq("user_id", userId)
      .eq("status", "active")
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle()
  ]);

  if (profileResult.error) {
    throw profileResult.error;
  }

  if (membershipResult.error) {
    throw membershipResult.error;
  }

  return {
    profile: profileResult.data as Profile,
    membership: membershipResult.data as Membership | null
  };
}
