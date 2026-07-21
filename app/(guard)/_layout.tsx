import { Stack } from "expo-router";

export default function GuardLayout() {
  return <Stack screenOptions={{ headerShown: false }}><Stack.Screen name="(tabs)" /><Stack.Screen name="visitor-registration" options={{ headerShown: true }} /><Stack.Screen name="pass-verification" options={{ headerShown: true }} /></Stack>;
}
