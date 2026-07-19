import { NativeTabs } from "expo-router/unstable-native-tabs";

import { colors } from "@/theme/colors";

export default function AdminLayout() {
  return (
    <NativeTabs
      backgroundColor={colors.surface}
      iconColor={{ default: colors.tabInactive, selected: colors.primary }}
      indicatorColor={colors.primarySoft}
      labelStyle={{ default: { color: colors.tabInactive }, selected: { color: colors.primary } }}
      tabBarRespectsIMEInsets
    >
      <NativeTabs.Trigger name="dashboard">
        <NativeTabs.Trigger.Label>Overview</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: "rectangle.3.group", selected: "rectangle.3.group.fill" }} md="dashboard" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="residents">
        <NativeTabs.Trigger.Label>Residents</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: "building.2", selected: "building.2.fill" }} md="apartment" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="operations">
        <NativeTabs.Trigger.Label>Ops</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: "checklist", selected: "checklist.checked" }} md="fact_check" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="settings">
        <NativeTabs.Trigger.Label>Settings</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: "gearshape", selected: "gearshape.fill" }} md="settings" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
