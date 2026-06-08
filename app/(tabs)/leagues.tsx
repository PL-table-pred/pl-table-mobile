import { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  Switch,
} from "react-native";
import { Link } from "expo-router";
import { getSupabase } from "@/lib/supabase";
import { SEASON_YEAR } from "@/lib/constants";
import { generateInviteCode } from "@/lib/predict-entries";
import type { League } from "@/lib/types";
import { colors } from "@/constants/Colors";

export default function LeaguesScreen() {
  const [leagues, setLeagues] = useState<League[]>([]);
  const [name, setName] = useState("");
  const [commissionerReveal, setCommissionerReveal] = useState(false);
  const [joinCode, setJoinCode] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  async function load() {
    const supabase = getSupabase();
    const { data } = await supabase.from("leagues").select("id, name, invite_code").order("created_at", { ascending: false });
    setLeagues((data as League[]) ?? []);
  }

  useEffect(() => {
    load();
  }, []);

  async function createLeague() {
    setMessage(null);
    const supabase = getSupabase();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const code = generateInviteCode();
    const { error } = await supabase.from("leagues").insert({
      name,
      invite_code: code,
      owner_id: user.id,
      season_year: SEASON_YEAR,
      commissioner_reveal: commissionerReveal,
    } as never);
    if (error) {
      setMessage(error.message);
      return;
    }
    const { data: leagueRaw } = await supabase.from("leagues").select("id").eq("invite_code", code).single();
    const league = leagueRaw as { id: string } | null;
    if (league) {
      await supabase.from("league_members").insert({ league_id: league.id, user_id: user.id } as never);
    }
    setName("");
    setCommissionerReveal(false);
    setMessage(`League created! Code: ${code}`);
    load();
  }

  async function joinLeague() {
    setMessage(null);
    const supabase = getSupabase();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data: leagueRaw } = await supabase
      .from("leagues")
      .select("id")
      .eq("invite_code", joinCode.toUpperCase())
      .maybeSingle();

    const league = leagueRaw as { id: string } | null;

    if (!league) {
      setMessage("Invalid invite code");
      return;
    }

    const { error } = await supabase.from("league_members").insert({
      league_id: league.id,
      user_id: user.id,
    } as never);
    setMessage(error ? error.message : "Joined league!");
    setJoinCode("");
    load();
  }

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Create league</Text>
      <TextInput style={styles.input} placeholder="League name" placeholderTextColor={colors.muted} value={name} onChangeText={setName} />
      <View style={styles.switchRow}>
        <Text style={styles.switchLabel}>Commissioner can reveal results</Text>
        <Switch value={commissionerReveal} onValueChange={setCommissionerReveal} trackColor={{ true: colors.accent }} />
      </View>
      <TouchableOpacity style={styles.button} onPress={createLeague}>
        <Text style={styles.buttonText}>Create</Text>
      </TouchableOpacity>

      <Text style={[styles.heading, { marginTop: 20 }]}>Join with code</Text>
      <TextInput
        style={styles.input}
        placeholder="6-char code"
        placeholderTextColor={colors.muted}
        autoCapitalize="characters"
        maxLength={6}
        value={joinCode}
        onChangeText={(v) => setJoinCode(v.toUpperCase())}
      />
      <TouchableOpacity style={styles.buttonOutline} onPress={joinLeague}>
        <Text style={styles.buttonOutlineText}>Join</Text>
      </TouchableOpacity>

      {message && <Text style={styles.message}>{message}</Text>}

      <FlatList
        data={leagues}
        keyExtractor={(item) => item.id}
        style={{ marginTop: 16 }}
        renderItem={({ item }) => (
          <Link href={`/league/${item.invite_code}`} asChild>
            <TouchableOpacity style={styles.leagueRow}>
              <Text style={styles.leagueName}>{item.name}</Text>
              <Text style={styles.leagueCode}>{item.invite_code}</Text>
            </TouchableOpacity>
          </Link>
        )}
        ListEmptyComponent={<Text style={styles.empty}>No leagues yet.</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: 12 },
  heading: { color: colors.foreground, fontWeight: "600", marginBottom: 8 },
  input: { borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, borderRadius: 10, padding: 12, color: colors.foreground, marginBottom: 8 },
  switchRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8 },
  switchLabel: { color: colors.muted, flex: 1, fontSize: 13 },
  button: { backgroundColor: colors.accent, borderRadius: 10, padding: 12, alignItems: "center" },
  buttonText: { color: "#fff", fontWeight: "600" },
  buttonOutline: { borderWidth: 1, borderColor: colors.border, borderRadius: 10, padding: 12, alignItems: "center" },
  buttonOutlineText: { color: colors.foreground },
  message: { color: colors.accent, marginTop: 8 },
  leagueRow: { flexDirection: "row", justifyContent: "space-between", padding: 12, backgroundColor: colors.surface, borderRadius: 10, marginBottom: 8 },
  leagueName: { color: colors.foreground, fontWeight: "500" },
  leagueCode: { color: colors.muted, fontFamily: "monospace" },
  empty: { color: colors.muted, marginTop: 16 },
});
