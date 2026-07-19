import type { Membership } from "@/types/membership";
import type { Profile } from "@/types/profile";
import type { StaffMember } from "@/types/staff";

export type CurrentIdentity = {
  profile: Profile;
  membership: Membership | null;
  isSuperAdmin: boolean;
  staffMember: StaffMember | null;
};
