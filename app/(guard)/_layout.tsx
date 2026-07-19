import { Tabs } from "expo-router";
import { ClipboardList, History, Settings, ShieldCheck } from "lucide-react-native";

import { colors } from "@/theme/colors";

export default function GuardLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.tabInactive
      }}
    >
      <Tabs.Screen name="dashboard" options={{ title: "Gate", tabBarIcon: ({ color, size }) => <ShieldCheck color={color} size={size} /> }} />
      <Tabs.Screen name="new-visitor" options={{ title: "Register", tabBarIcon: ({ color, size }) => <ClipboardList color={color} size={size} /> }} />
      <Tabs.Screen name="history" options={{ title: "History", tabBarIcon: ({ color, size }) => <History color={color} size={size} /> }} />
      <Tabs.Screen name="settings" options={{ title: "Settings", tabBarIcon: ({ color, size }) => <Settings color={color} size={size} /> }} />
    </Tabs>
  );
}
