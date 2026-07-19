import { BaseScreen } from "@/components/ui/base-screen";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";

export default function AdminResidentsScreen() {
  return (
    <BaseScreen title="Residents" subtitle="Manage towers, flats, and memberships.">
      <Button label="Add resident" onPress={() => undefined} />
      <EmptyState title="No residents loaded" message="Resident and flat management will connect to the Supabase schema next." />
    </BaseScreen>
  );
}
