import { Stack, useNavigation } from "expo-router";
import { HeaderHeightContext } from "expo-router/react-navigation";
import { useContext } from "react";
import { KeyboardAvoidingView, Platform, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { colors } from "@/theme/colors";
import { spacing } from "@/theme/spacing";

import type { PropsWithChildren, ReactNode } from "react";
import type { StyleProp, ViewStyle } from "react-native";
import type { Edge } from "react-native-safe-area-context";

const TAB_BAR_HEIGHT = 110;

type BaseScreenProps = PropsWithChildren<{
  title?: string;
  subtitle?: string;
  headerLeft?: () => ReactNode;
  headerRight?: () => ReactNode;
  headerComponent?: () => ReactNode;
  edges?: Edge[];
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  scroll?: boolean;
  scrollable?: boolean;
  keyboardAvoiding?: boolean;
  footer?: ReactNode;
  hasTabBar?: boolean;
  onRefresh?: () => void;
  refreshing?: boolean;
  transparentHeader?: boolean;
}>;

function getFinalEdges(edges: Edge[] | undefined, hasHeader: boolean): Edge[] {
  if (edges) {
    return edges;
  }

  return hasHeader ? ["left", "right"] : ["top", "left", "right"];
}

function useAutoTabBar(hasTabBarProp?: boolean) {
  const navigation = useNavigation();

  if (hasTabBarProp !== undefined) {
    return hasTabBarProp;
  }

  try {
    return navigation.getParent()?.getState()?.type === "tab";
  } catch {
    return false;
  }
}

function HeaderConfig({
  title,
  hasHeader,
  headerLeft,
  headerRight,
  headerComponent,
  transparentHeader
}: Pick<BaseScreenProps, "title" | "headerLeft" | "headerRight" | "headerComponent" | "transparentHeader"> & { hasHeader: boolean }) {
  return (
    <Stack.Screen
      options={{
        headerShown: hasHeader,
        headerTitle: headerComponent ? () => headerComponent() : title ?? "",
        headerLeft,
        headerRight,
        headerTransparent: true,
        headerBlurEffect: transparentHeader ? undefined : "light",
        headerShadowVisible: false,
        headerTintColor: colors.text,
        headerTitleAlign: headerComponent || headerLeft ? "center" : "left",
        headerBackground: transparentHeader || Platform.OS === "ios"
          ? undefined
          : () => <View style={styles.headerBackground} />,
        headerStyle: transparentHeader ? styles.transparentHeader : undefined
      }}
    />
  );
}

function ScreenFooter({ footer, hasTabBar, bottomInset }: { footer?: ReactNode; hasTabBar: boolean; bottomInset: number }) {
  if (!footer) {
    return null;
  }

  return (
    <View style={[styles.footer, { paddingBottom: hasTabBar ? spacing.lg : bottomInset + spacing.lg, marginBottom: hasTabBar ? TAB_BAR_HEIGHT : 0 }]}>
      {footer}
    </View>
  );
}

export function BaseScreen({
  children,
  title,
  headerLeft,
  headerRight,
  headerComponent,
  edges,
  style,
  contentStyle,
  scroll,
  scrollable,
  keyboardAvoiding = true,
  footer,
  hasTabBar: hasTabBarProp,
  onRefresh,
  refreshing = false,
  transparentHeader
}: BaseScreenProps) {
  const insets = useSafeAreaInsets();
  const headerHeight = useContext(HeaderHeightContext) ?? 0;
  const hasHeader = Boolean(title || headerLeft || headerRight || headerComponent);
  const hasTabBar = useAutoTabBar(hasTabBarProp);
  const finalEdges = getFinalEdges(edges, hasHeader);
  const bottomInset = hasTabBar ? TAB_BAR_HEIGHT : insets.bottom + spacing.lg;
  const isScrollable = scrollable ?? scroll ?? true;
  const refreshControl = onRefresh
    ? <RefreshControl colors={[colors.text]} onRefresh={onRefresh} progressBackgroundColor={colors.surface} refreshing={refreshing} tintColor={colors.text} />
    : undefined;

  const content = isScrollable ? (
    <View style={[styles.contentWrapper, { paddingTop: headerHeight }]}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: footer ? 100 : bottomInset }, contentStyle]}
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        refreshControl={refreshControl}
        showsVerticalScrollIndicator={false}
      >
        {children}
      </ScrollView>
    </View>
  ) : (
    <View style={[styles.contentWrapper, { paddingTop: headerHeight }]}>
      <View style={[styles.content, { paddingBottom: footer ? spacing.lg : bottomInset }, contentStyle]}>{children}</View>
    </View>
  );

  return (
    <SafeAreaView edges={finalEdges} style={[styles.safeArea, style]}>
      <HeaderConfig
        hasHeader={hasHeader}
        headerComponent={headerComponent}
        headerLeft={headerLeft}
        headerRight={headerRight}
        title={title}
        transparentHeader={transparentHeader}
      />
      <KeyboardAvoidingView behavior={keyboardAvoiding ? (Platform.OS === "ios" ? "padding" : "height") : undefined} keyboardVerticalOffset={Platform.OS === "ios" ? headerHeight : 0} style={styles.contentWrapper}>
        {content}
      </KeyboardAvoidingView>
      <ScreenFooter bottomInset={insets.bottom} footer={footer} hasTabBar={hasTabBar} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: colors.background,
    flex: 1
  },
  contentWrapper: {
    flex: 1
  },
  content: {
    flexGrow: 1,
    gap: spacing.lg,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg
  },
  footer: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md
  },
  headerBackground: {
    backgroundColor: colors.surface,
    borderBottomColor: colors.border,
    borderBottomWidth: StyleSheet.hairlineWidth,
    flex: 1
  },
  transparentHeader: {
    backgroundColor: "transparent"
  }
});
