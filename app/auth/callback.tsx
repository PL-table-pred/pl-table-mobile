import { useEffect, useState } from "react";
import { ActivityIndicator, Text, View, StyleSheet } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import * as Linking from "expo-linking";
import { handleAuthDeepLink } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import { colors } from "@/constants/Colors";

/** Handles tablelock://auth/callback deep links from email confirm / password reset. */
export default function AuthCallbackScreen() {
  const params = useLocalSearchParams<{ next?: string }>();
  const { afterAuthSetup } = useAuth();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const url = await Linking.getInitialURL();
      if (url) {
        const { error: authErr } = await handleAuthDeepLink(url);
        if (authErr) {
          setError(authErr);
          return;
        }
      }
      const setupErr = await afterAuthSetup();
      if (setupErr) {
        setError(setupErr);
        return;
      }
      if (params.next === "reset-password") {
        router.replace("/(auth)/reset-password");
      } else {
        router.replace("/(tabs)/predict");
      }
    })();
  }, [afterAuthSetup, params.next]);

  return (
    <View style={styles.container}>
      {error ? <Text style={styles.error}>{error}</Text> : <ActivityIndicator color={colors.accent} size="large" />}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: colors.background },
  error: { color: colors.error, padding: 16, textAlign: "center" },
});
