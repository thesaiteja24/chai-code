import { router } from "expo-router";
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
  useMarkVisitorExitMutation
} from "@/hooks/queries/visitors";
import { useSessionStore } from "@/stores/sessionStore";
import { colors } from "@/theme/colors";
import { typography } from "@/theme/typography";

export default function GuardDashboardScreen() {
  const societyId = useSessionStore((state) => state.membership?.society_id);
  const requests = useGuardVisitorRequestsQuery(societyId);
  const activeEntries = useActiveVisitEntriesQuery(societyId);
  const markEntry = useMarkVisitorEntryMutation();
  const markExit = useMarkVisitorExitMutation();
  const pending = requests.data?.filter((request) => request.status === "pending") ?? [];
  const approved = requests.data?.filter(
    (request) => request.status === "approved" && new Date(request.valid_from).getTime() <= Date.now() && (!request.valid_until || new Date(request.valid_until).getTime() >= Date.now())
  ) ?? [];

  async function runAction(action: () => Promise<unknown>, title: string) {
    try {
      await action();
    } catch (error) {
      Alert.alert(title, error instanceof Error ? error.message : "Try again.");
    }
  }

  return (
    <BaseScreen title="Gate desk" subtitle="Verify passes, request approval, and record movement.">
      <View style={styles.stats}>
        <StatTile label="Waiting" value={String(pending.length)} />
        <StatTile label="Inside" value={String(activeEntries.data?.length ?? 0)} />
      </View>
      <Button label="Register visitor" onPress={() => router.push("/(guard)/new-visitor")} />

      <Text style={styles.sectionTitle}>Approved arrivals</Text>
      {approved.length === 0 ? <EmptyState title="No approved arrivals" message="Pre-approved guests and resident-approved requests will appear here." /> : null}
      {approved.map((request) => (
        <VisitorRequestCard key={request.id} request={request}>
          <Button label="Mark entry" onPress={() => runAction(() => markEntry.mutateAsync(request.id), "Could not mark entry")} loading={markEntry.isPending} />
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
          <Button label="Mark exit" variant="secondary" onPress={() => runAction(() => markExit.mutateAsync(entry.id), "Could not mark exit")} loading={markExit.isPending} />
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
  entryName: {
    ...typography.heading,
    color: colors.text
  },
  entryMeta: {
    ...typography.body,
    color: colors.textMuted
  }
});
