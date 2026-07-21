import { MenuView } from "@expo/ui/community/menu";
import * as Haptics from "expo-haptics";
import { useRef, useState } from "react";
import { Dimensions, Modal, Platform, Pressable, StyleSheet, Text, View } from "react-native";

import { colors } from "@/theme/colors";
import { spacing } from "@/theme/spacing";
import { typography } from "@/theme/typography";

import type { ReactElement, ReactNode } from "react";
import type { ViewStyle } from "react-native";

export type MenuItem = {
  id: string;
  title: string;
  systemIcon?: string;
  destructive?: boolean;
  onPress?: () => void;
};

type MenuProps = {
  children: ReactElement;
  items?: MenuItem[];
  onPressTrigger?: () => void;
  roundedOutline?: boolean;
};

export function Menu({ children, items = [], onPressTrigger, roundedOutline = false }: MenuProps) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<View>(null);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const triggerStyle: ViewStyle | undefined = roundedOutline && Platform.OS === "android" ? styles.roundedTrigger : undefined;

  function openMenu() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
    if (items.length === 0) {
      onPressTrigger?.();
      return;
    }

    triggerRef.current?.measure((_, __, width, height, pageX, pageY) => {
      const screen = Dimensions.get("window");
      setPosition({ x: Math.max(spacing.lg, Math.min(pageX + width - 200, screen.width - 216)), y: pageY + height + 6 });
      setOpen(true);
    });
  }

  if (Platform.OS !== "android" && items.length > 0) {
    return (
      <MenuView
        actions={items.map((item) => ({
          id: item.id,
          title: item.title,
          image: item.systemIcon as React.ComponentProps<typeof MenuView>["actions"][number]["image"],
          attributes: item.destructive ? { destructive: true } : undefined
        }))}
        onPressAction={({ nativeEvent }) => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
          items.find((item) => item.id === nativeEvent.event)?.onPress?.();
        }}
      >
        <Pressable style={triggerStyle}><View pointerEvents="none">{children}</View></Pressable>
      </MenuView>
    );
  }

  return (
    <>
      <Pressable ref={triggerRef} onPress={openMenu} style={({ pressed }) => [triggerStyle, pressed ? styles.pressed : null]}>
        <View pointerEvents="none" style={styles.triggerContent}>{children}</View>
      </Pressable>
      <Modal transparent visible={open} animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <View style={[styles.popover, { left: position.x, top: position.y }]}>
            {items.map((item) => (
              <Pressable
                key={item.id}
                onPress={() => {
                  setOpen(false);
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
                  item.onPress?.();
                }}
                style={({ pressed }) => [styles.item, pressed ? styles.itemPressed : null]}
              >
                <Text style={[styles.itemText, item.destructive ? styles.destructive : null]}>{item.title}</Text>
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  roundedTrigger: {
    alignItems: "center",
    backgroundColor: "transparent",
    borderColor: colors.border,
    borderRadius: 18,
    borderWidth: 1,
    height: 36,
    justifyContent: "center",
    width: 36
  },
  triggerContent: {
    alignItems: "center",
    justifyContent: "center"
  },
  pressed: {
    opacity: 0.6
  },
  backdrop: {
    flex: 1
  },
  popover: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 12,
    borderWidth: 1,
    elevation: 2,
    minWidth: 200,
    position: "absolute",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4
  },
  item: {
    padding: spacing.md
  },
  itemPressed: {
    backgroundColor: colors.surfaceMuted
  },
  itemText: {
    ...typography.body,
    color: colors.text
  },
  destructive: {
    color: colors.danger
  }
});
