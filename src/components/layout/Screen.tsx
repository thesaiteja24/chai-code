import { PropsWithChildren } from "react";
import { KeyboardAvoidingView, Platform, RefreshControl, ScrollView, StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import { Edge, SafeAreaView } from "react-native-safe-area-context";

import { colors } from "@/theme/colors";
import { spacing } from "@/theme/spacing";

type ScreenProps = PropsWithChildren<{
  scroll?: boolean;
  edges?: Edge[];
  footer?: React.ReactNode;
  contentStyle?: StyleProp<ViewStyle>;
  onRefresh?: () => void;
  refreshing?: boolean;
  headerHeight?: number;
  hasTabBar?: boolean;
}>;

export function Screen({
  children,
  scroll = true,
  edges = ["left", "right"],
  footer,
  contentStyle,
  onRefresh,
  refreshing = false,
  headerHeight = 0,
  hasTabBar = false
}: ScreenProps) {
  const content = scroll ? (
    <ScrollView
      contentContainerStyle={[styles.content, { paddingTop: spacing.lg + headerHeight }, footer ? { paddingBottom: spacing.xxl } : null, contentStyle]}
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} tintColor={colors.primary} /> : undefined}
      showsVerticalScrollIndicator={false}
    >
      {children}
    </ScrollView>
  ) : <View style={[styles.content, { paddingTop: spacing.lg + headerHeight }, contentStyle]}>{children}</View>;

  return (
    <SafeAreaView edges={edges} style={styles.safeArea}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.keyboard}>
        {content}
      </KeyboardAvoidingView>
      {footer ? <View style={[styles.footer, hasTabBar ? styles.footerWithTabBar : null]}>{footer}</View> : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background
  },
  keyboard: {
    flex: 1
  },
  content: {
    flexGrow: 1,
    gap: spacing.lg,
    padding: spacing.lg
  },
  footer: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md
  },
  footerWithTabBar: {
    marginBottom: spacing.xl
  }
});
