import { BaseScreen } from "@/components/ui/base-screen";
import { EmptyState } from "@/components/ui/EmptyState";

export default function AdminOperationsScreen() {
  return (
    <BaseScreen title="Operations" subtitle="Notices, polls, complaints, amenities, staff, and providers.">
      <EmptyState title="Operations modules ready" message="This route is prepared for admin CRUD workflows." />
    </BaseScreen>
  );
}
