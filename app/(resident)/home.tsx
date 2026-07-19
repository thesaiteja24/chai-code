import { router } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

import { BaseScreen } from "@/components/ui/base-screen";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { StatTile } from "@/components/ui/StatTile";
import { useSessionStore } from "@/stores/sessionStore";
import { colors } from "@/theme/colors";
import { typography } from "@/theme/typography";

export default function ResidentHomeScreen() {
  const name = useSessionStore((state) => state.profile?.full_name?.split(" ")[0] ?? "Resident");

  return (
    <BaseScreen title={`Hi, ${name}`} subtitle="Your home and community at a glance.">
      <View style={styles.stats}>
        <StatTile label="Pending visitors" value="0" />
        <StatTile label="Open tickets" value="0" />
      </View>
      <Card>
        <Text style={styles.heading}>Visitor access</Text>
        <Text style={styles.message}>Pre-approve guests before they arrive or review entry requests.</Text>
        <Button label="Manage visitors" onPress={() => router.push("/(resident)/visitors")} />
      </Card>
      <Card>
        <Text style={styles.heading}>Community</Text>
        <Text style={styles.message}>Notices, polls, amenities, and dues will be available from one place.</Text>
        <Button label="Open community" variant="secondary" onPress={() => router.push("/(resident)/community")} />
      </Card>
    </BaseScreen>
  );
}

const styles = StyleSheet.create({
  stats: {
    flexDirection: "row",
    gap: 12
  },
  heading: {
    ...typography.heading,
    color: colors.text
  },
  message: {
    ...typography.body,
    color: colors.textMuted
  }
});
