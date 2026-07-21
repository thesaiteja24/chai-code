import * as Haptics from "expo-haptics";
import { Pressable, StyleSheet } from "react-native";

import { colors } from "@/theme/colors";
import { spacing } from "@/theme/spacing";

import type { PropsWithChildren } from "react";
import type { StyleProp, ViewStyle } from "react-native";

type CardProps = PropsWithChildren<{
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}>;

export function Card({ children, onPress, style }: CardProps) {
  function handlePress() {
    if (!onPress) {
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
    onPress();
  }

  return (
    <Pressable onPress={handlePress} style={({ pressed }) => [styles.card, onPress && pressed ? styles.pressed : null, style]}>
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    elevation: 1,
    gap: spacing.md,
    padding: spacing.lg,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2
  },
  pressed: {
    opacity: 0.9
  }
});
