import { StyleSheet, Text, View } from "react-native";

import { BaseScreen } from "@/components/ui/base-screen";
import { Card } from "@/components/ui/Card";
import { StatTile } from "@/components/ui/StatTile";
import { useSessionStore } from "@/stores/sessionStore";
import { colors } from "@/theme/colors";
import { typography } from "@/theme/typography";

export default function StaffDashboardScreen() {
  const staffType = useSessionStore((state) => state.staffMember?.staff_type ?? "Staff");
  const shift = useSessionStore((state) => state.staffMember?.shift_label ?? "Shift not assigned");

  return (
    <BaseScreen title="Work desk" subtitle={staffType}>
      <View style={styles.stats}>
        <StatTile label="Assigned tasks" value="0" />
        <StatTile label="Today" value="0" />
      </View>
      <Card>
        <Text style={styles.heading}>Today's shift</Text>
        <Text style={styles.value}>{shift}</Text>
        <Text style={styles.message}>New tasks and updates assigned to your role will appear here.</Text>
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
  value: {
    ...typography.body,
    color: colors.primary
  },
  message: {
    ...typography.body,
    color: colors.textMuted
  }
});
