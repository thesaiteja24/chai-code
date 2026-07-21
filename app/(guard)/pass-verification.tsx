import { CameraView, useCameraPermissions } from "expo-camera";
import { router } from "expo-router";
import { Camera, ChevronLeft, ScanLine } from "lucide-react-native";
import { useState } from "react";
import { Alert, Keyboard, StyleSheet, Text, View } from "react-native";

import { BaseScreen } from "@/components/ui/base-screen";
import { Button } from "@/components/ui/Button";
import { Menu } from "@/components/ui/Menu";
import { TextField } from "@/components/ui/TextField";
import { VisitorRequestCard } from "@/features/visitors/VisitorRequestCard";
import { useMarkVisitorEntryMutation, useVerifyVisitorPassPinMutation, useVerifyVisitorPassTokenMutation } from "@/hooks/queries/visitors";
import { colors } from "@/theme/colors";
import { spacing } from "@/theme/spacing";
import { typography } from "@/theme/typography";

import type { VisitorRequestDetails } from "@/types/visitor";

function parsePassToken(value: string) {
  const match = value.match(/^portl:\/\/visitor-pass\/([0-9a-f-]{36})$/i);
  return match?.[1] ?? null;
}

export default function PassVerificationScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const verifyToken = useVerifyVisitorPassTokenMutation();
  const verifyPin = useVerifyVisitorPassPinMutation();
  const markEntry = useMarkVisitorEntryMutation();
  const [pin, setPin] = useState("");
  const [scanning, setScanning] = useState(true);
  const [verifiedPass, setVerifiedPass] = useState<VisitorRequestDetails | null>(null);

  async function verifyWithToken(token: string) {
    setScanning(false);
    try {
      setVerifiedPass(await verifyToken.mutateAsync(token));
    } catch (error) {
      Alert.alert("Pass not valid", error instanceof Error ? error.message : "Try another QR or PIN.");
      setScanning(true);
    }
  }

  async function verifyWithPin() {
    if (!/^\d{6}$/.test(pin)) {
      Alert.alert("Enter six digits", "Ask the visitor for their six-digit entry PIN.");
      return;
    }

    Keyboard.dismiss();
    try {
      setVerifiedPass(await verifyPin.mutateAsync(pin));
    } catch (error) {
      Alert.alert("Pass not valid", error instanceof Error ? error.message : "Try another PIN.");
    }
  }

  async function confirmEntry() {
    if (!verifiedPass) return;
    try {
      await markEntry.mutateAsync(verifiedPass.id);
      Alert.alert("Entry recorded", `${verifiedPass.visitor.full_name} has entered Flat ${verifiedPass.flat.flat_number}.`, [{ text: "Done", onPress: () => router.back() }]);
    } catch (error) {
      Alert.alert("Could not mark entry", error instanceof Error ? error.message : "Try again.");
    }
  }

  return (
    <BaseScreen title="Verify visitor pass" headerLeft={() => <Menu onPressTrigger={() => router.back()} roundedOutline><ChevronLeft color={colors.text} size={24} /></Menu>}>
      {!verifiedPass ? <>
        <View style={styles.intro}><Text style={styles.title}>Scan or enter a PIN</Text><Text style={styles.message}>Verify a visitor before allowing entry.</Text></View>
        {!permission ? <View style={styles.cameraPlaceholder}><Camera color={colors.textMuted} size={32} /></View> : null}
        {permission && !permission.granted ? <View style={styles.cameraPlaceholder}><Camera color={colors.textMuted} size={32} /><Text style={styles.cameraText}>Camera access is needed to scan QR passes.</Text><Button label="Allow camera" onPress={requestPermission} /></View> : null}
        {permission?.granted ? <View style={styles.cameraFrame}><CameraView style={styles.camera} facing="back" barcodeScannerSettings={{ barcodeTypes: ["qr"] }} onBarcodeScanned={scanning ? ({ data }) => { const token = parsePassToken(data); if (token) void verifyWithToken(token); } : undefined} /><View pointerEvents="none" style={styles.scanOverlay}><ScanLine color={colors.surface} size={42} /></View></View> : null}
        <View style={styles.pinSection}><Text style={styles.orLabel}>OR ENTER PIN</Text><View style={styles.pinRow}><TextField label="Entry PIN" value={pin} onChangeText={(value) => setPin(value.replace(/\D/g, "").slice(0, 6))} placeholder="000000" keyboardType="number-pad" maxLength={6} style={styles.pinInput} /><Button label="Verify" onPress={verifyWithPin} loading={verifyPin.isPending} style={styles.verifyButton} /></View></View>
      </> : <>
        <View style={styles.verifiedBanner}><Text style={styles.verifiedLabel}>PASS VERIFIED</Text><Text style={styles.verifiedText}>The visitor has arrived at the gate.</Text></View>
        <VisitorRequestCard request={verifiedPass} />
        <Button label="Mark entry" onPress={confirmEntry} loading={markEntry.isPending} />
        <Button label="Scan another pass" variant="outline" onPress={() => { setVerifiedPass(null); setPin(""); setScanning(true); }} />
      </>}
    </BaseScreen>
  );
}

const styles = StyleSheet.create({
  intro: { gap: spacing.xs }, title: { ...typography.heading, color: colors.text }, message: { ...typography.body, color: colors.textMuted }, cameraFrame: { backgroundColor: "#111111", borderRadius: 16, height: 300, overflow: "hidden", position: "relative" }, camera: { flex: 1 }, scanOverlay: { alignItems: "center", bottom: 0, justifyContent: "center", left: 0, position: "absolute", right: 0, top: 0 }, cameraPlaceholder: { alignItems: "center", backgroundColor: colors.surfaceMuted, borderRadius: 16, gap: spacing.md, justifyContent: "center", minHeight: 220, padding: spacing.lg }, cameraText: { ...typography.body, color: colors.textMuted, textAlign: "center" }, pinSection: { gap: spacing.sm }, orLabel: { ...typography.caption, color: colors.textMuted, fontWeight: "800" }, pinRow: { alignItems: "flex-end", flexDirection: "row", gap: spacing.sm }, pinInput: { flex: 1, fontSize: 20, fontWeight: "700", letterSpacing: 6 }, verifyButton: { marginBottom: 0 }, verifiedBanner: { backgroundColor: colors.primarySoft, borderRadius: 12, gap: spacing.xs, padding: spacing.lg }, verifiedLabel: { ...typography.caption, color: colors.primary, fontWeight: "800" }, verifiedText: { ...typography.body, color: colors.text }
});
