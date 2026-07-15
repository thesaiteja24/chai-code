import { AppHeader } from "@/components/layout/AppHeader";
import { Screen } from "@/components/layout/Screen";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";

export default function ResidentVisitorsScreen() {
  return (
    <Screen>
      <AppHeader title="Visitors" subtitle="Approve requests and pre-approve expected guests." />
      <Button label="Pre-approve guest" onPress={() => undefined} />
      <EmptyState title="No visitor history" message="Entries and exits for your flat will show up here." />
    </Screen>
  );
}
