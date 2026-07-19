import { NativeTabs } from "expo-router/unstable-native-tabs";

import { colors } from "@/theme/colors";

export default function SuperAdminLayout() {
  return (
    <NativeTabs
      backgroundColor={colors.surface}
      iconColor={{ default: colors.tabInactive, selected: colors.primary }}
      indicatorColor={colors.primarySoft}
      labelStyle={{ default: { color: colors.tabInactive }, selected: { color: colors.primary } }}
      tabBarRespectsIMEInsets
    >
      <NativeTabs.Trigger name="dashboard">
        <NativeTabs.Trigger.Label>Societies</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: "building.2", selected: "building.2.fill" }} md="apartment" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="settings">
        <NativeTabs.Trigger.Label>Settings</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: "gearshape", selected: "gearshape.fill" }} md="settings" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
