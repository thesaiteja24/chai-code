import { StyleSheet, Text } from "react-native";

import { BaseScreen } from "@/components/ui/base-screen";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { useVisitHistoryQuery } from "@/hooks/queries/visitors";
import { useSessionStore } from "@/stores/sessionStore";
import { colors } from "@/theme/colors";
import { typography } from "@/theme/typography";

export default function GuardHistoryScreen() {
  const societyId = useSessionStore((state) => state.membership?.society_id);
  const history = useVisitHistoryQuery(societyId);

  return (
    <BaseScreen title="Movement history" subtitle="Latest entries and exits handled by the gate team.">
      {history.data?.length === 0 ? <EmptyState title="No visitor history" message="Completed and active visits will appear after the first entry." /> : null}
      {history.data?.map((entry) => (
        <Card key={entry.id}>
          <Text style={styles.name}>{entry.visitor.full_name}</Text>
          <Text style={styles.meta}>Flat {entry.flat.flat_number} · {entry.visitor.visitor_type.replace("_", " ")}</Text>
          <Text style={styles.detail}>Entry: {new Date(entry.entered_at).toLocaleString()}</Text>
          <Text style={styles.detail}>{entry.exited_at ? `Exit: ${new Date(entry.exited_at).toLocaleString()}` : "Still inside"}</Text>
        </Card>
      ))}
    </BaseScreen>
  );
}

const styles = StyleSheet.create({
  name: {
    ...typography.heading,
    color: colors.text
  },
  meta: {
    ...typography.caption,
    color: colors.textMuted,
    textTransform: "capitalize"
  },
  detail: {
    ...typography.body,
    color: colors.textMuted
  }
});
