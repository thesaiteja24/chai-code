import { AppHeader } from "@/components/layout/AppHeader";
import { Screen } from "@/components/layout/Screen";
import { EmptyState } from "@/components/ui/EmptyState";

export default function ResidentCommunityScreen() {
  return (
    <Screen>
      <AppHeader title="Community" subtitle="Notices, polls, complaints, amenities, and dues." />
      <EmptyState title="Community modules ready" message="The app shell is ready for notices, polls, helpdesk, amenities, and payments." />
    </Screen>
  );
}
