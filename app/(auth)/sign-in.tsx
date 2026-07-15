import { AuthForm } from "@/features/auth/AuthForm";
import { AppHeader } from "@/components/layout/AppHeader";
import { Screen } from "@/components/layout/Screen";

export default function SignInScreen() {
  return (
    <Screen>
      <AppHeader title="Portl" subtitle="Sign in to manage your society workflows." />
      <AuthForm mode="sign-in" />
    </Screen>
  );
}
