import { StyleSheet, Text, View } from "react-native";

import { Card } from "@/components/ui/Card";
import { colors } from "@/theme/colors";
import { spacing } from "@/theme/spacing";
import { typography } from "@/theme/typography";

import type { PropsWithChildren } from "react";
import type { VisitorRequestDetails } from "@/types/visitor";

type VisitorRequestCardProps = PropsWithChildren<{
  request: VisitorRequestDetails;
}>;

function formatTime(value: string | null) {
  return value ? new Date(value).toLocaleString(undefined, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "Not specified";
}

export function VisitorRequestCard({ request, children }: VisitorRequestCardProps) {
  return (
    <Card>
      <View style={styles.header}>
        <View style={styles.titleBlock}>
          <Text style={styles.name}>{request.visitor.full_name}</Text>
          <Text style={styles.meta}>{request.visitor.visitor_type.replace("_", " ")} · Flat {request.flat.flat_number}</Text>
        </View>
        <Text style={[styles.status, request.status === "pending" ? styles.pending : styles.approved]}>{request.status}</Text>
      </View>
      {request.purpose ? <Text style={styles.detail}>{request.purpose}</Text> : null}
      <Text style={styles.detail}>Expected: {formatTime(request.expected_arrival_at ?? request.valid_from)}</Text>
      {request.valid_until ? <Text style={styles.detail}>Valid until: {formatTime(request.valid_until)}</Text> : null}
      {children ? <View style={styles.actions}>{children}</View> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: spacing.md
  },
  titleBlock: {
    flex: 1,
    gap: spacing.xs
  },
  name: {
    ...typography.heading,
    color: colors.text
  },
  meta: {
    ...typography.caption,
    color: colors.textMuted,
    textTransform: "capitalize"
  },
  status: {
    ...typography.caption,
    fontWeight: "700",
    textTransform: "capitalize"
  },
  pending: {
    color: colors.warning
  },
  approved: {
    color: colors.success
  },
  detail: {
    ...typography.body,
    color: colors.textMuted
  },
  actions: {
    gap: spacing.sm
  }
});
