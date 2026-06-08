import { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Switch,
  ActivityIndicator,
  Alert,
} from "react-native";
import { Link, router } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { useAuth } from "@/contexts/AuthContext";
import { apiGet, apiPatch, apiPost, apiPostForm } from "@/lib/api";
import { SEASON_YEAR } from "@/lib/constants";
import { getSupabase } from "@/lib/supabase";
import type { BankDetailsResponse, KycStatusResponse, ReferralsResponse } from "@/lib/types";
import { colors } from "@/constants/Colors";

export default function AccountScreen() {
  const { user, profile, signOut, refreshProfile } = useAuth();
  const [predictions, setPredictions] = useState<{ slot: number; submitted_at: string }[]>([]);
  const [kyc, setKyc] = useState<KycStatusResponse | null>(null);
  const [bank, setBank] = useState<BankDetailsResponse | null>(null);
  const [referrals, setReferrals] = useState<ReferralsResponse | null>(null);
  const [marketing, setMarketing] = useState(false);
  const [bankForm, setBankForm] = useState({ accountHolder: "", bankName: "", iban: "", bic: "", country: "" });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      if (!user) return;
      setLoading(true);
      const supabase = getSupabase();
      const { data: preds } = await supabase
        .from("predictions")
        .select("slot, submitted_at")
        .eq("user_id", user.id)
        .eq("season_year", SEASON_YEAR)
        .order("slot");
      setPredictions(preds ?? []);

      try {
        const [kycData, bankData, refData, mkt] = await Promise.all([
          apiGet<KycStatusResponse>("/api/kyc"),
          apiGet<BankDetailsResponse>("/api/bank-details"),
          apiGet<ReferralsResponse>("/api/referrals"),
          apiGet<{ marketingOptIn: boolean }>("/api/profile/marketing"),
        ]);
        setKyc(kycData);
        setBank(bankData);
        setReferrals(refData);
        setMarketing(mkt.marketingOptIn);
      } catch {
        // partial load ok
      }
      setLoading(false);
    }
    load();
  }, [user]);

  async function uploadKyc(docType: "selfie" | "id_note") {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert("Permission needed", "Allow photo access to upload KYC documents.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
    });
    if (result.canceled || !result.assets[0]) return;

    const asset = result.assets[0];
    const form = new FormData();
    form.append("docType", docType === "selfie" ? "selfie" : "id_note");
    form.append("file", {
      uri: asset.uri,
      name: `${docType}.jpg`,
      type: asset.mimeType ?? "image/jpeg",
    } as unknown as Blob);

    try {
      const res = await apiPostForm<{ message: string }>("/api/kyc/upload", form);
      Alert.alert("Uploaded", res.message);
      setKyc(await apiGet<KycStatusResponse>("/api/kyc"));
    } catch (e) {
      Alert.alert("Upload failed", e instanceof Error ? e.message : "Unknown error");
    }
  }

  async function saveBank() {
    try {
      await apiPost("/api/bank-details", bankForm);
      Alert.alert("Saved", "Bank details saved.");
      setBank(await apiGet<BankDetailsResponse>("/api/bank-details"));
    } catch (e) {
      Alert.alert("Error", e instanceof Error ? e.message : "Could not save");
    }
  }

  async function toggleMarketing(value: boolean) {
    try {
      await apiPatch("/api/profile/marketing", { marketingOptIn: value });
      setMarketing(value);
    } catch (e) {
      Alert.alert("Error", e instanceof Error ? e.message : "Could not update");
    }
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 32 }}>
      <Text style={styles.title}>Account</Text>
      {user && (
        <View style={styles.card}>
          <Text style={styles.label}>Signed in as</Text>
          <Text style={styles.value}>{user.email}</Text>
          {profile?.display_name && (
            <>
              <Text style={[styles.label, { marginTop: 8 }]}>Display name</Text>
              <Text style={styles.value}>{profile.display_name}</Text>
            </>
          )}
        </View>
      )}

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Submissions</Text>
        {predictions.length === 0 ? (
          <Text style={styles.muted}>No predictions yet.</Text>
        ) : (
          predictions.map((p) => (
            <Text key={p.slot} style={styles.value}>
              Slot {p.slot} — {new Date(p.submitted_at).toLocaleString()}
            </Text>
          ))
        )}
      </View>

      {kyc && (
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Identity verification (KYC)</Text>
          <Text style={styles.value}>{kyc.label}</Text>
          {kyc.canUpload && (
            <View style={styles.row}>
              <TouchableOpacity style={styles.smallBtn} onPress={() => uploadKyc("selfie")}>
                <Text style={styles.smallBtnText}>Upload selfie</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.smallBtn} onPress={() => uploadKyc("id_note")}>
                <Text style={styles.smallBtnText}>Upload ID + note</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      )}

      {bank?.enabled && (
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Bank details (prize payout)</Text>
          {bank.submittedAt && bank.ibanMasked && (
            <Text style={styles.muted}>Saved: {bank.ibanMasked}</Text>
          )}
          {bank.canEdit && (
            <>
              <TextInput style={styles.input} placeholder="Account holder" placeholderTextColor={colors.muted} value={bankForm.accountHolder} onChangeText={(v) => setBankForm((f) => ({ ...f, accountHolder: v }))} />
              <TextInput style={styles.input} placeholder="Bank name" placeholderTextColor={colors.muted} value={bankForm.bankName} onChangeText={(v) => setBankForm((f) => ({ ...f, bankName: v }))} />
              <TextInput style={styles.input} placeholder="IBAN" placeholderTextColor={colors.muted} autoCapitalize="characters" value={bankForm.iban} onChangeText={(v) => setBankForm((f) => ({ ...f, iban: v }))} />
              <TextInput style={styles.input} placeholder="BIC/SWIFT" placeholderTextColor={colors.muted} autoCapitalize="characters" value={bankForm.bic} onChangeText={(v) => setBankForm((f) => ({ ...f, bic: v }))} />
              <TextInput style={styles.input} placeholder="Country" placeholderTextColor={colors.muted} value={bankForm.country} onChangeText={(v) => setBankForm((f) => ({ ...f, country: v }))} />
              <TouchableOpacity style={styles.button} onPress={saveBank}>
                <Text style={styles.buttonText}>Save bank details</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      )}

      {referrals && (
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Referrals</Text>
          <Text style={styles.value}>Your code: {referrals.referralCode}</Text>
          <Text style={styles.muted} selectable>
            {referrals.inviteUrl}
          </Text>
          {referrals.referred.length > 0 && (
            <Text style={[styles.muted, { marginTop: 8 }]}>
              Referred: {referrals.referred.map((r) => r.displayName).join(", ")}
            </Text>
          )}
        </View>
      )}

      <View style={styles.card}>
        <View style={styles.switchRow}>
          <Text style={styles.value}>Marketing emails</Text>
          <Switch value={marketing} onValueChange={toggleMarketing} trackColor={{ true: colors.accent }} />
        </View>
      </View>

      <Link href="/support" asChild>
        <TouchableOpacity style={styles.buttonOutline}>
          <Text style={styles.buttonOutlineText}>Support chat</Text>
        </TouchableOpacity>
      </Link>

      <TouchableOpacity
        style={[styles.buttonOutline, { marginTop: 12, borderColor: colors.error }]}
        onPress={async () => {
          await signOut();
          router.replace("/(auth)/login");
        }}
      >
        <Text style={[styles.buttonOutlineText, { color: colors.error }]}>Sign out</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: 12 },
  center: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: colors.background },
  title: { fontSize: 22, fontWeight: "700", color: colors.foreground, marginBottom: 12 },
  card: { backgroundColor: colors.surface, borderRadius: 12, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: colors.border },
  sectionTitle: { fontWeight: "600", color: colors.foreground, marginBottom: 8 },
  label: { color: colors.muted, fontSize: 12 },
  value: { color: colors.foreground },
  muted: { color: colors.muted, fontSize: 13 },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: 10, color: colors.foreground, marginBottom: 8, backgroundColor: colors.background },
  row: { flexDirection: "row", gap: 8, marginTop: 8 },
  smallBtn: { flex: 1, backgroundColor: colors.accent, borderRadius: 8, padding: 10, alignItems: "center" },
  smallBtnText: { color: "#fff", fontSize: 12, fontWeight: "600" },
  switchRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  button: { backgroundColor: colors.accent, borderRadius: 10, padding: 12, alignItems: "center", marginTop: 4 },
  buttonText: { color: "#fff", fontWeight: "600" },
  buttonOutline: { borderWidth: 1, borderColor: colors.border, borderRadius: 10, padding: 12, alignItems: "center" },
  buttonOutlineText: { color: colors.foreground },
});
