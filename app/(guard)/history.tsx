import { AppHeader } from "@/components/layout/AppHeader";
import { Screen } from "@/components/layout/Screen";
import { EmptyState } from "@/components/ui/EmptyState";

export default function GuardHistoryScreen() {
  return (
    <Screen>
      <AppHeader title="Movement history" subtitle="Entries and exits handled by the gate team." />
      <EmptyState title="No visitor history" message="Completed and active visits will appear after the first entry." />
    </Screen>
  );
}
