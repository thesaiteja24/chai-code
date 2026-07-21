import { Star, UserRound } from "lucide-react-native";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Card } from "@/components/ui/Card";
import { colors } from "@/theme/colors";
import { spacing } from "@/theme/spacing";
import { typography } from "@/theme/typography";

import type { ResidentVisitor } from "@/types/visitor";

type ReusableVisitorCardProps = {
  visitor: ResidentVisitor;
  onPress: () => void;
  onToggleFavorite: () => void;
};

function formatLastUsed(value: string) {
  return new Date(value).toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

export function ReusableVisitorCard({ visitor, onPress, onToggleFavorite }: ReusableVisitorCardProps) {
  return (
    <Card onPress={onPress} style={styles.card}>
      <View style={styles.row}>
        <View style={styles.iconWrap}><UserRound color={colors.primary} size={20} /></View>
        <View style={styles.copy}>
          <Text numberOfLines={1} style={styles.name}>{visitor.full_name}</Text>
          <Text numberOfLines={1} style={styles.meta}>{visitor.visitor_type.replace("_", " ")} · Used {visitor.use_count} times</Text>
        </View>
        <Pressable accessibilityLabel={visitor.is_favorite ? "Remove favorite" : "Add favorite"} hitSlop={10} onPress={(event) => { event.stopPropagation(); onToggleFavorite(); }} style={({ pressed }) => pressed ? styles.pressed : null}>
          <Star color={visitor.is_favorite ? colors.primary : colors.textMuted} fill={visitor.is_favorite ? colors.primary : "transparent"} size={22} />
        </Pressable>
      </View>
      <Text style={styles.lastUsed}>Last used {formatLastUsed(visitor.last_used_at)}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.sm, padding: spacing.md }, row: { alignItems: "center", flexDirection: "row", gap: spacing.sm }, iconWrap: { alignItems: "center", backgroundColor: colors.primarySoft, borderRadius: 18, height: 36, justifyContent: "center", width: 36 }, copy: { flex: 1, gap: 2 }, name: { ...typography.body, color: colors.text, fontWeight: "700" }, meta: { ...typography.caption, color: colors.textMuted, textTransform: "capitalize" }, lastUsed: { ...typography.caption, color: colors.textMuted, paddingLeft: 44 }, pressed: { opacity: 0.6 }
});
