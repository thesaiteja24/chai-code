import { useEffect, useState } from "react";
import { Alert, StyleSheet, Text, View } from "react-native";

import { BaseScreen } from "@/components/ui/base-screen";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { TextField } from "@/components/ui/TextField";
import { VisitorRequestCard } from "@/features/visitors/VisitorRequestCard";
import {
  useApproveVisitorRequestMutation,
  useCancelVisitorRequestMutation,
  useCreatePreapprovedVisitMutation,
  useRejectVisitorRequestMutation,
  useResidentFlatsQuery,
  useResidentVisitorRequestsQuery
} from "@/hooks/queries/visitors";
import { useSessionStore } from "@/stores/sessionStore";
import { colors } from "@/theme/colors";
import { typography } from "@/theme/typography";

export default function ResidentVisitorsScreen() {
  const membershipId = useSessionStore((state) => state.membership?.id);
  const flats = useResidentFlatsQuery(membershipId);
  const requests = useResidentVisitorRequestsQuery(membershipId);
  const createPreapproval = useCreatePreapprovedVisitMutation();
  const approveRequest = useApproveVisitorRequestMutation();
  const rejectRequest = useRejectVisitorRequestMutation();
  const cancelRequest = useCancelVisitorRequestMutation();
  const [showForm, setShowForm] = useState(false);
  const [flatId, setFlatId] = useState("");
  const [visitorName, setVisitorName] = useState("");
  const [phone, setPhone] = useState("");
  const [purpose, setPurpose] = useState("");

  useEffect(() => {
    if (!flatId && flats.data?.[0]) {
      setFlatId(flats.data[0].id);
    }
  }, [flatId, flats.data]);

  async function handlePreapproval() {
    if (!flatId || !visitorName.trim()) {
      Alert.alert("Missing details", "Choose a flat and enter the visitor name.");
      return;
    }

    try {
      const validFrom = new Date();
      const validUntil = new Date(validFrom.getTime() + 4 * 60 * 60 * 1000);
      await createPreapproval.mutateAsync({
        flatId,
        visitorName: visitorName.trim(),
        visitorPhone: phone.trim() || undefined,
        visitorType: "guest",
        validFrom: validFrom.toISOString(),
        validUntil: validUntil.toISOString(),
        purpose: purpose.trim() || undefined
      });
      setVisitorName("");
      setPhone("");
      setPurpose("");
      setShowForm(false);
    } catch (error) {
      Alert.alert("Could not create pass", error instanceof Error ? error.message : "Try again.");
    }
  }

  async function runAction(action: () => Promise<unknown>, failureTitle: string) {
    try {
      await action();
    } catch (error) {
      Alert.alert(failureTitle, error instanceof Error ? error.message : "Try again.");
    }
  }

  const pendingRequests = requests.data?.filter((request) => request.status === "pending") ?? [];
  const upcomingPasses = requests.data?.filter(
    (request) => request.request_source === "resident_preapproval" && request.status === "approved" && (!request.valid_until || new Date(request.valid_until).getTime() >= Date.now())
  ) ?? [];
  const selectedFlat = flats.data?.find((flat) => flat.id === flatId);

  return (
    <BaseScreen title="Visitors" subtitle="Approve arrivals and create guest passes.">
      <Button label={showForm ? "Close guest pass" : "Pre-approve guest"} onPress={() => setShowForm((value) => !value)} />

      {showForm ? (
        <Card>
          <Text style={styles.heading}>Guest pass</Text>
          {flats.data && flats.data.length > 1 ? (
            <Button
              label={selectedFlat ? `Flat ${selectedFlat.flat_number}` : "Choose flat"}
              variant="secondary"
              onPress={() => Alert.alert("Choose flat", undefined, flats.data.map((flat) => ({ text: flat.flat_number, onPress: () => setFlatId(flat.id) })))}
            />
          ) : null}
          <TextField label="Guest name" value={visitorName} onChangeText={setVisitorName} placeholder="e.g. Meera Shah" autoCapitalize="words" />
          <TextField label="Phone (optional)" value={phone} onChangeText={setPhone} placeholder="For gate search" keyboardType="phone-pad" />
          <TextField label="Purpose (optional)" value={purpose} onChangeText={setPurpose} placeholder="Dinner, repair, pickup" />
          <Text style={styles.note}>Valid for four hours from now.</Text>
          <Button label="Create guest pass" onPress={handlePreapproval} loading={createPreapproval.isPending} />
        </Card>
      ) : null}

      <Text style={styles.sectionTitle}>Needs your approval</Text>
      {pendingRequests.length === 0 ? <EmptyState title="No pending approvals" message="Requests raised by the gate will appear here." /> : null}
      {pendingRequests.map((request) => (
        <VisitorRequestCard key={request.id} request={request}>
          <Button label="Approve entry" onPress={() => runAction(() => approveRequest.mutateAsync(request.id), "Could not approve visitor")} loading={approveRequest.isPending} />
          <Button label="Reject" variant="secondary" onPress={() => runAction(() => rejectRequest.mutateAsync(request.id), "Could not reject visitor")} loading={rejectRequest.isPending} />
        </VisitorRequestCard>
      ))}

      <Text style={styles.sectionTitle}>Upcoming guest passes</Text>
      {upcomingPasses.length === 0 ? <EmptyState title="No upcoming passes" message="Pre-approved guests will appear here until they arrive or the pass expires." /> : null}
      {upcomingPasses.map((request) => (
        <VisitorRequestCard key={request.id} request={request}>
          <Button label="Cancel pass" variant="secondary" onPress={() => runAction(() => cancelRequest.mutateAsync(request.id), "Could not cancel pass")} loading={cancelRequest.isPending} />
        </VisitorRequestCard>
      ))}
    </BaseScreen>
  );
}

const styles = StyleSheet.create({
  heading: {
    ...typography.heading,
    color: colors.text
  },
  sectionTitle: {
    ...typography.heading,
    color: colors.text
  },
  note: {
    ...typography.caption,
    color: colors.textMuted
  }
});
