import { BaseScreen } from "@/components/ui/base-screen";
import { EmptyState } from "@/components/ui/EmptyState";

export default function GuardHistoryScreen() {
  return (
    <BaseScreen title="Movement history" subtitle="Entries and exits handled by the gate team.">
      <EmptyState title="No visitor history" message="Completed and active visits will appear after the first entry." />
    </BaseScreen>
  );
}
