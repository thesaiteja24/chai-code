import { useState } from "react";
import { Alert, StyleSheet, Text, View } from "react-native";
import { Link } from "expo-router";

import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { signInWithEmail, signUpWithEmail } from "@/services/auth";
import { colors } from "@/theme/colors";
import { spacing } from "@/theme/spacing";
import { typography } from "@/theme/typography";

type AuthFormProps = {
  mode: "sign-in" | "sign-up";
};

export function AuthForm({ mode }: AuthFormProps) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setSubmitting] = useState(false);

  const isSignUp = mode === "sign-up";

  async function submit() {
    if (!email.trim() || !password.trim() || (isSignUp && !fullName.trim())) {
      Alert.alert("Missing details", "Fill in the required fields to continue.");
      return;
    }

    setSubmitting(true);
    try {
      if (isSignUp) {
        await signUpWithEmail(email.trim(), password, fullName.trim());
      } else {
        await signInWithEmail(email.trim(), password);
      }
    } catch (error) {
      Alert.alert("Authentication failed", error instanceof Error ? error.message : "Try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <View style={styles.container}>
      {isSignUp ? <TextField label="Full name" value={fullName} onChangeText={setFullName} autoCapitalize="words" /> : null}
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
      <Button label={isSignUp ? "Create account" : "Sign in"} onPress={submit} loading={isSubmitting} />
      <Link href={isSignUp ? "/(auth)/sign-in" : "/(auth)/sign-up"} style={styles.link}>
        {isSignUp ? "Already have an account? Sign in" : "Need an account? Create one"}
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.md
  },
  link: {
    ...typography.body,
    color: colors.primary,
    textAlign: "center",
    fontWeight: "700"
  }
});
