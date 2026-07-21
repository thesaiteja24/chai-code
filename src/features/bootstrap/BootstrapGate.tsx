import { PropsWithChildren, useEffect } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { router, useSegments } from "expo-router";

import { useCurrentIdentityQuery } from "@/hooks/queries/profile";
import { hasSupabaseEnv } from "@/lib/env";
import { supabase } from "@/lib/supabase";
import { colors } from "@/theme/colors";
import { spacing } from "@/theme/spacing";
import { typography } from "@/theme/typography";
import { useSessionStore } from "@/stores/sessionStore";

const roleHome = {
  "super-admin": "/(super-admin)/(tabs)/dashboard",
  resident: "/(resident)/(tabs)/home",
  guard: "/(guard)/(tabs)/dashboard",
  staff: "/(staff)/(tabs)/dashboard",
  admin: "/(admin)/(tabs)/dashboard"
} as const;

export function BootstrapGate({ children }: PropsWithChildren) {
  const segments = useSegments();
  const {
    session,
    membership,
    staffMember,
    isSuperAdmin,
    isBootstrapping,
    setBootstrapping,
    setMembership,
    setPlatformAccess,
    setProfile,
    setSession,
    setStaffMember
  } =
    useSessionStore();
  const identityQuery = useCurrentIdentityQuery(session?.user.id);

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

      if (isMounted && !data.session) {
        setBootstrapping(false);
      }
    }

    const { data: listener } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession);

      if (event === "SIGNED_IN") {
        setProfile(null);
        setMembership(null);
        setPlatformAccess(false);
        setStaffMember(null);
        setBootstrapping(true);
      }

      if (!nextSession) {
        setProfile(null);
        setMembership(null);
        setPlatformAccess(false);
        setStaffMember(null);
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
  }, [setBootstrapping, setMembership, setPlatformAccess, setProfile, setSession, setStaffMember]);

  useEffect(() => {
    if (identityQuery.data) {
      setProfile(identityQuery.data.profile);
      setMembership(identityQuery.data.membership);
      setPlatformAccess(identityQuery.data.isSuperAdmin);
      setStaffMember(identityQuery.data.staffMember);
      setBootstrapping(false);
    }
  }, [identityQuery.data, setBootstrapping, setMembership, setPlatformAccess, setProfile, setStaffMember]);

  useEffect(() => {
    if (session && identityQuery.isError) {
      setBootstrapping(false);
    }
  }, [identityQuery.isError, session, setBootstrapping]);

  useEffect(() => {
    if (isBootstrapping) {
      return;
    }

    const group = segments[0];
    const isAuthRoute = group === "(auth)";
    const appRole = isSuperAdmin
      ? "super-admin"
      : membership?.role === "staff" && staffMember?.staff_type.trim().toLowerCase() === "guard"
        ? "guard"
        : membership?.role;

    if (!session || (!appRole && !identityQuery.isFetching)) {
      if (!isAuthRoute) {
        router.replace("/(auth)/sign-in");
      }
      return;
    }

    if (!appRole) {
      return;
    }

    const expectedGroup = `(${appRole})`;
    if (group !== expectedGroup) {
      router.replace(roleHome[appRole]);
    }
  }, [identityQuery.isFetching, isBootstrapping, isSuperAdmin, membership, segments, session, staffMember]);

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
