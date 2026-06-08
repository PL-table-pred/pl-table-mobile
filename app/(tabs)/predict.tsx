import { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from "react-native";
import { router } from "expo-router";
import { PredictionBoard } from "@/components/PredictionBoard";
import { useAuth } from "@/contexts/AuthContext";
import { apiGet, submitPendingPrediction } from "@/lib/api";
import { SEASON_YEAR, TEAM_COUNT } from "@/lib/constants";
import { boardTeamsToEntryPayload, teamsToBoard } from "@/lib/predict-entries";
import {
  applyPendingOrderToBoard,
  clearPendingPrediction,
  readPendingPrediction,
  savePendingPrediction,
} from "@/lib/pending-prediction";
import { getSupabase } from "@/lib/supabase";
import type { BoardTeam, PredictBootstrap } from "@/lib/types";
import { colors } from "@/constants/Colors";

export default function PredictScreen() {
  const { session } = useAuth();
  const [teams, setTeams] = useState<BoardTeam[]>([]);
  const [tiebreaker, setTiebreaker] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [teamsLocked, setTeamsLocked] = useState(false);
  const [predictionsClosed, setPredictionsClosed] = useState(false);
  const [slotSubmitted, setSlotSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [lockAt, setLockAt] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const bootstrap = await apiGet<PredictBootstrap>("/api/predict-bootstrap");
      setTeamsLocked(Boolean(bootstrap.teamsLocked));
      setPredictionsClosed(Boolean(bootstrap.predictionsClosed));
      setLockAt(bootstrap.predictionLockAt);

      let board = teamsToBoard(bootstrap.teams ?? []);
      const pending = await readPendingPrediction();
      if (pending) {
        board = applyPendingOrderToBoard(board, pending);
        setTiebreaker(String(pending.tiebreaker_guess));
      }

      if (session) {
        const supabase = getSupabase();
        const { data: predRaw } = await supabase
          .from("predictions")
          .select("id, slot, tiebreaker_guess")
          .eq("user_id", session.user.id)
          .eq("season_year", SEASON_YEAR)
          .eq("slot", 1)
          .maybeSingle();

        const pred = predRaw as { id: string; slot: number; tiebreaker_guess: number | null } | null;

        if (pred) {
          setSlotSubmitted(true);
          const { data: entries } = await supabase
            .from("prediction_entries")
            .select("team_id, predicted_position, predicted_gd")
            .eq("prediction_id", pred.id)
            .order("predicted_position");

          const entryRows = (entries ?? []) as {
            team_id: string;
            predicted_position: number;
            predicted_gd: number | null;
          }[];

          if (entryRows.length === TEAM_COUNT) {
            const byId = new Map(board.map((t) => [t.id, { ...t }]));
            const ordered: BoardTeam[] = [];
            for (const e of entryRows) {
              const t = byId.get(e.team_id);
              if (t) ordered.push({ ...t, predicted_gd: e.predicted_gd ?? "" });
            }
            if (ordered.length === TEAM_COUNT) board = ordered;
          }
          if (pred.tiebreaker_guess != null) setTiebreaker(String(pred.tiebreaker_guess));
        }
      }

      setTeams(board);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }, [session]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleSubmit() {
    setError(null);
    setMessage(null);

    if (!teamsLocked) {
      setError("Team list is not locked yet. Check back soon.");
      return;
    }
    if (predictionsClosed) {
      setError("Predictions are closed for this season.");
      return;
    }
    if (slotSubmitted) {
      setError("You already submitted slot 1.");
      return;
    }
    if (tiebreaker.trim() === "" || Number.isNaN(Number(tiebreaker))) {
      setError("Enter your season total-goals tiebreaker guess.");
      return;
    }

    let entries;
    try {
      entries = boardTeamsToEntryPayload(teams);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Invalid table");
      return;
    }

    const payload = {
      version: 1 as const,
      seasonYear: SEASON_YEAR,
      slot: 1,
      tiebreaker_guess: Number(tiebreaker),
      entries,
    };

    if (!session) {
      await savePendingPrediction(payload);
      Alert.alert(
        "Sign in required",
        "Your prediction is saved on this device. Create an account or log in to submit.",
        [
          { text: "Sign up", onPress: () => router.push("/(auth)/register") },
          { text: "Log in", onPress: () => router.push("/(auth)/login") },
        ]
      );
      return;
    }

    setSubmitting(true);
    try {
      await submitPendingPrediction({
        slot: 1,
        tiebreaker_guess: payload.tiebreaker_guess,
        entries: payload.entries,
      });
      await clearPendingPrediction();
      setSlotSubmitted(true);
      setMessage("Prediction locked in for slot 1!");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Submit failed");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }

  const disabled = predictionsClosed || slotSubmitted;

  return (
    <View style={styles.container}>
      <Text style={styles.tagline}>Drag to reorder · enter GD for each team</Text>
      {lockAt && !predictionsClosed && (
        <Text style={styles.lock}>Lock: {new Date(lockAt).toLocaleString()}</Text>
      )}
      {!teamsLocked && <Text style={styles.warn}>Team list not locked yet — you can draft but not submit.</Text>}
      {error && <Text style={styles.error}>{error}</Text>}
      {message && <Text style={styles.success}>{message}</Text>}
      <View style={styles.tiebreakerRow}>
        <Text style={styles.tiebreakerLabel}>Total PL goals (tiebreaker)</Text>
        <TextInput
          style={styles.tiebreakerInput}
          keyboardType="number-pad"
          placeholder="e.g. 1050"
          placeholderTextColor={colors.muted}
          editable={!disabled}
          value={tiebreaker}
          onChangeText={setTiebreaker}
        />
      </View>
      <View style={styles.board}>
        <PredictionBoard teams={teams} onChange={setTeams} disabled={disabled} />
      </View>
      {!disabled && (
        <TouchableOpacity style={styles.button} onPress={handleSubmit} disabled={submitting}>
          {submitting ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>{session ? "Lock in prediction (slot 1)" : "Save & sign in to submit"}</Text>
          )}
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: 12 },
  center: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: colors.background },
  tagline: { color: colors.muted, fontSize: 13, marginBottom: 4 },
  lock: { color: colors.muted, fontSize: 12, marginBottom: 8 },
  warn: { color: colors.warning, fontSize: 13, marginBottom: 8 },
  error: { color: colors.error, marginBottom: 8 },
  success: { color: colors.accent, marginBottom: 8 },
  tiebreakerRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 8 },
  tiebreakerLabel: { flex: 1, color: colors.foreground, fontSize: 13 },
  tiebreakerInput: {
    width: 100,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 8,
    color: colors.foreground,
    backgroundColor: colors.surface,
    textAlign: "center",
  },
  board: { flex: 1, marginBottom: 8 },
  button: { backgroundColor: colors.accent, borderRadius: 12, padding: 14, alignItems: "center" },
  buttonText: { color: "#fff", fontWeight: "600" },
});
