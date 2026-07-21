import { Car, Clock3, Package, UserRound, Wrench } from "lucide-react-native";
import { StyleSheet, Text, View } from "react-native";

import { Card } from "@/components/ui/Card";
import { colors } from "@/theme/colors";
import { spacing } from "@/theme/spacing";
import { typography } from "@/theme/typography";

import type { ComponentType, PropsWithChildren, ReactNode } from "react";
import type { StyleProp, ViewStyle } from "react-native";
import type { VisitorRequestDetails, VisitorType } from "@/types/visitor";

type VisitorRequestCardProps = PropsWithChildren<{
  request: VisitorRequestDetails;
  timeline?: ReactNode;
  style?: StyleProp<ViewStyle>;
}>;

type VisitorIcon = ComponentType<{ color?: string; size?: number; strokeWidth?: number }>;

const visitorIcons: Record<VisitorType, VisitorIcon> = {
  guest: UserRound,
  delivery: Package,
  cab: Car,
  service_staff: Wrench,
  other: UserRound
};

function formatTime(value: string | null) {
  if (!value) {
    return "Time not set";
  }

  return new Date(value).toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit"
  });
}

export function VisitorRequestCard({ request, timeline, children, style }: VisitorRequestCardProps) {
  const Icon = visitorIcons[request.visitor.visitor_type];
  const isPending = request.status === "pending";
  const isApproved = request.status === "approved";
  const isExpired = request.status === "expired";
  const statusLabel = isPending ? "Waiting" : isApproved ? "Approved" : isExpired ? "Expired" : request.status === "rejected" ? "Declined" : "Cancelled";
  const arrival = request.expected_arrival_at ?? request.valid_from;

  return (
    <Card style={[styles.card, style]}>
      <View style={styles.cardContent}>
        <View style={styles.header}>
          <View style={styles.iconWrap}>
            <Icon color={colors.primary} size={20} strokeWidth={2.25} />
          </View>
          <View style={styles.titleBlock}>
            <Text numberOfLines={1} style={styles.name}>{request.visitor.full_name}</Text>
            <Text numberOfLines={1} style={styles.meta}>
              {request.visitor.visitor_type.replace("_", " ")} · Flat {request.flat.flat_number}
            </Text>
          </View>
        <View style={[styles.status, isPending ? styles.pending : isApproved ? styles.approved : isExpired ? styles.expired : styles.inactive]}>
          <Text style={[styles.statusLabel, isPending ? styles.pendingLabel : isApproved ? styles.approvedLabel : isExpired ? styles.expiredLabel : styles.inactiveLabel]}>
            {statusLabel}
            </Text>
          </View>
        </View>

        <View style={styles.details}>
          <View style={styles.timeRow}>
            <Clock3 color={colors.textMuted} size={15} strokeWidth={2.25} />
            <Text style={styles.time}>{formatTime(arrival)}</Text>
          </View>
          {request.visitor.vehicle_number ? <Text numberOfLines={1} style={styles.purpose}>Vehicle · {request.visitor.vehicle_number}</Text> : null}
          {request.purpose ? <Text numberOfLines={2} style={styles.purpose}>{request.purpose}</Text> : null}
          {request.security_notes ? <Text numberOfLines={2} style={styles.securityNotes}>Security · {request.security_notes}</Text> : null}
        </View>

        {timeline}
      </View>

      {children ? <View style={styles.actions}>{children}</View> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.md,
    padding: spacing.lg
  },
  cardContent: {
    flexGrow: 1,
    gap: spacing.md
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm
  },
  iconWrap: {
    alignItems: "center",
    backgroundColor: colors.primarySoft,
    borderRadius: 20,
    height: 40,
    justifyContent: "center",
    width: 40
  },
  titleBlock: {
    flex: 1,
    gap: 2
  },
  name: {
    ...typography.body,
    color: colors.text,
    fontWeight: "700"
  },
  meta: {
    ...typography.caption,
    color: colors.textMuted,
    textTransform: "capitalize"
  },
  status: {
    borderRadius: 999,
    paddingHorizontal: spacing.sm,
    paddingVertical: 5
  },
  statusLabel: {
    ...typography.caption,
    fontWeight: "700"
  },
  pending: {
    backgroundColor: "#FFF2D9"
  },
  pendingLabel: {
    color: colors.warning
  },
  approved: {
    backgroundColor: colors.primarySoft
  },
  approvedLabel: {
    color: colors.primary
  },
  expired: {
    backgroundColor: "#FDE9E7"
  },
  expiredLabel: {
    color: colors.danger
  },
  inactive: {
    backgroundColor: colors.surfaceMuted
  },
  inactiveLabel: {
    color: colors.textMuted
  },
  details: {
    gap: spacing.xs,
    paddingLeft: 48
  },
  timeRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 6
  },
  time: {
    ...typography.caption,
    color: colors.textMuted
  },
  purpose: {
    ...typography.caption,
    color: colors.textMuted
  },
  securityNotes: {
    ...typography.caption,
    color: colors.text,
    fontWeight: "600"
  },
  actions: {
    flexDirection: "row",
    gap: spacing.sm,
    paddingTop: spacing.xs
  }
});
