import { History, Pencil, Plus, Share2, X } from "lucide-react-native";
import { router } from "expo-router";
import { Alert, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useState } from "react";

import { BaseScreen } from "@/components/ui/base-screen";
import { Button } from "@/components/ui/Button";
import { Menu } from "@/components/ui/Menu";
import { VisitorRequestCard } from "@/features/visitors/VisitorRequestCard";
import { PassStatusTimeline } from "@/features/visitors/PassStatusTimeline";
import { ReusableVisitorCard } from "@/features/visitors/ReusableVisitorCard";
import { VisitorEmptyState, VisitorErrorState, VisitorLoadingState } from "@/features/visitors/visitor-state";
import {
  useCancelVisitorRequestMutation,
  useCreatePreapprovedVisitMutation,
  useResidentVisitorsQuery,
  useResidentVisitEntriesQuery,
  useSetResidentVisitorFavoriteMutation,
  useResidentVisitorRequestsQuery
} from "@/hooks/queries/visitors";
import { useSessionStore } from "@/stores/sessionStore";
import { colors } from "@/theme/colors";
import { spacing } from "@/theme/spacing";
import { typography } from "@/theme/typography";
import { SafeAreaView } from "react-native-safe-area-context";

import type { ResidentVisitor } from "@/types/visitor";

function endOfDay(date: Date) {
  const value = new Date(date);
  value.setHours(23, 59, 59, 999);
  return value;
}

