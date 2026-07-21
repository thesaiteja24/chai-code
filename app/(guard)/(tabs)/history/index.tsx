import { BaseScreen } from "@/components/ui/base-screen";
import { EmptyState } from "@/components/ui/EmptyState";
import { PassStatusTimeline } from "@/features/visitors/PassStatusTimeline";
import { VisitorRequestCard } from "@/features/visitors/VisitorRequestCard";
import { useGuardVisitorHistoryQuery, useVisitHistoryQuery } from "@/hooks/queries/visitors";
import { useSessionStore } from "@/stores/sessionStore";

export default function GuardHistoryScreen() {
  const societyId = useSessionStore((state) => state.membership?.society_id);
  const history = useGuardVisitorHistoryQuery(societyId);
  const entries = useVisitHistoryQuery(societyId);
  const entriesByRequestId = new Map((entries.data ?? []).flatMap((entry) => entry.visitor_request_id ? [[entry.visitor_request_id, entry] as const] : []));

  return (
    <BaseScreen title="Gate history" subtitle="All approval requests and their current status." onRefresh={() => { history.refetch(); entries.refetch(); }}>
      {history.data?.length === 0 ? <EmptyState title="No gate history" message="Requests raised at the gate will appear here." /> : null}
      {history.data?.map((request) => <VisitorRequestCard key={request.id} request={request} timeline={<PassStatusTimeline request={request} entry={entriesByRequestId.get(request.id)} />} />)}
    </BaseScreen>
  );
}
