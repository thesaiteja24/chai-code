import { router } from "expo-router";
import { ChevronLeft } from "lucide-react-native";
import { StyleSheet, Text } from "react-native";

import { BaseScreen } from "@/components/ui/base-screen";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Menu } from "@/components/ui/Menu";
import { useResidentVisitEntriesQuery } from "@/hooks/queries/visitors";
import { useSessionStore } from "@/stores/sessionStore";
import { colors } from "@/theme/colors";
import { typography } from "@/theme/typography";

export default function VisitorHistoryScreen() {
  const membershipId = useSessionStore((state) => state.membership?.id);
  const history = useResidentVisitEntriesQuery(membershipId);

  return <BaseScreen title="Visitor history" headerLeft={() => <Menu onPressTrigger={() => router.back()} roundedOutline><ChevronLeft color={colors.text} size={24} /></Menu>} onRefresh={() => history.refetch()}>
    {history.data?.length === 0 ? <EmptyState title="No visitor history" message="Completed visits will appear here." /> : null}
    {history.data?.map((entry) => <Card key={entry.id}><Text style={styles.name}>{entry.visitor.full_name}</Text><Text style={styles.meta}>Flat {entry.flat.flat_number} · {entry.visitor.visitor_type.replace("_", " ")}</Text><Text style={styles.detail}>Entered {new Date(entry.entered_at).toLocaleString()}</Text><Text style={styles.detail}>{entry.exited_at ? `Exited ${new Date(entry.exited_at).toLocaleString()}` : "Currently inside"}</Text></Card>)}
  </BaseScreen>;
}

const styles = StyleSheet.create({ name: { ...typography.heading, color: colors.text }, meta: { ...typography.caption, color: colors.textMuted, textTransform: "capitalize" }, detail: { ...typography.body, color: colors.textMuted } });
