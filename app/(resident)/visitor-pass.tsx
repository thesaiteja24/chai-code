import { DateTimePicker } from "@expo/ui/community/datetime-picker";
import { router, useLocalSearchParams } from "expo-router";
import { CalendarClock, ChevronDown, ChevronLeft, ChevronUp } from "lucide-react-native";
import { useEffect, useState } from "react";
import { Alert, Modal, Platform, Pressable, StyleSheet, Text, View } from "react-native";

import { BaseScreen } from "@/components/ui/base-screen";
import { Button } from "@/components/ui/Button";
import { Menu } from "@/components/ui/Menu";
import { TextField } from "@/components/ui/TextField";
import { useCreatePreapprovedVisitMutation, useResidentFlatsQuery, useUpdatePreapprovedVisitMutation } from "@/hooks/queries/visitors";
import { useSessionStore } from "@/stores/sessionStore";
import { colors } from "@/theme/colors";
import { spacing } from "@/theme/spacing";
import { typography } from "@/theme/typography";

import type { VisitorType } from "@/types/visitor";

const visitorTypes: Array<{ label: string; value: VisitorType }> = [
  { label: "Guest", value: "guest" },
  { label: "Cab", value: "cab" },
  { label: "Delivery", value: "delivery" },
  { label: "Maintenance", value: "service_staff" },
  { label: "Other", value: "other" }
];
const deliveryProviders = ["Amazon", "Flipkart", "Blinkit", "Zomato", "Swiggy", "Other"];
const cabProviders = ["Uber", "Ola", "Other"];
const durationOptions = ["2 hours", "Today", "Tonight", "Tomorrow", "Custom"] as const;
const etaOptions = [
  { label: "Now", minutes: 0 },
  { label: "15 min", minutes: 15 },
  { label: "30 min", minutes: 30 },
  { label: "1 hour", minutes: 60 }
] as const;

type DurationPreset = typeof durationOptions[number];
type PickerState = { field: "start" | "end"; mode: "date" | "time" };

function endOfDay(date: Date) {
  const value = new Date(date);
  value.setHours(23, 59, 59, 999);
  return value;
}

function tonight(date: Date) {
  const value = new Date(date);
  value.setHours(22, 0, 0, 0);
  return value > date ? value : endOfDay(date);
}

function durationEnd(preset: Exclude<DurationPreset, "Custom">, start: Date) {
  if (preset === "2 hours") return new Date(start.getTime() + 2 * 60 * 60 * 1000);
  if (preset === "Today") return endOfDay(start);
  if (preset === "Tonight") return tonight(start);
  const tomorrow = new Date(start);
  tomorrow.setDate(tomorrow.getDate() + 1);
  return endOfDay(tomorrow);
}