export default function ResidentVisitorsScreen() {
  const membershipId = useSessionStore((state) => state.membership?.id);
  const requests = useResidentVisitorRequestsQuery(membershipId);
  const cancelRequest = useCancelVisitorRequestMutation();
  const createPreapproval = useCreatePreapprovedVisitMutation();
  const residentVisitors = useResidentVisitorsQuery(membershipId);
  const residentEntries = useResidentVisitEntriesQuery(membershipId);
  const setFavorite = useSetResidentVisitorFavoriteMutation();
  const [selectedVisitor, setSelectedVisitor] = useState<ResidentVisitor | null>(null);
  const [showAllVisitors, setShowAllVisitors] = useState(false);
  const [cancellingPassId, setCancellingPassId] = useState<string | null>(null);

  async function runAction(action: () => Promise<unknown>, failureTitle: string) {
    try {
      await action();
    } catch (error) {
      Alert.alert(failureTitle, error instanceof Error ? error.message : "Try again.");
    }
  }

  async function createQuickPass() {
    if (!selectedVisitor) return;

    const start = new Date();
    try {
      const request = await createPreapproval.mutateAsync({
        flatId: selectedVisitor.flat_id,
        visitorName: selectedVisitor.full_name,
        visitorPhone: selectedVisitor.phone ?? undefined,
        visitorType: selectedVisitor.visitor_type,
        validFrom: start.toISOString(),
        validUntil: endOfDay(start).toISOString(),
        expectedArrivalAt: start.toISOString(),
        purpose: selectedVisitor.purpose ?? undefined,
        companyName: selectedVisitor.company_name ?? undefined,
        vehicleNumber: selectedVisitor.vehicle_number ?? undefined,
        securityNotes: selectedVisitor.security_notes ?? undefined,
        guestCount: selectedVisitor.guest_count
      });
      setSelectedVisitor(null);
      router.push({ pathname: "/(resident)/visitor-pass-qr", params: { token: request.pass_token, pin: request.pass_pin, name: selectedVisitor.full_name } });
    } catch (error) {
      Alert.alert("Could not create pass", error instanceof Error ? error.message : "Try again.");
    }
  }

  function editPass() {
    if (!selectedVisitor) return;

    const visitor = selectedVisitor;
    setSelectedVisitor(null);
    router.push({
      pathname: "/(resident)/visitor-pass",
      params: {
        flatId: visitor.flat_id,
        name: visitor.full_name,
        phone: visitor.phone ?? "",
        type: visitor.visitor_type,
        provider: visitor.company_name ?? "",
        vehicleNumber: visitor.vehicle_number ?? "",
        purpose: visitor.purpose ?? "",
        securityNotes: visitor.security_notes ?? "",
        guestCount: String(visitor.guest_count)
      }
    });
  }

  function editExistingPass(request: (typeof upcomingPasses)[number]) {
    router.push({
      pathname: "/(resident)/visitor-pass",
      params: {
        requestId: request.id,
        flatId: request.destination_flat_id,
        name: request.visitor.full_name,
        phone: request.visitor.phone ?? "",
        type: request.visitor.visitor_type,
        provider: request.visitor.company_name ?? "",
        vehicleNumber: request.visitor.vehicle_number ?? "",
        purpose: request.purpose ?? "",
        securityNotes: request.security_notes ?? "",
        guestCount: String(request.guest_count),
        validFrom: request.valid_from,
        validUntil: request.valid_until ?? ""
      }
    });
  }

  async function cancelPass(requestId: string) {
    setCancellingPassId(requestId);
    try {
      await cancelRequest.mutateAsync(requestId);
    } catch (error) {
      Alert.alert("Could not cancel pass", error instanceof Error ? error.message : "Try again.");
    } finally {
      setCancellingPassId(null);
    }
  }

  const pendingRequests = requests.data?.filter((request) => request.status === "pending") ?? [];
  const upcomingPasses = requests.data?.filter(
    (request) => request.request_source === "resident_preapproval" && request.status === "approved" && (!request.valid_until || new Date(request.valid_until).getTime() >= Date.now())
  ) ?? [];
  const allVisitors = [...(residentVisitors.data ?? [])]
    .filter((visitor) => visitor.use_count > 0 || visitor.is_favorite)
    .sort((first, second) => second.use_count - first.use_count || new Date(second.last_used_at).getTime() - new Date(first.last_used_at).getTime());
  const favorites = allVisitors.filter((visitor) => visitor.is_favorite);
  const frequentVisitors = [...favorites, ...allVisitors.filter((visitor) => !visitor.is_favorite)].slice(0, 5);
  const entriesByRequestId = new Map((residentEntries.data ?? []).flatMap((entry) => entry.visitor_request_id ? [[entry.visitor_request_id, entry] as const] : []));

  return (
    <BaseScreen
      title="Visitors"
      headerRight={() => <VisitorHeaderActions />}
      onRefresh={() => requests.refetch()}
    >
      {requests.isLoading ? <VisitorLoadingState /> : null}
      {requests.isError ? <VisitorErrorState onRetry={() => requests.refetch()} /> : null}
      {!requests.isLoading && !requests.isError ? (
        <>
          <View style={styles.summary}>
        <View style={styles.summaryCopy}>
          <Text style={styles.eyebrow}>TODAY</Text>
          <Text style={styles.summaryTitle}>Keep arrivals moving</Text>
          <Text style={styles.summaryText}>Create a guest pass before they reach the gate.</Text>
        </View>
        <View style={styles.countWrap}>
          <Text style={styles.count}>{upcomingPasses.length}</Text>
          <Text style={styles.countLabel}>active</Text>
        </View>
          </View>

          {frequentVisitors.length > 0 ? <>
            <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Frequent visitors</Text><Button label="View all" variant="ghost" size="sm" onPress={() => setShowAllVisitors(true)} /></View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.frequentRow}>
              {frequentVisitors.map((visitor) => <View key={visitor.id} style={styles.frequentCard}><ReusableVisitorCard visitor={visitor} onPress={() => setSelectedVisitor(visitor)} onToggleFavorite={() => runAction(() => setFavorite.mutateAsync({ visitorId: visitor.id, isFavorite: !visitor.is_favorite }), "Could not update favorite")} /></View>)}
            </ScrollView>
          </> : null}

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Guest passes</Text>
            <Text style={styles.sectionCount}>{upcomingPasses.length}</Text>
          </View>
          {pendingRequests.length === 0 && upcomingPasses.length === 0 ? <VisitorEmptyState onCreate={() => router.push("/(resident)/visitor-pass")} /> : null}
          {upcomingPasses.map((request) => (
            <VisitorRequestCard key={request.id} request={request} timeline={<PassStatusTimeline request={request} entry={entriesByRequestId.get(request.id)} />}>
              <Button
                label="Resend QR"
                leftIcon={<Share2 color={colors.surface} size={16} />}
                onPress={() => {
                  if (!request.pass_token) {
                    Alert.alert("QR unavailable", "This pass was created before QR sharing was enabled.");
                    return;
                  }

                  router.push({
                    pathname: "/(resident)/visitor-pass-qr",
                    params: { token: request.pass_token, pin: request.pass_pin, name: request.visitor.full_name }
                  });
                }}
                size="sm"
                style={styles.passPrimaryAction}
              />
              <Button accessibilityLabel="Edit pass" variant="outline" leftIcon={<Pencil color={colors.text} size={20} />} onPress={() => editExistingPass(request)} size="sm" style={styles.passIconAction} />
              <Button accessibilityLabel="Cancel pass" variant="outline" leftIcon={<X color={colors.danger} size={20} />} onPress={() => cancelPass(request.id)} loading={cancellingPassId === request.id} size="sm" style={styles.passIconAction} />
            </VisitorRequestCard>
          ))}
        </>
      ) : null}
      <Modal transparent animationType="slide" visible={Boolean(selectedVisitor)} onRequestClose={() => setSelectedVisitor(null)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setSelectedVisitor(null)}>
          <Pressable style={styles.quickPassSheet} onPress={(event) => event.stopPropagation()}>
            <Text style={styles.quickPassTitle}>{selectedVisitor?.full_name}</Text>
            <Text style={styles.quickPassText}>Create a pass valid until the end of today.</Text>
            <View style={styles.quickPassActions}>
              <Button label="Create today’s pass" onPress={createQuickPass} loading={createPreapproval.isPending} style={styles.quickPassButton} />
              <Button accessibilityLabel="Edit pass" leftIcon={<Pencil color={colors.text} size={20} />} variant="outline" onPress={editPass} style={styles.quickPassIconButton} />
              <Button accessibilityLabel="Cancel" leftIcon={<X color={colors.danger} size={20} />} variant="outline" onPress={() => setSelectedVisitor(null)} style={styles.quickPassIconButton} />
            </View>
          </Pressable>
        </Pressable>
      </Modal>
      <Modal animationType="slide" visible={showAllVisitors} onRequestClose={() => setShowAllVisitors(false)}>
        <SafeAreaView edges={["top", "left", "right"]} style={styles.allVisitorsScreen}>
          <View style={styles.allVisitorsHeader}><Text style={styles.allVisitorsTitle}>All visitors</Text><Button label="Close" variant="ghost" size="sm" onPress={() => setShowAllVisitors(false)} /></View>
          <ScrollView contentContainerStyle={styles.allVisitorsList} showsVerticalScrollIndicator={false}>
            {allVisitors.map((visitor) => <ReusableVisitorCard key={visitor.id} visitor={visitor} onPress={() => { setShowAllVisitors(false); setSelectedVisitor(visitor); }} onToggleFavorite={() => runAction(() => setFavorite.mutateAsync({ visitorId: visitor.id, isFavorite: !visitor.is_favorite }), "Could not update favorite")} />)}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </BaseScreen>
  );
}

