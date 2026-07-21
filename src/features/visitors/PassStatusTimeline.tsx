import { StyleSheet, Text, View } from "react-native";

import { colors } from "@/theme/colors";
import { spacing } from "@/theme/spacing";
import { typography } from "@/theme/typography";

import type { VisitEntryDetails, VisitorRequestDetails } from "@/types/visitor";

type PassStatusTimelineProps = {
  request: VisitorRequestDetails;
  entry?: VisitEntryDetails;
};

function formatTime(value: string) {
  return new Date(value).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

export function PassStatusTimeline({ request, entry }: PassStatusTimelineProps) {
  const steps = [
    { label: "Created", time: request.created_at },
    { label: "Arrived", time: request.arrived_at },
    { label: "Entered", time: entry?.entered_at },
    { label: "Exited", time: entry?.exited_at }
  ];

  return <View style={styles.container}>{steps.map((step) => <View key={step.label} style={styles.step}><View style={[styles.dot, step.time ? styles.dotComplete : null]} /><View style={styles.copy}><Text style={[styles.label, step.time ? styles.labelComplete : null]}>{step.label}</Text><Text style={styles.time}>{step.time ? formatTime(step.time) : "Pending"}</Text></View></View>)}</View>;
}

const styles = StyleSheet.create({
  container: { borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth, gap: spacing.sm, paddingTop: spacing.md }, step: { alignItems: "center", flexDirection: "row", gap: spacing.sm }, dot: { backgroundColor: colors.border, borderRadius: 5, height: 10, width: 10 }, dotComplete: { backgroundColor: colors.primary }, copy: { flexDirection: "row", flex: 1, justifyContent: "space-between" }, label: { ...typography.caption, color: colors.textMuted }, labelComplete: { color: colors.text, fontWeight: "700" }, time: { ...typography.caption, color: colors.textMuted }
});
