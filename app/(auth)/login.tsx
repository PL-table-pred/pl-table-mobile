import { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { Link, router } from "expo-router";
import { getSupabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import { APP_NAME } from "@/lib/constants";
import { hasPendingPrediction } from "@/lib/pending-prediction";
import { colors } from "@/constants/Colors";

export default function LoginScreen() {
  const { afterAuthSetup } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pendingHint, setPendingHint] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    hasPendingPrediction().then(setPendingHint);
  }, []);

  async function handleLogin() {
    setLoading(true);
    setError(null);
    const supabase = getSupabase();
    const { error: err } = await supabase.auth.signInWithPassword({ email, password });
    if (err) {
      setLoading(false);
      setError(err.message);
      return;
    }
    const setupErr = await afterAuthSetup();
    setLoading(false);
    if (setupErr) {
      setError(setupErr);
      return;
    }
    router.replace("/(tabs)/predict");
  }

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Log in to {APP_NAME}</Text>
      {pendingHint && (
        <Text style={styles.hint}>Your saved prediction draft will submit after you log in.</Text>
      )}
      <TextInput
        style={styles.input}
        placeholder="Email"
        placeholderTextColor={colors.muted}
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
      />
      <TextInput
        style={styles.input}
        placeholder="Password"
        placeholderTextColor={colors.muted}
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />
      {error && <Text style={styles.error}>{error}</Text>}
      <TouchableOpacity style={styles.button} onPress={handleLogin} disabled={loading}>
        {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Log in</Text>}
      </TouchableOpacity>
      <Link href="/(auth)/register" style={styles.link}>
        No account? Sign up
      </Link>
      <Link href="/(auth)/forgot-password" style={styles.link}>
        Forgot password?
      </Link>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, gap: 12 },
  title: { fontSize: 22, fontWeight: "700", color: colors.foreground, marginBottom: 8 },
  hint: {
    backgroundColor: colors.surface,
    padding: 12,
    borderRadius: 10,
    color: colors.foreground,
    fontSize: 14,
    borderWidth: 1,
    borderColor: colors.accent,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    borderRadius: 10,
    padding: 12,
    color: colors.foreground,
  },
  button: {
    backgroundColor: colors.accent,
    borderRadius: 12,
    padding: 14,
    alignItems: "center",
    marginTop: 8,
  },
  buttonText: { color: "#fff", fontWeight: "600", fontSize: 16 },
  error: { color: colors.error, fontSize: 14 },
  link: { color: colors.accent, marginTop: 8, fontSize: 14 },
});
