import { StyleSheet, Text, View } from "react-native";

import { BaseScreen } from "@/components/ui/base-screen";
import { Card } from "@/components/ui/Card";
import { StatTile } from "@/components/ui/StatTile";
import { useSessionStore } from "@/stores/sessionStore";
import { colors } from "@/theme/colors";
import { typography } from "@/theme/typography";

export default function SuperAdminDashboardScreen() {
  const name = useSessionStore((state) => state.profile?.full_name?.split(" ")[0] ?? "Admin");

  return (
    <BaseScreen title={`Hi, ${name}`} subtitle="Platform administration and society access.">
      <View style={styles.stats}>
        <StatTile label="Societies" value="1" />
        <StatTile label="Society admins" value="1" />
      </View>
      <Card>
        <Text style={styles.heading}>Society management</Text>
        <Text style={styles.message}>Manage societies and appoint their administrators from this workspace.</Text>
      </Card>
      <Card>
        <Text style={styles.heading}>Platform access</Text>
        <Text style={styles.message}>Your account can create multiple societies and manage administrator access.</Text>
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
