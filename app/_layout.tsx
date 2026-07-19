import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";

import { BootstrapGate } from "@/features/bootstrap/BootstrapGate";
import { AppProviders } from "@/providers/app-providers";

export default function RootLayout() {
  return (
    <AppProviders>
        <BootstrapGate>
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="(auth)" />
            <Stack.Screen name="(super-admin)" />
            <Stack.Screen name="(resident)" />
            <Stack.Screen name="(guard)" />
            <Stack.Screen name="(staff)" />
            <Stack.Screen name="(admin)" />
          </Stack>
          <StatusBar style="dark" />
        </BootstrapGate>
    </AppProviders>
  );
}
