import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { UserRound } from "lucide-react-native";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { colors } from "@/theme/colors";
import { spacing } from "@/theme/spacing";
import { typography } from "@/theme/typography";

export function VisitorLoadingState() {
  return (
    <View style={styles.loading}>
      <ActivityIndicator color={colors.text} size="large" />
      <Text style={styles.muted}>Loading visitors...</Text>
    </View>
  );
}

export function VisitorEmptyState({ onCreate }: { onCreate: () => void }) {
  return (
    <View style={styles.empty}>
      <View style={styles.icon}><UserRound color={colors.textMuted} size={28} /></View>
      <View style={styles.emptyCopy}>
        <Text style={styles.emptyTitle}>No guest passes yet</Text>
        <Text style={styles.muted}>Create a pass before your guest reaches the gate.</Text>
      </View>
      <Button label="Create guest pass" onPress={onCreate} size="sm" />
    </View>
  );
}

export function VisitorErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <Card style={styles.errorCard}>
      <View style={styles.errorCopy}>
        <Text style={styles.errorTitle}>Unable to load visitors</Text>
        <Text style={styles.muted}>Try again when your connection is stable.</Text>
      </View>
      <Button label="Retry" onPress={onRetry} size="sm" variant="outline" />
    </Card>
  );
}

const styles = StyleSheet.create({
  loading: {
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: 80
  },
  muted: {
    ...typography.caption,
    color: colors.textMuted,
    textAlign: "center"
  },
  empty: {
    alignItems: "center",
    flex: 1,
    gap: spacing.xl,
    justifyContent: "center",
    paddingVertical: 80
  },
  icon: {
    alignItems: "center",
    backgroundColor: colors.primarySoft,
    borderRadius: 24,
    height: 48,
    justifyContent: "center",
    width: 48
  },
  emptyCopy: {
    alignItems: "center",
    gap: spacing.xs
  },
  emptyTitle: {
    ...typography.body,
    color: colors.text,
    fontWeight: "700"
  },
  errorCard: {
    gap: spacing.md
  },
  errorCopy: {
    gap: spacing.xs
  },
  errorTitle: {
    ...typography.body,
    color: colors.danger,
    fontWeight: "700"
  }
});
