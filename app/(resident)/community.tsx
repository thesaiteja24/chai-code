import { BaseScreen } from "@/components/ui/base-screen";
import { EmptyState } from "@/components/ui/EmptyState";

export default function ResidentCommunityScreen() {
  return (
    <BaseScreen title="Community" subtitle="Notices, polls, complaints, amenities, and dues.">
      <EmptyState title="Community modules ready" message="The app shell is ready for notices, polls, helpdesk, amenities, and payments." />
    </BaseScreen>
  );
}
