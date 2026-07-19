import { useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/lib/query-keys";
import { getCurrentIdentityRequest } from "@/services/profile";

export function useCurrentIdentityQuery(userId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.auth.identity(userId ?? ""),
    queryFn: () => getCurrentIdentityRequest(userId!),
    enabled: Boolean(userId),
    retry: false,
    refetchOnMount: "always"
  });
}
