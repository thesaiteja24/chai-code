import { useMemo, useState } from "react";
import { Alert, StyleSheet, Text } from "react-native";

import { BaseScreen } from "@/components/ui/base-screen";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { TextField } from "@/components/ui/TextField";
import { useCreateGuardVisitorRequestMutation, useSocietyFlatsQuery } from "@/hooks/queries/visitors";
import { useSessionStore } from "@/stores/sessionStore";
import { colors } from "@/theme/colors";
import { typography } from "@/theme/typography";

import type { VisitorType } from "@/types/visitor";

const visitorTypes: VisitorType[] = ["delivery", "cab", "guest", "service_staff"];

export default function NewVisitorScreen() {
  const societyId = useSessionStore((state) => state.membership?.society_id);
  const flats = useSocietyFlatsQuery(societyId);
  const createRequest = useCreateGuardVisitorRequestMutation();
  const [flatNumber, setFlatNumber] = useState("");
  const [visitorName, setVisitorName] = useState("");
  const [phone, setPhone] = useState("");
  const [purpose, setPurpose] = useState("");
  const [visitorType, setVisitorType] = useState<VisitorType>("delivery");
  const matchedFlat = useMemo(
    () => flats.data?.find((flat) => flat.flat_number.toLowerCase() === flatNumber.trim().toLowerCase()),
    [flatNumber, flats.data]
  );

  async function handleSubmit() {
    if (!matchedFlat || !visitorName.trim()) {
      Alert.alert("Missing details", "Enter a valid flat number and visitor name.");
      return;
    }

    try {
      await createRequest.mutateAsync({
        flatId: matchedFlat.id,
        visitorName: visitorName.trim(),
        visitorPhone: phone.trim() || undefined,
        visitorType,
        purpose: purpose.trim() || undefined,
        validUntil: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString()
      });
      setVisitorName("");
      setPhone("");
      setPurpose("");
      Alert.alert("Request sent", `Approval request sent to Flat ${matchedFlat.flat_number}.`);
    } catch (error) {
      Alert.alert("Could not send request", error instanceof Error ? error.message : "Try again.");
    }
  }

  return (
    <BaseScreen title="Register visitor" subtitle="Raise an approval request when no active pass is available.">
      <Card>
        <TextField label="Flat number" value={flatNumber} onChangeText={setFlatNumber} placeholder="e.g. A-1201" autoCapitalize="characters" />
        {flatNumber.trim() ? <Text style={[styles.match, matchedFlat ? styles.matchFound : styles.matchMissing]}>{matchedFlat ? `Flat ${matchedFlat.flat_number} found` : "Flat not found"}</Text> : null}
        <TextField label="Visitor name" value={visitorName} onChangeText={setVisitorName} placeholder="e.g. Rahul Sharma" autoCapitalize="words" />
        <Button
          label={`Type: ${visitorType.replace("_", " ")}`}
          variant="secondary"
          onPress={() => Alert.alert("Visitor type", undefined, visitorTypes.map((type) => ({ text: type.replace("_", " "), onPress: () => setVisitorType(type) })))}
        />
        <TextField label="Phone (optional)" value={phone} onChangeText={setPhone} placeholder="For records and search" keyboardType="phone-pad" />
        <TextField label="Purpose (optional)" value={purpose} onChangeText={setPurpose} placeholder="Delivery, pickup, visit" />
        <Button label="Send approval request" onPress={handleSubmit} loading={createRequest.isPending} />
      </Card>
    </BaseScreen>
  );
}

const styles = StyleSheet.create({
  match: {
    ...typography.caption
  },
  matchFound: {
    color: colors.success
  },
  matchMissing: {
    color: colors.danger
  }
});
