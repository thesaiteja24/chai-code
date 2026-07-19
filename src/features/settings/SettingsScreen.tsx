import { Alert, StyleSheet, Text, View } from "react-native";

import { BaseScreen } from "@/components/ui/base-screen";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useResetPasswordMutation, useSignOutMutation } from "@/hooks/queries/auth";
import { useSessionStore } from "@/stores/sessionStore";
import { colors } from "@/theme/colors";
import { spacing } from "@/theme/spacing";
import { typography } from "@/theme/typography";

type SettingsScreenProps = {
  accessLabel: string;
};

export function SettingsScreen({ accessLabel }: SettingsScreenProps) {
  const profile = useSessionStore((state) => state.profile);
  const membership = useSessionStore((state) => state.membership);
  const session = useSessionStore((state) => state.session);
  const staffMember = useSessionStore((state) => state.staffMember);
  const resetPassword = useResetPasswordMutation();
  const signOut = useSignOutMutation();
  const email = session?.user.email;

  async function handleResetPassword() {
    if (!email) {
      return;
    }

    try {
      await resetPassword.mutateAsync(email);
      Alert.alert("Check your email", "We sent a password-reset link to your account email.");
    } catch (error) {
      Alert.alert("Could not reset password", error instanceof Error ? error.message : "Try again.");
    }
  }

  function handleSignOut() {
    Alert.alert("Log out?", "You will need to sign in again to access Portl.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Log out",
        style: "destructive",
        onPress: () => {
          signOut.mutate(undefined, {
            onError: (error) => Alert.alert("Could not log out", error instanceof Error ? error.message : "Try again.")
          });
        }
      }
    ]);
  }

  return (
    <BaseScreen title="Settings" subtitle="Account and access preferences.">
      <Card>
        <Text style={styles.sectionTitle}>Account</Text>
        <View style={styles.detail}>
          <Text style={styles.label}>Name</Text>
          <Text style={styles.value}>{profile?.full_name ?? "Portl member"}</Text>
        </View>
        <View style={styles.detail}>
          <Text style={styles.label}>Email</Text>
          <Text style={styles.value}>{email ?? "Not available"}</Text>
        </View>
      </Card>

      <Card>
        <Text style={styles.sectionTitle}>Access</Text>
        <View style={styles.detail}>
          <Text style={styles.label}>Profile</Text>
          <Text style={styles.value}>{accessLabel}</Text>
        </View>
        {membership ? (
          <View style={styles.detail}>
            <Text style={styles.label}>Membership</Text>
            <Text style={styles.value}>{membership.status}</Text>
          </View>
        ) : null}
        {staffMember?.staff_type ? (
          <View style={styles.detail}>
            <Text style={styles.label}>Staff role</Text>
            <Text style={styles.value}>{staffMember.staff_type}</Text>
          </View>
        ) : null}
      </Card>

      <View style={styles.actions}>
        <Button label="Reset password" variant="secondary" onPress={handleResetPassword} loading={resetPassword.isPending} />
        <Button label="Log out" variant="ghost" onPress={handleSignOut} loading={signOut.isPending} />
      </View>
    </BaseScreen>
  );
}

const styles = StyleSheet.create({
  sectionTitle: {
    ...typography.heading,
    color: colors.text
  },
  detail: {
    gap: spacing.xs
  },
  label: {
    ...typography.caption,
    color: colors.textMuted
  },
  value: {
    ...typography.body,
    color: colors.text
  },
  actions: {
    gap: spacing.sm
  }
});
