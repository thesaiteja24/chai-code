import { AuthForm } from "@/features/auth/AuthForm";
import { AppHeader } from "@/components/layout/AppHeader";
import { Screen } from "@/components/layout/Screen";

export default function SignUpScreen() {
  return (
    <Screen>
      <AppHeader title="Create account" subtitle="Your society admin will activate the right role." />
      <AuthForm mode="sign-up" />
    </Screen>
  );
}
