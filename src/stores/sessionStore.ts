import { create } from "zustand";
import type { Session } from "@supabase/supabase-js";

import type { Membership, Profile } from "@/types/domain";

type SessionState = {
  session: Session | null;
  profile: Profile | null;
  membership: Membership | null;
  isBootstrapping: boolean;
  setSession: (session: Session | null) => void;
  setProfile: (profile: Profile | null) => void;
  setMembership: (membership: Membership | null) => void;
  setBootstrapping: (isBootstrapping: boolean) => void;
  reset: () => void;
};

export const useSessionStore = create<SessionState>((set) => ({
  session: null,
  profile: null,
  membership: null,
  isBootstrapping: true,
  setSession: (session) => set({ session }),
  setProfile: (profile) => set({ profile }),
  setMembership: (membership) => set({ membership }),
  setBootstrapping: (isBootstrapping) => set({ isBootstrapping }),
  reset: () => set({ session: null, profile: null, membership: null })
}));
