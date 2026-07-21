import { Stack } from "expo-router";

export default function ResidentLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="visitor-pass" options={{ headerShown: true, presentation: "modal" }} />
      <Stack.Screen name="visitor-pass-qr" options={{ headerShown: true, presentation: "modal" }} />
      <Stack.Screen name="visitor-history" options={{ headerShown: true }} />
    </Stack>
  );
}
