export const queryKeys = {
  auth: {
    all: ["auth"] as const,
    identity: (userId: string) => ["auth", "identity", userId] as const
  }
} as const;
