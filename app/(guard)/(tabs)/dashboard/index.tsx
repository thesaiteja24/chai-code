import { router } from "expo-router";
import { useState } from "react";
import { Alert, StyleSheet, Text, View } from "react-native";

import { BaseScreen } from "@/components/ui/base-screen";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatTile } from "@/components/ui/StatTile";
import { VisitorRequestCard } from "@/features/visitors/VisitorRequestCard";
import {
  useActiveVisitEntriesQuery,
  useGuardVisitorRequestsQuery,
  useMarkVisitorEntryMutation,
  useMarkVisitorExitMutation,
  useVisitHistoryQuery
} from "@/hooks/queries/visitors";
import { useSessionStore } from "@/stores/sessionStore";
import { colors } from "@/theme/colors";
import { typography } from "@/theme/typography";

export default function GuardDashboardScreen() {
  const societyId = useSessionStore((state) => state.membership?.society_id);
  const requests = useGuardVisitorRequestsQuery(societyId);
  const activeEntries = useActiveVisitEntriesQuery(societyId);
  const visitHistory = useVisitHistoryQuery(societyId);
  const markEntry = useMarkVisitorEntryMutation();
  const markExit = useMarkVisitorExitMutation();
  const [enteringRequestId, setEnteringRequestId] = useState<string | null>(null);
  const [exitingEntryId, setExitingEntryId] = useState<string | null>(null);
  const pending = requests.data?.filter((request) => request.status === "pending") ?? [];
  const enteredRequestIds = new Set(visitHistory.data?.flatMap((entry) => entry.visitor_request_id ? [entry.visitor_request_id] : []) ?? []);
  const approved = requests.data?.filter(
    (request) => request.status === "approved"
      && !enteredRequestIds.has(request.id)
      && new Date(request.valid_from).getTime() <= Date.now()
      && (!request.valid_until || new Date(request.valid_until).getTime() >= Date.now())
  ) ?? [];

  async function markVisitorExit(entryId: string) {
    setExitingEntryId(entryId);
    try {
      await markExit.mutateAsync(entryId);
    } catch (error) {
      Alert.alert("Could not mark exit", error instanceof Error ? error.message : "Try again.");
    } finally {
      setExitingEntryId(null);
    }
  }

  async function markApprovedGateRequestEntry(requestId: string, visitorName: string, flatNumber: string) {
    setEnteringRequestId(requestId);
    try {
      await markEntry.mutateAsync(requestId);
      Alert.alert("Entry recorded", `${visitorName} has entered Flat ${flatNumber}.`);
    } catch (error) {
      Alert.alert("Could not mark entry", error instanceof Error ? error.message : "Try again.");
    } finally {
      setEnteringRequestId(null);
    }
  }

  return (
    <BaseScreen title="Gate desk" subtitle="Verify passes, request approval, and record movement.">
      <View style={styles.stats}>
        <StatTile label="Waiting" value={String(pending.length)} />
        <StatTile label="Inside" value={String(activeEntries.data?.length ?? 0)} />
      </View>
      <View style={styles.gateActions}><Button title="Scan QR or PIN" onPress={() => router.push("/(guard)/pass-verification")} style={styles.gateAction} /><Button title="Register visitor" variant="outline" onPress={() => router.push("/(guard)/visitor-registration")} style={styles.gateAction} /></View>

      <Text style={styles.sectionTitle}>Approved arrivals</Text>
      {approved.length === 0 ? <EmptyState title="No approved arrivals" message="Pre-approved guests and resident-approved requests will appear here." /> : null}
      {approved.map((request) => (
        <VisitorRequestCard key={request.id} request={request}>
          {request.request_source === "guard_request" ? <Button label="Mark entry" onPress={() => markApprovedGateRequestEntry(request.id, request.visitor.full_name, request.flat.flat_number)} loading={enteringRequestId === request.id} size="sm" style={styles.actionButton} /> : <Button label="Verify QR or PIN" onPress={() => router.push("/(guard)/pass-verification")} size="sm" style={styles.actionButton} />}
        </VisitorRequestCard>
      ))}

      <Text style={styles.sectionTitle}>Awaiting resident approval</Text>
      {pending.length === 0 ? <EmptyState title="No pending requests" message="New requests will remain here until a resident responds." /> : null}
      {pending.map((request) => <VisitorRequestCard key={request.id} request={request} />)}

      <Text style={styles.sectionTitle}>Currently inside</Text>
      {activeEntries.data?.length === 0 ? <EmptyState title="No active visitors" message="Visitors marked in will appear here for exit logging." /> : null}
      {activeEntries.data?.map((entry) => (
        <Card key={entry.id}>
          <Text style={styles.entryName}>{entry.visitor.full_name}</Text>
          <Text style={styles.entryMeta}>Flat {entry.flat.flat_number} · Entered {new Date(entry.entered_at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</Text>
          <Button label="Mark exit" variant="secondary" onPress={() => markVisitorExit(entry.id)} loading={exitingEntryId === entry.id} />
        </Card>
      ))}
    </BaseScreen>
  );
}

const styles = StyleSheet.create({
  stats: {
    flexDirection: "row",
    gap: 12
  },
  sectionTitle: {
    ...typography.heading,
    color: colors.text
  },
  actionButton: {
    flex: 1
  },
  gateActions: {
    flexDirection: "row",
    gap: 12
  },
  gateAction: {
    flex: 1
  },
  entryName: {
    ...typography.heading,
    color: colors.text
  },
  entryMeta: {
    ...typography.body,
    color: colors.textMuted
  }
});
