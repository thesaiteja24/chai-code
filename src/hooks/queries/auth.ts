import { useMutation, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/lib/query-keys";
import { resetPasswordRequest, signInRequest, signOutRequest } from "@/services/auth";

export function useSignInMutation() {
  return useMutation({ mutationFn: signInRequest });
}

export function useSignOutMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: signOutRequest,
    onSuccess: () => queryClient.removeQueries({ queryKey: queryKeys.auth.all })
  });
}

export function useResetPasswordMutation() {
  return useMutation({ mutationFn: resetPasswordRequest });
}
