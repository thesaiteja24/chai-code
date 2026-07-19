import { Tabs } from "expo-router";
import { Building2, Settings } from "lucide-react-native";

import { colors } from "@/theme/colors";

export default function SuperAdminLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: colors.primary, tabBarInactiveTintColor: colors.tabInactive }}>
      <Tabs.Screen name="dashboard" options={{ title: "Societies", tabBarIcon: ({ color, size }) => <Building2 color={color} size={size} /> }} />
      <Tabs.Screen name="settings" options={{ title: "Settings", tabBarIcon: ({ color, size }) => <Settings color={color} size={size} /> }} />
    </Tabs>
  );
}
