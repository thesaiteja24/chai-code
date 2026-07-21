import { useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";

import { BaseScreen } from "@/components/ui/base-screen";
import { Button } from "@/components/ui/Button";
import { VisitorRequestCard } from "@/features/visitors/VisitorRequestCard";
import { useApproveVisitorRequestMutation, useRejectVisitorRequestMutation, useResidentVisitorRequestsQuery } from "@/hooks/queries/visitors";
import { useSessionStore } from "@/stores/sessionStore";
import { colors } from "@/theme/colors";
import { spacing } from "@/theme/spacing";
import { typography } from "@/theme/typography";

export default function ResidentHomeScreen() {
  const name = useSessionStore((state) => state.profile?.full_name?.split(" ")[0] ?? "Resident");
  const membershipId = useSessionStore((state) => state.membership?.id);
  const requests = useResidentVisitorRequestsQuery(membershipId);
  const approveRequest = useApproveVisitorRequestMutation();
  const rejectRequest = useRejectVisitorRequestMutation();
  const { width } = useWindowDimensions();
  const approvalCardWidth = width - spacing.lg * 2 - spacing.md;
  const approvalCardStep = approvalCardWidth + spacing.md;
  const pending = requests.data?.filter((request) => request.status === "pending") ?? [];
  const [activeApprovalIndex, setActiveApprovalIndex] = useState(0);
  const [decision, setDecision] = useState<{ approved: boolean; requestId: string } | null>(null);

  async function decideRequest(requestId: string, approved: boolean) {
    setDecision({ approved, requestId });
    try {
      await (approved ? approveRequest.mutateAsync(requestId) : rejectRequest.mutateAsync(requestId));
    } catch (error) {
      Alert.alert("Could not update visitor", error instanceof Error ? error.message : "Try again.");
    } finally {
      setDecision(null);
    }
  }

  return (
    <BaseScreen title={`Hi, ${name}`}>
      {pending.length > 0 ? (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.title}>Pending approvals</Text>
            <Text style={styles.count}>{pending.length}</Text>
          </View>
          <ScrollView
            horizontal
            decelerationRate="fast"
            showsHorizontalScrollIndicator={false}
            snapToAlignment="start"
            snapToInterval={approvalCardStep}
            style={styles.scrollView}
            contentContainerStyle={styles.requestRow}
            onMomentumScrollEnd={(event) => setActiveApprovalIndex(Math.min(pending.length - 1, Math.round(event.nativeEvent.contentOffset.x / approvalCardStep)))}
          >
            {pending.map((request) => (
              <View key={request.id} style={[styles.requestCard, { width: approvalCardWidth }]}>
                <VisitorRequestCard request={request} style={styles.approvalCard}>
                  <Button label="Approve" onPress={() => decideRequest(request.id, true)} loading={decision?.requestId === request.id && decision.approved} style={styles.actionButton} />
                  <Button label="Decline" variant="outline" onPress={() => decideRequest(request.id, false)} loading={decision?.requestId === request.id && !decision.approved} style={styles.actionButton} />
                </VisitorRequestCard>
              </View>
            ))}
          </ScrollView>
          {pending.length > 1 ? <View style={styles.pagination}>{pending.map((request, index) => <View key={request.id} style={[styles.dot, activeApprovalIndex === index ? styles.activeDot : null]} />)}</View> : null}
        </View>
      ) : null}
    </BaseScreen>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.sm
  },
  sectionHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between"
  },
  title: {
    ...typography.heading,
    color: colors.text
  },
  count: {
    ...typography.heading,
    color: colors.textMuted
  },
  requestRow: {
    gap: spacing.md,
    paddingHorizontal: spacing.lg
  },
  scrollView: {
    marginHorizontal: -spacing.lg
  },
  requestCard: {
    paddingTop: spacing.sm
  },
  approvalCard: {
    minHeight: 190
  },
  pagination: {
    alignItems: "center",
    flexDirection: "row",
    gap: 6,
    justifyContent: "center",
    paddingTop: spacing.xs
  },
  dot: {
    backgroundColor: colors.border,
    borderRadius: 4,
    height: 6,
    width: 6
  },
  activeDot: {
    backgroundColor: colors.primary,
    width: 18
  },
  actionButton: {
    flex: 1
  }
});
