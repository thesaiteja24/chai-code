import { AppHeader } from "@/components/layout/AppHeader";
import { Screen } from "@/components/layout/Screen";
import { EmptyState } from "@/components/ui/EmptyState";

export default function AdminOperationsScreen() {
  return (
    <Screen>
      <AppHeader title="Operations" subtitle="Notices, polls, complaints, amenities, staff, and providers." />
      <EmptyState title="Operations modules ready" message="This route is prepared for admin CRUD workflows." />
    </Screen>
  );
}
