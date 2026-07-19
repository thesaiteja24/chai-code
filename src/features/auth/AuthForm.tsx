import { useState } from "react";
import { Alert, StyleSheet, View } from "react-native";

import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { useSignInMutation } from "@/hooks/queries/auth";
import { spacing } from "@/theme/spacing";

export function AuthForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const signIn = useSignInMutation();

  async function submit() {
    if (!email.trim() || !password.trim()) {
      Alert.alert("Missing details", "Fill in the required fields to continue.");
      return;
    }

    try {
      await signIn.mutateAsync({ email: email.trim(), password });
    } catch (error) {
      Alert.alert("Authentication failed", error instanceof Error ? error.message : "Try again.");
    }
  }

  return (
    <View style={styles.container}>
      <TextField
        label="Email"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
      />
      <TextField
        label="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoCapitalize="none"
      />
      <Button label="Sign in" onPress={submit} loading={signIn.isPending} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.md
  }
});
