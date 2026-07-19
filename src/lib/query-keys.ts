export const queryKeys = {
  auth: {
    all: ["auth"] as const,
    identity: (userId: string) => ["auth", "identity", userId] as const
  },
  visitors: {
    all: ["visitors"] as const,
    residentFlats: (membershipId: string) => ["visitors", "resident-flats", membershipId] as const,
    societyFlats: (societyId: string) => ["visitors", "society-flats", societyId] as const,
    residentRequests: (membershipId: string) => ["visitors", "resident-requests", membershipId] as const,
    guardRequests: (societyId: string) => ["visitors", "guard-requests", societyId] as const,
    activeEntries: (societyId: string) => ["visitors", "active-entries", societyId] as const,
    history: (societyId: string) => ["visitors", "history", societyId] as const
  }
} as const;
