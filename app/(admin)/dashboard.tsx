import { StyleSheet, View } from "react-native";

import { AppHeader } from "@/components/layout/AppHeader";
import { Screen } from "@/components/layout/Screen";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatTile } from "@/components/ui/StatTile";

export default function AdminDashboardScreen() {
  return (
    <Screen>
      <AppHeader title="Admin" subtitle="Centralized society operations dashboard." />
      <View style={styles.stats}>
        <StatTile label="Open complaints" value="0" />
        <StatTile label="Active visits" value="0" />
      </View>
      <EmptyState title="Operations overview" message="Admin metrics for residents, visitors, dues, polls, and amenities will appear here." />
    </Screen>
  );
}

const styles = StyleSheet.create({
  stats: {
    flexDirection: "row",
    gap: 12
  }
});
