import { StyleSheet, View } from "react-native";

import { AppHeader } from "@/components/layout/AppHeader";
import { Screen } from "@/components/layout/Screen";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatTile } from "@/components/ui/StatTile";

export default function ResidentHomeScreen() {
  return (
    <Screen>
      <AppHeader title="Resident" subtitle="Approvals, community updates, dues, and bookings." />
      <View style={styles.stats}>
        <StatTile label="Pending visitors" value="0" />
        <StatTile label="Open tickets" value="0" />
      </View>
      <Card>
        <EmptyState title="No approval requests" message="Visitor approval requests will appear here in real time." />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stats: {
    flexDirection: "row",
    gap: 12
  }
});
