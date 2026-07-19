import { create } from "zustand";
import type { Session } from "@supabase/supabase-js";

import type { Membership } from "@/types/membership";
import type { Profile } from "@/types/profile";
import type { StaffMember } from "@/types/staff";

type SessionState = {
  session: Session | null;
  profile: Profile | null;
  membership: Membership | null;
  isSuperAdmin: boolean;
  staffMember: StaffMember | null;
  isBootstrapping: boolean;
  setSession: (session: Session | null) => void;
  setProfile: (profile: Profile | null) => void;
  setMembership: (membership: Membership | null) => void;
  setPlatformAccess: (isSuperAdmin: boolean) => void;
  setStaffMember: (staffMember: StaffMember | null) => void;
  setBootstrapping: (isBootstrapping: boolean) => void;
  reset: () => void;
};

export const useSessionStore = create<SessionState>((set) => ({
  session: null,
  profile: null,
  membership: null,
  isSuperAdmin: false,
  staffMember: null,
  isBootstrapping: true,
  setSession: (session) => set({ session }),
  setProfile: (profile) => set({ profile }),
  setMembership: (membership) => set({ membership }),
  setPlatformAccess: (isSuperAdmin) => set({ isSuperAdmin }),
  setStaffMember: (staffMember) => set({ staffMember }),
  setBootstrapping: (isBootstrapping) => set({ isBootstrapping }),
  reset: () => set({ session: null, profile: null, membership: null, isSuperAdmin: false, staffMember: null })
}));
