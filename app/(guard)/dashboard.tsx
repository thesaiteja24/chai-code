import { StyleSheet, View } from "react-native";

import { BaseScreen } from "@/components/ui/base-screen";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatTile } from "@/components/ui/StatTile";

export default function GuardDashboardScreen() {
  return (
    <BaseScreen title="Gate desk" subtitle="Register visitors, verify approvals, and manage movement.">
      <View style={styles.stats}>
        <StatTile label="Waiting" value="0" />
        <StatTile label="Inside" value="0" />
      </View>
      <EmptyState title="No active gate requests" message="New visitor requests and approved entries will appear here." />
    </BaseScreen>
  );
}

const styles = StyleSheet.create({
  stats: {
    flexDirection: "row",
    gap: 12
  }
});
