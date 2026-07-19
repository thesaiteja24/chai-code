import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/lib/query-keys";
import {
  approveVisitorRequest,
  cancelVisitorRequest,
  createGuardVisitorRequest,
  createPreapprovedVisitRequest,
  getActiveVisitEntriesRequest,
  getGuardVisitorRequestsRequest,
  getResidentFlatsRequest,
  getResidentVisitorRequestsRequest,
  getSocietyFlatsRequest,
  getVisitHistoryRequest,
  markVisitorEntryRequest,
  markVisitorExitRequest,
  rejectVisitorRequest
} from "@/services/visitors";

export function useResidentFlatsQuery(membershipId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.visitors.residentFlats(membershipId ?? ""),
    queryFn: () => getResidentFlatsRequest(membershipId!),
    enabled: Boolean(membershipId)
  });
}

export function useResidentVisitorRequestsQuery(membershipId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.visitors.residentRequests(membershipId ?? ""),
    queryFn: () => getResidentVisitorRequestsRequest(membershipId!),
    enabled: Boolean(membershipId),
    refetchInterval: 10_000
  });
}

export function useSocietyFlatsQuery(societyId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.visitors.societyFlats(societyId ?? ""),
    queryFn: () => getSocietyFlatsRequest(societyId!),
    enabled: Boolean(societyId)
  });
}

export function useGuardVisitorRequestsQuery(societyId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.visitors.guardRequests(societyId ?? ""),
    queryFn: () => getGuardVisitorRequestsRequest(societyId!),
    enabled: Boolean(societyId),
    refetchInterval: 10_000
  });
}

export function useActiveVisitEntriesQuery(societyId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.visitors.activeEntries(societyId ?? ""),
    queryFn: () => getActiveVisitEntriesRequest(societyId!),
    enabled: Boolean(societyId),
    refetchInterval: 10_000
  });
}

export function useVisitHistoryQuery(societyId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.visitors.history(societyId ?? ""),
    queryFn: () => getVisitHistoryRequest(societyId!),
    enabled: Boolean(societyId),
    refetchInterval: 10_000
  });
}

function useVisitorMutation<TVariables>(mutationFn: (variables: TVariables) => Promise<unknown>) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.visitors.all })
  });
}

export function useCreatePreapprovedVisitMutation() {
  return useVisitorMutation(createPreapprovedVisitRequest);
}

export function useCreateGuardVisitorRequestMutation() {
  return useVisitorMutation(createGuardVisitorRequest);
}

export function useApproveVisitorRequestMutation() {
  return useVisitorMutation(approveVisitorRequest);
}

export function useRejectVisitorRequestMutation() {
  return useVisitorMutation(rejectVisitorRequest);
}

export function useCancelVisitorRequestMutation() {
  return useVisitorMutation(cancelVisitorRequest);
}

export function useMarkVisitorEntryMutation() {
  return useVisitorMutation(markVisitorEntryRequest);
}

export function useMarkVisitorExitMutation() {
  return useVisitorMutation(markVisitorExitRequest);
}