function dateTimeLabel(date: Date) {
  return date.toLocaleString(undefined, { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
}

export default function VisitorPassScreen() {
  const params = useLocalSearchParams<{ requestId?: string; flatId?: string; name?: string; phone?: string; type?: string; provider?: string; vehicleNumber?: string; purpose?: string; securityNotes?: string; guestCount?: string; validFrom?: string; validUntil?: string }>();
  const membershipId = useSessionStore((state) => state.membership?.id);
  const flats = useResidentFlatsQuery(membershipId);
  const createPreapproval = useCreatePreapprovedVisitMutation();
  const updatePreapproval = useUpdatePreapprovedVisitMutation();
  const [flatId, setFlatId] = useState("");
  const [visitorType, setVisitorType] = useState<VisitorType>("guest");
  const [visitorName, setVisitorName] = useState("");
  const [phone, setPhone] = useState("");
  const [purpose, setPurpose] = useState("");
  const [provider, setProvider] = useState("");
  const [guestCount, setGuestCount] = useState(1);
  const [vehicleNumber, setVehicleNumber] = useState("");
  const [securityNotes, setSecurityNotes] = useState("");
  const [arrivalEtaMinutes, setArrivalEtaMinutes] = useState(0);
  const [duration, setDuration] = useState<DurationPreset>("Today");
  const [validFrom, setValidFrom] = useState(new Date());
  const [validUntil, setValidUntil] = useState(endOfDay(new Date()));
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [picker, setPicker] = useState<PickerState | null>(null);
  const [draftDate, setDraftDate] = useState(new Date());

  useEffect(() => {
    if (!flatId && flats.data?.[0]) setFlatId(flats.data[0].id);
  }, [flatId, flats.data]);

  useEffect(() => {
    if (!params.name) return;

    const type = visitorTypes.some((option) => option.value === params.type) ? params.type as VisitorType : "guest";
    setFlatId(params.flatId ?? "");
    setVisitorType(type);
    setVisitorName(params.name);
    setPhone(params.phone ?? "");
    setProvider(params.provider ?? "");
    setVehicleNumber(params.vehicleNumber ?? "");
    setPurpose(params.purpose ?? "");
    setSecurityNotes(params.securityNotes ?? "");
    setGuestCount(Number(params.guestCount) || 1);
    if (params.validFrom && params.validUntil) {
      setValidFrom(new Date(params.validFrom));
      setValidUntil(new Date(params.validUntil));
      setDuration("Custom");
    }
    setShowAdvanced(true);
  }, [params.flatId, params.guestCount, params.name, params.phone, params.provider, params.purpose, params.securityNotes, params.type, params.validFrom, params.validUntil, params.vehicleNumber]);

  function selectType(type: VisitorType) {
    setVisitorType(type);
    setProvider("");
    setVisitorName("");
  }

  function selectDuration(nextDuration: DurationPreset) {
    setDuration(nextDuration);
    if (nextDuration !== "Custom") setValidUntil(durationEnd(nextDuration, validFrom));
  }

  function openPicker(field: PickerState["field"]) {
    setDraftDate(field === "start" ? validFrom : validUntil);
    setPicker({ field, mode: "date" });
  }

  function commitDate(field: PickerState["field"], date: Date) {
    if (field === "start") {
      setValidFrom(date);
      setValidUntil((current) => current > date ? current : endOfDay(date));
    } else {
      setValidUntil(date);
    }
    setPicker(null);
  }

  function handleAndroidPicker(date: Date) {
    if (!picker) return;
    if (picker.mode === "date") {
      const withExistingTime = new Date(date);
      withExistingTime.setHours(draftDate.getHours(), draftDate.getMinutes());
      setDraftDate(withExistingTime);
      setPicker({ ...picker, mode: "time" });
      return;
    }

    const withSelectedTime = new Date(draftDate);
    withSelectedTime.setHours(date.getHours(), date.getMinutes());
    commitDate(picker.field, withSelectedTime);
  }

  function resolvedVisitorName() {
    if (visitorType === "delivery" && provider && provider !== "Other") return `${provider} delivery`;
    return visitorName.trim();
  }

  function providerIsRequired() {
    return visitorType === "delivery" || visitorType === "cab";
  }

  async function createPass() {
    const name = resolvedVisitorName();
    if (!flatId || !name) {
      Alert.alert("Missing details", "Choose a flat and enter the required visitor details.");
      return;
    }
    if (providerIsRequired() && !provider) {
      Alert.alert("Missing details", "Choose the delivery or cab provider.");
      return;
    }
    if (validUntil <= validFrom) {
      Alert.alert("Invalid validity", "The expiry must be after the start time.");
      return;
    }

    try {
      const payload = {
        flatId,
        visitorName: name,
        visitorPhone: phone.trim() || undefined,
        visitorType,
        validFrom: validFrom.toISOString(),
        validUntil: validUntil.toISOString(),
        expectedArrivalAt: new Date(Date.now() + arrivalEtaMinutes * 60 * 1000).toISOString(),
        purpose: purpose.trim() || undefined,
        companyName: provider.trim() || undefined,
        vehicleNumber: vehicleNumber.trim() || undefined,
        securityNotes: securityNotes.trim() || undefined,
        guestCount
      };
      if (params.requestId) {
        await updatePreapproval.mutateAsync({ ...payload, requestId: params.requestId });
        router.back();
        return;
      }

      const request = await createPreapproval.mutateAsync(payload);
      router.replace({ pathname: "/(resident)/visitor-pass-qr", params: { token: request.pass_token, pin: request.pass_pin, name } });
    } catch (error) {
      Alert.alert("Could not create pass", error instanceof Error ? error.message : "Try again.");
    }
  }

  const selectedFlat = flats.data?.find((flat) => flat.id === flatId);
  const providerOptions = visitorType === "delivery" ? deliveryProviders : visitorType === "cab" ? cabProviders : [];
  const pickerMinimumDate = picker?.field === "end" ? validFrom : new Date();
  const needsName = visitorType !== "delivery" || provider === "Other";
  const nameLabel = visitorType === "guest" ? "Lead guest name" : visitorType === "cab" ? "Driver name" : visitorType === "service_staff" ? "Technician name" : "Visitor name";

  return (
    <BaseScreen title={params.requestId ? "Edit visitor pass" : "Create visitor pass"} headerLeft={() => <Menu onPressTrigger={() => router.back()} roundedOutline><ChevronLeft color={colors.text} size={24} /></Menu>} footer={<View style={styles.footer}><Button label="Cancel" variant="outline" onPress={() => router.back()} style={styles.footerButton} /><Button label={params.requestId ? "Save changes" : "Create pass"} onPress={createPass} loading={createPreapproval.isPending || updatePreapproval.isPending} style={styles.footerButton} /></View>}>
      <View style={styles.intro}><Text style={styles.introTitle}>Who is arriving?</Text><Text style={styles.introText}>Create a clear pass in a few taps.</Text></View>
      {flats.data && flats.data.length > 1 ? <View style={styles.fieldGroup}><Text style={styles.fieldLabel}>FLAT</Text><View style={styles.options}>{flats.data.map((flat) => <Button key={flat.id} label={flat.flat_number} size="sm" variant={flatId === flat.id ? "primary" : "outline"} onPress={() => setFlatId(flat.id)} />)}</View></View> : selectedFlat ? <Text style={styles.flatHint}>Flat {selectedFlat.flat_number}</Text> : null}
      <View style={styles.fieldGroup}><Text style={styles.fieldLabel}>VISITOR TYPE</Text><View style={styles.options}>{visitorTypes.map((type) => <Button key={type.value} label={type.label} size="sm" variant={visitorType === type.value ? "primary" : "outline"} onPress={() => selectType(type.value)} />)}</View></View>
      {providerOptions.length > 0 ? <View style={styles.fieldGroup}><Text style={styles.fieldLabel}>{visitorType === "delivery" ? "DELIVERY PARTNER" : "CAB PROVIDER"}</Text><View style={styles.options}>{providerOptions.map((option) => <Button key={option} label={option} size="sm" variant={provider === option ? "primary" : "outline"} onPress={() => setProvider(option)} />)}</View></View> : null}
      {needsName ? <TextField label={nameLabel} value={visitorName} onChangeText={setVisitorName} placeholder={visitorType === "cab" ? "e.g. Ravi Kumar" : "e.g. Meera Shah"} autoCapitalize="words" /> : null}
      {visitorType === "service_staff" ? <TextField label="Service or company" value={provider} onChangeText={setProvider} placeholder="e.g. Urban Company" autoCapitalize="words" /> : null}
      {visitorType === "delivery" && provider === "Other" ? <TextField label="Delivery partner" value={visitorName} onChangeText={setVisitorName} placeholder="e.g. Porter" autoCapitalize="words" /> : null}
      <View style={styles.fieldGroup}><Text style={styles.fieldLabel}>ARRIVING</Text><View style={styles.options}>{etaOptions.map((option) => <Button key={option.minutes} label={option.label} size="sm" variant={arrivalEtaMinutes === option.minutes ? "primary" : "outline"} onPress={() => setArrivalEtaMinutes(option.minutes)} />)}</View></View>
      <View style={styles.fieldGroup}><Text style={styles.fieldLabel}>VALID FOR</Text><View style={styles.options}>{durationOptions.map((option) => <Button key={option} label={option} size="sm" variant={duration === option ? "primary" : "outline"} onPress={() => selectDuration(option)} />)}</View></View>
      {duration === "Custom" ? <View style={styles.customTiming}><DateTimeField label="Starts" value={validFrom} onPress={() => openPicker("start")} /><DateTimeField label="Expires" value={validUntil} onPress={() => openPicker("end")} /></View> : null}
      <Pressable onPress={() => setShowAdvanced((open) => !open)} style={styles.advancedTrigger}><Text style={styles.advancedLabel}>Advanced</Text>{showAdvanced ? <ChevronUp color={colors.textMuted} size={18} /> : <ChevronDown color={colors.textMuted} size={18} />}</Pressable>
      {showAdvanced ? <View style={styles.advancedFields}>
        <TextField label="Phone number" value={phone} onChangeText={setPhone} placeholder="Optional, for gate search" keyboardType="phone-pad" />
        <TextField label="Purpose" value={purpose} onChangeText={setPurpose} placeholder={visitorType === "delivery" ? "Optional, e.g. leave at door" : "Optional, e.g. dinner"} />
        <TextField label="Vehicle number" value={vehicleNumber} onChangeText={setVehicleNumber} placeholder="Optional, e.g. AP39 XX 1234" autoCapitalize="characters" />
        {visitorType === "guest" ? <View style={styles.fieldGroup}><Text style={styles.fieldLabel}>NUMBER OF GUESTS</Text><View style={styles.options}>{[1, 2, 3, 4, 5].map((count) => <Button key={count} label={String(count)} size="sm" variant={guestCount === count ? "primary" : "outline"} onPress={() => setGuestCount(count)} />)}</View></View> : null}
        <TextField label="Notes for security" value={securityNotes} onChangeText={setSecurityNotes} placeholder="Optional, e.g. use service entrance" multiline style={styles.notesInput} />
      </View> : null}
      {Platform.OS === "android" && picker ? <DateTimePicker value={draftDate} mode={picker.mode} minimumDate={pickerMinimumDate} onDismiss={() => setPicker(null)} onValueChange={(_, date) => handleAndroidPicker(date)} accentColor={colors.primary} /> : null}
      {Platform.OS === "ios" ? <Modal transparent visible={Boolean(picker)} animationType="slide" onRequestClose={() => setPicker(null)}><View style={styles.modalBackdrop}><View style={styles.pickerSheet}><View style={styles.pickerHeader}><Button label="Cancel" variant="ghost" size="sm" onPress={() => setPicker(null)} /><Text style={styles.pickerTitle}>{picker?.field === "start" ? "Starts" : "Expires"}</Text><Button label="Done" variant="ghost" size="sm" onPress={() => picker && commitDate(picker.field, draftDate)} /></View>{picker ? <DateTimePicker value={draftDate} mode="datetime" display="spinner" minimumDate={pickerMinimumDate} onValueChange={(_, date) => setDraftDate(date)} accentColor={colors.primary} /> : null}</View></View></Modal> : null}
    </BaseScreen>
  );
}

function DateTimeField({ label, value, onPress }: { label: string; value: Date; onPress: () => void }) {
  return <View style={styles.fieldGroup}><Text style={styles.fieldLabel}>{label.toUpperCase()}</Text><Pressable onPress={onPress} style={({ pressed }) => [styles.dateTimeField, pressed ? styles.pressed : null]}><CalendarClock color={colors.primary} size={20} /><Text style={styles.dateTimeText}>{dateTimeLabel(value)}</Text></Pressable></View>;
}

const styles = StyleSheet.create({
  intro: { gap: spacing.xs }, introTitle: { ...typography.heading, color: colors.text }, introText: { ...typography.body, color: colors.textMuted }, fieldGroup: { gap: spacing.sm }, fieldLabel: { ...typography.caption, color: colors.textMuted, fontWeight: "800" }, options: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }, flatHint: { ...typography.body, color: colors.textMuted }, customTiming: { gap: spacing.md }, advancedTrigger: { alignItems: "center", borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth, flexDirection: "row", justifyContent: "space-between", marginTop: spacing.sm, paddingTop: spacing.lg }, advancedLabel: { ...typography.body, color: colors.text, fontWeight: "700" }, advancedFields: { gap: spacing.lg }, notesInput: { minHeight: 88, paddingTop: spacing.md, textAlignVertical: "top" }, dateTimeField: { alignItems: "center", backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 12, borderWidth: 1, flexDirection: "row", gap: spacing.sm, minHeight: 52, paddingHorizontal: spacing.md }, dateTimeText: { ...typography.body, color: colors.text, fontWeight: "700" }, pressed: { opacity: 0.7 }, footer: { flexDirection: "row", gap: spacing.sm }, footerButton: { flex: 1 }, modalBackdrop: { backgroundColor: "rgba(0, 0, 0, 0.28)", flex: 1, justifyContent: "flex-end" }, pickerSheet: { backgroundColor: colors.surface, borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingBottom: spacing.xl, paddingHorizontal: spacing.lg, paddingTop: spacing.sm }, pickerHeader: { alignItems: "center", flexDirection: "row", justifyContent: "space-between" }, pickerTitle: { ...typography.body, color: colors.text, fontWeight: "700" }
});
