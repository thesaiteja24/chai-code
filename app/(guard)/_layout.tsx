import { NativeTabs } from "expo-router/unstable-native-tabs";

import { colors } from "@/theme/colors";

export default function GuardLayout() {
  return (
    <NativeTabs
      backgroundColor={colors.surface}
      iconColor={{ default: colors.tabInactive, selected: colors.primary }}
      indicatorColor={colors.primarySoft}
      labelStyle={{ default: { color: colors.tabInactive }, selected: { color: colors.primary } }}
      tabBarRespectsIMEInsets
    >
      <NativeTabs.Trigger name="dashboard">
        <NativeTabs.Trigger.Label>Gate</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: "shield", selected: "shield.fill" }} md="shield" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="new-visitor">
        <NativeTabs.Trigger.Label>Register</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: "plus.rectangle", selected: "plus.rectangle.fill" }} md="app_registration" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="history">
        <NativeTabs.Trigger.Label>History</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: "clock.arrow.circlepath", selected: "clock.arrow.circlepath" }} md="history" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="settings">
        <NativeTabs.Trigger.Label>Settings</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: "gearshape", selected: "gearshape.fill" }} md="settings" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
