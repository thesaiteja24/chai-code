import { AuthForm } from "@/features/auth/AuthForm";
import { BaseScreen } from "@/components/ui/base-screen";

export default function SignInScreen() {
  return (
    <BaseScreen title="Portl" subtitle="Sign in to manage your society workflows.">
      <AuthForm />
    </BaseScreen>
  );
}
