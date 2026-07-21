import * as Haptics from "expo-haptics";
import { ActivityIndicator, Pressable, StyleSheet, Text } from "react-native";

import { colors } from "@/theme/colors";
import { spacing } from "@/theme/spacing";
import { typography } from "@/theme/typography";

import type { ReactNode } from "react";
import type { StyleProp, TextStyle, ViewStyle } from "react-native";

type ButtonProps = {
  label?: string;
  title?: string;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: "primary" | "secondary" | "ghost" | "outline" | "danger" | "success";
  size?: "xs" | "sm" | "md" | "lg";
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
};

const variantStyles = {
  primary: { backgroundColor: colors.primary, borderColor: colors.primary, color: colors.surface },
  secondary: { backgroundColor: colors.primarySoft, borderColor: colors.primarySoft, color: colors.primary },
  ghost: { backgroundColor: "transparent", borderColor: "transparent", color: colors.text },
  outline: { backgroundColor: "transparent", borderColor: colors.border, color: colors.text },
  danger: { backgroundColor: colors.danger, borderColor: colors.danger, color: colors.surface },
  success: { backgroundColor: colors.success, borderColor: colors.success, color: colors.surface }
} as const;

const sizeStyles = {
  xs: { minHeight: 32, paddingHorizontal: spacing.md, paddingVertical: spacing.xs },
  sm: { minHeight: 40, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  md: { minHeight: 48, paddingHorizontal: spacing.xl, paddingVertical: spacing.md },
  lg: { minHeight: 56, paddingHorizontal: 28, paddingVertical: spacing.lg }
} as const;

export function Button({
  label,
  title,
  leftIcon,
  rightIcon,
  onPress,
  loading = false,
  disabled = false,
  variant = "primary",
  size = "md",
  accessibilityLabel,
  style,
  textStyle
}: ButtonProps) {
  const isDisabled = disabled || loading;
  const text = title ?? label;
  const colorsForVariant = variantStyles[variant];

  function handlePress() {
    if (isDisabled) {
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
    onPress();
  }

  return (
    <Pressable
      accessibilityLabel={accessibilityLabel ?? text}
      accessibilityRole="button"
      disabled={isDisabled}
      onPress={handlePress}
      style={({ pressed }) => [
        styles.base,
        sizeStyles[size],
        { backgroundColor: colorsForVariant.backgroundColor, borderColor: colorsForVariant.borderColor },
        pressed && !isDisabled ? styles.pressed : null,
        isDisabled ? styles.disabled : null,
        style
      ]}
    >
      {loading ? <ActivityIndicator color={colorsForVariant.color} /> : leftIcon}
      {text ? <Text style={[styles.label, { color: colorsForVariant.color }, textStyle]}>{text}</Text> : null}
      {!loading ? rightIcon : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: "center",
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: "row",
    gap: spacing.sm,
    justifyContent: "center"
  },
  pressed: {
    opacity: 0.82
  },
  disabled: {
    opacity: 0.5
  },
  label: {
    ...typography.body,
    fontWeight: "700"
  }
});
