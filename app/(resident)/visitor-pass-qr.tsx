import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import QRCode from "react-native-qrcode-svg";
import { router, useLocalSearchParams } from "expo-router";
import { ChevronLeft, Share2 } from "lucide-react-native";
import { useRef, useState } from "react";
import { Alert, StyleSheet, Text, View } from "react-native";

import { BaseScreen } from "@/components/ui/base-screen";
import { Button } from "@/components/ui/Button";
import { Menu } from "@/components/ui/Menu";
import { colors } from "@/theme/colors";
import { spacing } from "@/theme/spacing";
import { typography } from "@/theme/typography";

export default function VisitorPassQrScreen() {
  const { token, pin, name } = useLocalSearchParams<{ token: string; pin: string; name: string }>();
  const qrValue = `portl://visitor-pass/${token}`;
  const qrCodeRef = useRef<{ toDataURL: (callback: (data: string) => void) => void } | null>(null);
  const [isSharing, setIsSharing] = useState(false);

  const sharePass = async () => {
    if (!qrCodeRef.current || isSharing) return;

    setIsSharing(true);
    try {
      const base64Png = await new Promise<string>((resolve) => qrCodeRef.current?.toDataURL(resolve));
      const fileUri = `${FileSystem.cacheDirectory}portl-visitor-pass-${token}.png`;

      await FileSystem.writeAsStringAsync(fileUri, base64Png, {
        encoding: FileSystem.EncodingType.Base64,
      });

      if (!(await Sharing.isAvailableAsync())) {
        Alert.alert("Sharing is unavailable", "This device does not support sharing files.");
        return;
      }

      await Sharing.shareAsync(fileUri, {
        dialogTitle: "Share visitor pass",
        mimeType: "image/png",
        UTI: "public.png",
      });
    } catch {
      Alert.alert("Could not share pass", "Try again.");
    } finally {
      setIsSharing(false);
    }
  };

  return <BaseScreen title="Visitor QR pass" headerLeft={() => <Menu onPressTrigger={() => router.back()} roundedOutline><ChevronLeft color={colors.text} size={24} /></Menu>}><View style={styles.content}><Text style={styles.title}>{name || "Visitor"}</Text><Text style={styles.message}>Send the QR or give the visitor this entry PIN.</Text><View style={styles.qr}><QRCode getRef={(ref) => { qrCodeRef.current = ref; }} value={qrValue} size={220} color={colors.text} backgroundColor={colors.surface} /></View>{pin ? <View style={styles.pin}><Text style={styles.pinLabel}>ENTRY PIN</Text><Text style={styles.pinValue}>{pin}</Text></View> : null}<Button label={isSharing ? "Preparing pass..." : "Share QR pass"} leftIcon={<Share2 color={colors.surface} size={20} />} disabled={isSharing} onPress={sharePass} /></View></BaseScreen>;
}

const styles = StyleSheet.create({ content: { alignItems: "center", gap: spacing.lg, paddingTop: spacing.xxl }, title: { ...typography.heading, color: colors.text }, message: { ...typography.body, color: colors.textMuted, textAlign: "center" }, qr: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, padding: spacing.xl, shadowColor: "#000000", shadowOpacity: 0.05, shadowRadius: 4 }, pin: { alignItems: "center", backgroundColor: colors.primarySoft, borderRadius: 12, gap: spacing.xs, paddingHorizontal: spacing.xl, paddingVertical: spacing.md }, pinLabel: { ...typography.caption, color: colors.primary, fontWeight: "800" }, pinValue: { color: colors.text, fontSize: 30, fontWeight: "800", letterSpacing: 4 } });
