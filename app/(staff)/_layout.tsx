import { Tabs } from "expo-router";
import { BriefcaseBusiness, Settings } from "lucide-react-native";

import { colors } from "@/theme/colors";

export default function StaffLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.tabInactive
      }}
    >
      <Tabs.Screen name="dashboard" options={{ title: "Work", tabBarIcon: ({ color, size }) => <BriefcaseBusiness color={color} size={size} /> }} />
      <Tabs.Screen name="settings" options={{ title: "Settings", tabBarIcon: ({ color, size }) => <Settings color={color} size={size} /> }} />
    </Tabs>
  );
}
