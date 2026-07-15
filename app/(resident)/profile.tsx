import { Alert } from "react-native";

import { AppHeader } from "@/components/layout/AppHeader";
import { Screen } from "@/components/layout/Screen";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { signOut } from "@/services/auth";

export default function ResidentProfileScreen() {
  async function handleSignOut() {
    try {
      await signOut();
    } catch (error) {
      Alert.alert("Could not sign out", error instanceof Error ? error.message : "Try again.");
    }
  }

  return (
    <Screen>
      <AppHeader title="Profile" subtitle="Account and society access." />
      <Card>
        <EmptyState title="Profile details" message="Membership and flat details will be connected from Supabase next." />
      </Card>
      <Button label="Sign out" variant="secondary" onPress={handleSignOut} />
    </Screen>
  );
}
