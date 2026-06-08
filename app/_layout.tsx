import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import * as Linking from "expo-linking";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { AuthProvider } from "@/contexts/AuthContext";
import { handleAuthDeepLink } from "@/lib/supabase";
import { colors } from "@/constants/Colors";

export default function RootLayout() {
  useEffect(() => {
    const handleUrl = async (url: string) => {
      if (url.includes("auth/callback") || url.includes("access_token")) {
        await handleAuthDeepLink(url);
      }
    };
    Linking.getInitialURL().then((url) => {
      if (url) void handleUrl(url);
    });
    const sub = Linking.addEventListener("url", ({ url }) => void handleUrl(url));
    return () => sub.remove();
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <AuthProvider>
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: colors.background },
            headerTintColor: colors.foreground,
            contentStyle: { backgroundColor: colors.background },
          }}
        >
          <Stack.Screen name="index" options={{ headerShown: false }} />
          <Stack.Screen name="(auth)" options={{ headerShown: false }} />
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="support" options={{ title: "Support" }} />
          <Stack.Screen name="auth/callback" options={{ headerShown: false }} />
          <Stack.Screen name="league/[code]" options={{ title: "League" }} />
        </Stack>
      </AuthProvider>
    </GestureHandlerRootView>
  );
}
