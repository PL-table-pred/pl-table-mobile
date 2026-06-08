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
import { Picker } from "@react-native-picker/picker";
import { Link, router } from "expo-router";
import * as Linking from "expo-linking";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getSupabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import { APP_NAME, REFERRAL_STORAGE_KEY } from "@/lib/constants";
import { NATIONALITIES } from "@/lib/nationalities";
import { validateAge18 } from "@/lib/predict-entries";
import { apiGet } from "@/lib/api";
import type { PredictBootstrap, Team } from "@/lib/types";
import { hasPendingPrediction } from "@/lib/pending-prediction";
import { colors } from "@/constants/Colors";

export default function RegisterScreen() {
  const { afterAuthSetup } = useAuth();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [nationality, setNationality] = useState("");
  const [favouriteTeam, setFavouriteTeam] = useState("");
  const [plTeams, setPlTeams] = useState<Team[]>([]);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [marketingOptIn, setMarketingOptIn] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [pendingHint, setPendingHint] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    hasPendingPrediction().then(setPendingHint);
    apiGet<PredictBootstrap>("/api/predict-bootstrap")
      .then((data) => setPlTeams(data.teams ?? []))
      .catch(() => {});
  }, []);

  async function handleRegister() {
    setLoading(true);
    setError(null);
    setInfo(null);

    const first = firstName.trim();
    const last = lastName.trim();
    if (!first || !last) {
      setLoading(false);
      setError("Please enter your first and last name.");
      return;
    }
    if (!nationality) {
      setLoading(false);
      setError("Please select your nationality.");
      return;
    }
    if (!favouriteTeam) {
      setLoading(false);
      setError("Please choose your favourite team.");
      return;
    }
    if (!acceptedTerms) {
      setLoading(false);
      setError("You must agree to the Terms & Conditions and Privacy Policy.");
      return;
    }
    const ageErr = validateAge18(dateOfBirth.trim());
    if (ageErr) {
      setLoading(false);
      setError(ageErr);
      return;
    }
    if (password.length < 8) {
      setLoading(false);
      setError("Password must be at least 8 characters.");
      return;
    }

    const referralCode = (await AsyncStorage.getItem(REFERRAL_STORAGE_KEY)) ?? null;
    const redirectTo = Linking.createURL("auth/callback");
    const supabase = getSupabase();
    const { data, error: err } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectTo,
        data: {
          first_name: first,
          last_name: last,
          full_name: `${first} ${last}`,
          nationality,
          favourite_team: favouriteTeam,
          date_of_birth: dateOfBirth.trim(),
          terms_accepted: true,
          privacy_accepted: true,
        },
      },
    });

    if (err) {
      setLoading(false);
      setError(err.message);
      return;
    }

    const { data: sessionData } = await supabase.auth.getSession();
    if (!sessionData.session) {
      setLoading(false);
      setInfo(
        "We sent a confirmation email — open it and tap Confirm, then log in. Your prediction draft stays saved on this device."
      );
      return;
    }

    const setupErr = await afterAuthSetup({
      nationality,
      favourite_team: favouriteTeam,
      referralCode,
      marketingOptIn,
      dateOfBirth: dateOfBirth.trim(),
      isRegister: true,
    });
    setLoading(false);
    if (setupErr) {
      setError(setupErr);
      return;
    }
    if (!data.user) {
      setError("Registration failed.");
      return;
    }
    router.replace("/(tabs)/predict");
  }

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Join {APP_NAME}</Text>
      {pendingHint && (
        <Text style={styles.hint}>Create an account to save your prediction — we submit it automatically after signup.</Text>
      )}
      <View style={styles.row}>
        <TextInput style={[styles.input, styles.half]} placeholder="First name" placeholderTextColor={colors.muted} value={firstName} onChangeText={setFirstName} />
        <TextInput style={[styles.input, styles.half]} placeholder="Last name" placeholderTextColor={colors.muted} value={lastName} onChangeText={setLastName} />
      </View>
      <View style={styles.pickerWrap}>
        <Picker selectedValue={nationality} onValueChange={setNationality} dropdownIconColor={colors.foreground}>
          <Picker.Item label="Select nationality" value="" color={colors.muted} />
          {NATIONALITIES.map((n) => (
            <Picker.Item key={n} label={n} value={n} color={colors.foreground} />
          ))}
        </Picker>
      </View>
      <View style={styles.pickerWrap}>
        <Picker selectedValue={favouriteTeam} onValueChange={setFavouriteTeam} dropdownIconColor={colors.foreground}>
          <Picker.Item label="Favourite team" value="" color={colors.muted} />
          {plTeams.map((t) => (
            <Picker.Item key={t.id} label={t.name} value={t.name} color={colors.foreground} />
          ))}
        </Picker>
      </View>
      <TextInput style={styles.input} placeholder="Email" placeholderTextColor={colors.muted} autoCapitalize="none" keyboardType="email-address" value={email} onChangeText={setEmail} />
      <TextInput style={styles.input} placeholder="Date of birth (YYYY-MM-DD)" placeholderTextColor={colors.muted} value={dateOfBirth} onChangeText={setDateOfBirth} />
      <TextInput style={styles.input} placeholder="Password (8+ chars)" placeholderTextColor={colors.muted} secureTextEntry value={password} onChangeText={setPassword} />
      <TouchableOpacity style={styles.checkRow} onPress={() => setMarketingOptIn((v) => !v)}>
        <Text style={styles.check}>{marketingOptIn ? "☑" : "☐"}</Text>
        <Text style={styles.checkLabel}>Send me news and season updates by email (optional)</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.checkRow} onPress={() => setAcceptedTerms((v) => !v)}>
        <Text style={styles.check}>{acceptedTerms ? "☑" : "☐"}</Text>
        <Text style={styles.checkLabel}>I agree to the Terms & Conditions and Privacy Policy</Text>
      </TouchableOpacity>
      {error && <Text style={styles.error}>{error}</Text>}
      {info && <Text style={styles.info}>{info}</Text>}
      <TouchableOpacity style={styles.button} onPress={handleRegister} disabled={loading}>
        {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Create account</Text>}
      </TouchableOpacity>
      <Link href="/(auth)/login" style={styles.link}>Already have an account? Log in</Link>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, gap: 10, paddingBottom: 40 },
  title: { fontSize: 22, fontWeight: "700", color: colors.foreground },
  hint: { backgroundColor: colors.surface, padding: 12, borderRadius: 10, color: colors.foreground, fontSize: 14, borderWidth: 1, borderColor: colors.accent },
  row: { flexDirection: "row", gap: 8 },
  half: { flex: 1 },
  input: { borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, borderRadius: 10, padding: 12, color: colors.foreground },
  pickerWrap: { borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, borderRadius: 10, overflow: "hidden" },
  checkRow: { flexDirection: "row", gap: 8, alignItems: "flex-start" },
  check: { color: colors.accent, fontSize: 18 },
  checkLabel: { flex: 1, color: colors.muted, fontSize: 14 },
  button: { backgroundColor: colors.accent, borderRadius: 12, padding: 14, alignItems: "center", marginTop: 8 },
  buttonText: { color: "#fff", fontWeight: "600" },
  error: { color: colors.error },
  info: { color: colors.accent },
  link: { color: colors.accent, marginTop: 8 },
});
