import { BaseScreen } from "@/components/ui/base-screen";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";

export default function ResidentVisitorsScreen() {
  return (
    <BaseScreen title="Visitors" subtitle="Approve requests and pre-approve expected guests.">
      <Button label="Pre-approve guest" onPress={() => undefined} />
      <EmptyState title="No visitor history" message="Entries and exits for your flat will show up here." />
    </BaseScreen>
  );
}
