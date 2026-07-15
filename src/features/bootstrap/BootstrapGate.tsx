import { PropsWithChildren, useEffect } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { router, useSegments } from "expo-router";

import { hasSupabaseEnv } from "@/lib/env";
import { supabase } from "@/lib/supabase";
import { loadCurrentIdentity } from "@/services/memberships";
import { colors } from "@/theme/colors";
import { spacing } from "@/theme/spacing";
import { typography } from "@/theme/typography";
import { useSessionStore } from "@/stores/sessionStore";

const roleHome = {
  resident: "/(resident)/home",
  guard: "/(guard)/dashboard",
  admin: "/(admin)/dashboard"
} as const;

export function BootstrapGate({ children }: PropsWithChildren) {
  const segments = useSegments();
  const { session, membership, isBootstrapping, setBootstrapping, setMembership, setProfile, setSession } =
    useSessionStore();

  useEffect(() => {
    if (!hasSupabaseEnv) {
      setBootstrapping(false);
      return;
    }

    let isMounted = true;

    async function bootstrap() {
      const { data } = await supabase.auth.getSession();

      if (!isMounted) {
        return;
      }

      setSession(data.session);

      if (data.session?.user.id) {
        const identity = await loadCurrentIdentity(data.session.user.id);
        if (isMounted) {
          setProfile(identity.profile);
          setMembership(identity.membership);
        }
      }

      if (isMounted) {
        setBootstrapping(false);
      }
    }

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (!nextSession) {
        setProfile(null);
        setMembership(null);
      }
    });

    bootstrap().catch(() => {
      if (isMounted) {
        setBootstrapping(false);
      }
    });

    return () => {
      isMounted = false;
      listener.subscription.unsubscribe();
    };
  }, [setBootstrapping, setMembership, setProfile, setSession]);

  useEffect(() => {
    if (isBootstrapping) {
      return;
    }

    const group = segments[0];
    const isAuthRoute = group === "(auth)";

    if (!session || !membership) {
      if (!isAuthRoute) {
        router.replace("/(auth)/sign-in");
      }
      return;
    }

    const expectedGroup = `(${membership.role})`;
    if (group !== expectedGroup) {
      router.replace(roleHome[membership.role]);
    }
  }, [isBootstrapping, membership, segments, session]);

  if (!hasSupabaseEnv) {
    return (
      <View style={styles.centered}>
        <Text style={styles.title}>Supabase env missing</Text>
        <Text style={styles.message}>Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY to continue.</Text>
      </View>
    );
  }

  if (isBootstrapping) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={colors.primary} />
        <Text style={styles.message}>Loading Portl</Text>
      </View>
    );
  }

  return children;
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.xl,
    backgroundColor: colors.background,
    gap: spacing.md
  },
  title: {
    ...typography.heading,
    color: colors.text,
    textAlign: "center"
  },
  message: {
    ...typography.body,
    color: colors.textMuted,
    textAlign: "center"
  }
});