function VisitorHeaderActions() {
  if (Platform.OS === "ios") {
    return <View style={styles.iosHeaderPill}><Pressable accessibilityLabel="Visitor history" onPress={() => router.push("/(resident)/visitor-history")} style={styles.iosHeaderAction}><History color={colors.text} size={22} strokeWidth={2.25} /></Pressable><View style={styles.iosHeaderDivider} /><Pressable accessibilityLabel="Create visitor pass" onPress={() => router.push("/(resident)/visitor-pass")} style={styles.iosHeaderAction}><Plus color={colors.text} size={24} strokeWidth={2.25} /></Pressable></View>;
  }

  return <View style={styles.headerActions}><Menu onPressTrigger={() => router.push("/(resident)/visitor-history")} roundedOutline><History color={colors.text} size={21} strokeWidth={2.25} /></Menu><Menu onPressTrigger={() => router.push("/(resident)/visitor-pass")} roundedOutline><Plus color={colors.text} size={22} strokeWidth={2.25} /></Menu></View>;
}

const styles = StyleSheet.create({
  summary: {
    alignItems: "center",
    backgroundColor: colors.primarySoft,
    borderRadius: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    padding: spacing.lg
  },
  summaryCopy: {
    flex: 1,
    gap: spacing.xs
  },
  eyebrow: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: "800"
  },
  summaryTitle: {
    ...typography.heading,
    color: colors.text
  },
  summaryText: {
    ...typography.caption,
    color: colors.textMuted
  },
  countWrap: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderRadius: 14,
    marginLeft: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm
  },
  count: {
    ...typography.heading,
    color: colors.primary
  },
  countLabel: {
    ...typography.caption,
    color: colors.textMuted
  },
  sectionHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: spacing.sm
  },
  sectionTitle: {
    ...typography.heading,
    color: colors.text
  },
  sectionCount: {
    ...typography.caption,
    color: colors.textMuted,
    fontWeight: "700"
  },
  actionButton: {
    flex: 1
  },
  headerActions: {
    flexDirection: "row",
    gap: spacing.sm
  },
  iosHeaderPill: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    height: 44,
    overflow: "hidden",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2
  },
  iosHeaderAction: {
    alignItems: "center",
    height: 44,
    justifyContent: "center",
    width: 46
  },
  iosHeaderDivider: {
    backgroundColor: colors.border,
    height: 22,
    width: StyleSheet.hairlineWidth
  },
  passPrimaryAction: {
    flex: 1
  },
  passIconAction: {
    paddingHorizontal: 0,
    width: 52
  },
  emptyHint: {
    ...typography.caption,
    color: colors.textMuted
  },
  modalBackdrop: {
    backgroundColor: "rgba(0, 0, 0, 0.28)",
    flex: 1,
    justifyContent: "flex-end"
  },
  quickPassSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    gap: spacing.md,
    padding: spacing.lg,
    paddingBottom: spacing.xl
  },
  quickPassTitle: {
    ...typography.heading,
    color: colors.text
  },
  quickPassText: {
    ...typography.body,
    color: colors.textMuted
  },
  quickPassActions: {
    flexDirection: "row",
    gap: spacing.sm,
    marginTop: spacing.sm
  },
  quickPassButton: {
    flex: 1
  },
  quickPassIconButton: {
    paddingHorizontal: 0,
    width: 52
  },
  frequentRow: {
    gap: spacing.md,
    paddingRight: spacing.lg
  },
  frequentCard: {
    width: 250
  },
  allVisitorsScreen: {
    backgroundColor: colors.background,
    flex: 1,
    paddingTop: spacing.xl
  },
  allVisitorsHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md
  },
  allVisitorsTitle: {
    ...typography.heading,
    color: colors.text
  },
  allVisitorsList: {
    gap: spacing.md,
    padding: spacing.lg,
    paddingBottom: spacing.xxl
  }
});
