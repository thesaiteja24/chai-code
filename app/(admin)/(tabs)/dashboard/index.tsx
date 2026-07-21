import { router } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

import { BaseScreen } from "@/components/ui/base-screen";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { StatTile } from "@/components/ui/StatTile";
import { colors } from "@/theme/colors";
import { typography } from "@/theme/typography";

export default function AdminDashboardScreen() {
  return (
    <BaseScreen title="Society home" subtitle="Daily operations for your society.">
      <View style={styles.stats}>
        <StatTile label="Open complaints" value="0" />
        <StatTile label="Active visits" value="0" />
      </View>
      <Card>
        <Text style={styles.heading}>Residents</Text>
        <Text style={styles.message}>Manage memberships, flats, and residents from the society directory.</Text>
        <Button label="Open residents" onPress={() => router.push("/(admin)/(tabs)/residents")} />
      </Card>
      <Card>
        <Text style={styles.heading}>Operations</Text>
        <Text style={styles.message}>Track notices, staff, amenities, complaints, and other society workflows.</Text>
        <Button label="Open operations" variant="secondary" onPress={() => router.push("/(admin)/(tabs)/operations")} />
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
