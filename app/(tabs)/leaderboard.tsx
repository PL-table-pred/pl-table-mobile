import { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { apiGet } from "@/lib/api";
import type { LeaderboardRow } from "@/lib/types";
import { colors } from "@/constants/Colors";

type LeaderboardResponse = {
  rows: LeaderboardRow[];
  revealed: boolean;
  scored: boolean;
  page: number;
  totalPages: number;
  actualGoals?: number | null;
};

export default function LeaderboardScreen() {
  const [rows, setRows] = useState<LeaderboardRow[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [revealed, setRevealed] = useState(false);
  const [scored, setScored] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiGet<LeaderboardResponse>(`/api/leaderboard?page=${page}`);
      setRows(data.rows ?? []);
      setRevealed(Boolean(data.revealed));
      setScored(Boolean(data.scored));
      setTotalPages(data.totalPages ?? 1);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load leaderboard");
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <View style={styles.container}>
      <Text style={styles.subtitle}>
        {scored ? "Scored" : revealed ? "Locked predictions visible" : "Waiting for reveal"}
      </Text>
      {error && <Text style={styles.error}>{error}</Text>}
      {loading && rows.length === 0 ? (
        <ActivityIndicator color={colors.accent} style={{ marginTop: 24 }} />
      ) : (
        <FlatList
          data={rows}
          keyExtractor={(item) => `${item.userId}-${item.rank}`}
          refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={colors.accent} />}
          renderItem={({ item }) => (
            <View style={styles.row}>
              <Text style={styles.rank}>{item.rank}</Text>
              <Text style={styles.name}>{item.displayName}</Text>
              <Text style={styles.score}>{item.score != null ? item.score : "—"}</Text>
            </View>
          )}
          ListEmptyComponent={<Text style={styles.empty}>No entries yet.</Text>}
        />
      )}
      <View style={styles.pagination}>
        <TouchableOpacity
          style={[styles.pageBtn, page <= 1 && styles.pageBtnDisabled]}
          disabled={page <= 1}
          onPress={() => setPage((p) => Math.max(1, p - 1))}
        >
          <Text style={styles.pageBtnText}>Previous</Text>
        </TouchableOpacity>
        <Text style={styles.pageInfo}>
          {page} / {totalPages}
        </Text>
        <TouchableOpacity
          style={[styles.pageBtn, page >= totalPages && styles.pageBtnDisabled]}
          disabled={page >= totalPages}
          onPress={() => setPage((p) => p + 1)}
        >
          <Text style={styles.pageBtnText}>Next</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: 12 },
  subtitle: { color: colors.muted, fontSize: 13, marginBottom: 8 },
  error: { color: colors.error, marginBottom: 8 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  rank: { width: 32, color: colors.muted, fontWeight: "600" },
  name: { flex: 1, color: colors.foreground },
  score: { color: colors.accent, fontWeight: "700", minWidth: 40, textAlign: "right" },
  empty: { color: colors.muted, textAlign: "center", marginTop: 24 },
  pagination: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 12 },
  pageBtn: { padding: 10, backgroundColor: colors.surface, borderRadius: 8 },
  pageBtnDisabled: { opacity: 0.4 },
  pageBtnText: { color: colors.foreground },
  pageInfo: { color: colors.muted },
});
