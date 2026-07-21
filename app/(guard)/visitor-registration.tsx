import { router } from "expo-router";
import { ChevronDown, ChevronLeft, ChevronUp } from "lucide-react-native";
import { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";

import { BaseScreen } from "@/components/ui/base-screen";
import { Button } from "@/components/ui/Button";
import { Menu } from "@/components/ui/Menu";
import { TextField } from "@/components/ui/TextField";
import { useCreateGuardVisitorRequestMutation, useSocietyFlatsQuery } from "@/hooks/queries/visitors";
import { useSessionStore } from "@/stores/sessionStore";
import { colors } from "@/theme/colors";
import { spacing } from "@/theme/spacing";
import { typography } from "@/theme/typography";

import type { VisitorType } from "@/types/visitor";

const visitorTypes: Array<{ label: string; value: VisitorType }> = [
  { label: "Delivery", value: "delivery" },
  { label: "Cab", value: "cab" },
  { label: "Guest", value: "guest" },
  { label: "Service", value: "service_staff" },
  { label: "Other", value: "other" }
];
const deliveryProviders = ["Amazon", "Flipkart", "Blinkit", "Zomato", "Swiggy", "Other"];
const cabProviders = ["Uber", "Ola", "Other"];

export default function NewVisitorScreen() {
  const societyId = useSessionStore((state) => state.membership?.society_id);
  const flats = useSocietyFlatsQuery(societyId);
  const createRequest = useCreateGuardVisitorRequestMutation();
  const [flatId, setFlatId] = useState("");
  const [visitorName, setVisitorName] = useState("");
  const [phone, setPhone] = useState("");
  const [purpose, setPurpose] = useState("");
  const [provider, setProvider] = useState("");
  const [vehicleNumber, setVehicleNumber] = useState("");
  const [securityNotes, setSecurityNotes] = useState("");
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [visitorType, setVisitorType] = useState<VisitorType>("delivery");
  const selectedFlat = flats.data?.find((flat) => flat.id === flatId);
  const providerOptions = visitorType === "delivery" ? deliveryProviders : visitorType === "cab" ? cabProviders : [];
  const needsName = visitorType !== "delivery" || provider === "Other";
  const nameLabel = visitorType === "cab" ? "Driver name" : visitorType === "service_staff" ? "Technician name" : visitorType === "guest" ? "Guest name" : "Visitor name";

  function selectType(type: VisitorType) {
    setVisitorType(type);
    setProvider("");
    setVisitorName("");
  }

  function resolvedVisitorName() {
    if (visitorType === "delivery" && provider && provider !== "Other") return `${provider} delivery`;
    return visitorName.trim();
  }

  async function handleSubmit() {
    const name = resolvedVisitorName();
    if (!selectedFlat || !name) {
      Alert.alert("Missing details", "Choose a flat and enter the required visitor details.");
      return;
    }
    if (providerOptions.length > 0 && !provider) {
      Alert.alert("Missing details", "Choose the delivery or cab provider.");
      return;
    }

    try {
      await createRequest.mutateAsync({
        flatId: selectedFlat.id,
        visitorName: name,
        visitorPhone: phone.trim() || undefined,
        visitorType,
        purpose: purpose.trim() || undefined,
        companyName: provider.trim() || undefined,
        vehicleNumber: vehicleNumber.trim() || undefined,
        securityNotes: securityNotes.trim() || undefined,
        expectedArrivalAt: new Date().toISOString(),
        validUntil: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString()
      });
      setFlatId("");
      setVisitorName("");
      setPhone("");
      setPurpose("");
      setProvider("");
      setVehicleNumber("");
      setSecurityNotes("");
      Alert.alert("Request sent", `Approval request sent to Flat ${selectedFlat.flat_number}.`);
    } catch (error) {
      Alert.alert("Could not send request", error instanceof Error ? error.message : "Try again.");
    }
  }

  return (
    <BaseScreen title="Register visitor" headerLeft={() => <Menu onPressTrigger={() => router.back()} roundedOutline><ChevronLeft color={colors.text} size={24} strokeWidth={2.5} /></Menu>} footer={<Button label="Send approval request" onPress={handleSubmit} loading={createRequest.isPending} />}>
      <View style={styles.intro}><Text style={styles.introTitle}>Register an arrival</Text><Text style={styles.introText}>The resident receives an approval request immediately. It remains valid for two hours.</Text></View>
      <View style={styles.fieldGroup}><Text style={styles.fieldLabel}>VISIT TYPE</Text><View style={styles.options}>{visitorTypes.map((type) => <Button key={type.value} label={type.label} onPress={() => selectType(type.value)} size="sm" variant={visitorType === type.value ? "primary" : "outline"} />)}</View></View>
      <View style={styles.fieldGroup}><Text style={styles.fieldLabel}>DESTINATION FLAT</Text><Menu items={(flats.data ?? []).map((flat) => ({ id: flat.id, title: `Flat ${flat.flat_number}`, onPress: () => setFlatId(flat.id) }))}><View style={styles.flatSelect}><Text style={selectedFlat ? styles.flatValue : styles.flatPlaceholder}>{selectedFlat ? `Flat ${selectedFlat.flat_number}` : "Choose flat"}</Text></View></Menu></View>
      {providerOptions.length > 0 ? <View style={styles.fieldGroup}><Text style={styles.fieldLabel}>{visitorType === "delivery" ? "DELIVERY PARTNER" : "CAB PROVIDER"}</Text><View style={styles.options}>{providerOptions.map((option) => <Button key={option} label={option} size="sm" variant={provider === option ? "primary" : "outline"} onPress={() => setProvider(option)} />)}</View></View> : null}
      {needsName ? <TextField label={nameLabel} value={visitorName} onChangeText={setVisitorName} placeholder={visitorType === "cab" ? "e.g. Ravi Kumar" : "e.g. Rahul Sharma"} autoCapitalize="words" /> : null}
      {visitorType === "service_staff" ? <TextField label="Service or company" value={provider} onChangeText={setProvider} placeholder="e.g. Urban Company" autoCapitalize="words" /> : null}
      {visitorType === "delivery" && provider === "Other" ? <TextField label="Delivery partner" value={visitorName} onChangeText={setVisitorName} placeholder="e.g. Porter" autoCapitalize="words" /> : null}
      {visitorType === "cab" ? <TextField label="Vehicle number" value={vehicleNumber} onChangeText={setVehicleNumber} placeholder="e.g. AP39 XX 1234" autoCapitalize="characters" /> : null}
      <Pressable onPress={() => setShowAdvanced((open) => !open)} style={styles.advancedTrigger}><Text style={styles.advancedLabel}>Additional details</Text>{showAdvanced ? <ChevronUp color={colors.textMuted} size={18} /> : <ChevronDown color={colors.textMuted} size={18} />}</Pressable>
      {showAdvanced ? <View style={styles.advancedFields}><TextField label="Phone number" value={phone} onChangeText={setPhone} placeholder="Optional, for gate search" keyboardType="phone-pad" />{visitorType !== "cab" ? <TextField label="Vehicle number" value={vehicleNumber} onChangeText={setVehicleNumber} placeholder="Optional, e.g. AP39 XX 1234" autoCapitalize="characters" /> : null}<TextField label="Purpose" value={purpose} onChangeText={setPurpose} placeholder="Optional, e.g. parcel pickup" /><TextField label="Notes for security" value={securityNotes} onChangeText={setSecurityNotes} placeholder="Optional, e.g. use service entrance" multiline style={styles.notesInput} /></View> : null}
    </BaseScreen>
  );
}

const styles = StyleSheet.create({
  intro: { gap: spacing.xs }, introTitle: { ...typography.heading, color: colors.text }, introText: { ...typography.body, color: colors.textMuted }, fieldGroup: { gap: spacing.sm }, fieldLabel: { ...typography.caption, color: colors.textMuted, fontWeight: "800" }, options: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }, flatSelect: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 8, borderWidth: 1, justifyContent: "center", minHeight: 52, paddingHorizontal: spacing.md }, flatValue: { ...typography.body, color: colors.text }, flatPlaceholder: { ...typography.body, color: colors.textMuted }, advancedTrigger: { alignItems: "center", borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth, flexDirection: "row", justifyContent: "space-between", marginTop: spacing.sm, paddingTop: spacing.lg }, advancedLabel: { ...typography.body, color: colors.text, fontWeight: "700" }, advancedFields: { gap: spacing.lg }, notesInput: { minHeight: 88, paddingTop: spacing.md, textAlignVertical: "top" }
});
