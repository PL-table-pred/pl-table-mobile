import { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useLocalSearchParams } from "expo-router";
import { apiGet } from "@/lib/api";
import type { LeaderboardRow } from "@/lib/types";
import { colors } from "@/constants/Colors";

type LeagueLeaderboardResponse = {
  rows: LeaderboardRow[];
  leagueName: string;
};

export default function LeagueDetailScreen() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const [data, setData] = useState<LeagueLeaderboardResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!code) return;
    apiGet<LeagueLeaderboardResponse>(`/api/leagues/${encodeURIComponent(code)}/leaderboard`)
      .then(setData)
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load"));
  }, [code]);

  if (error) {
    return (
      <View style={styles.container}>
        <Text style={styles.error}>{error}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{data?.leagueName ?? code}</Text>
      <FlatList
        data={data?.rows ?? []}
        keyExtractor={(item) => `${item.userId}-${item.rank}`}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <Text style={styles.rank}>{item.rank}</Text>
            <Text style={styles.name}>{item.displayName}</Text>
            <Text style={styles.score}>{item.score ?? "—"}</Text>
          </View>
        )}
        ListEmptyComponent={<Text style={styles.muted}>No members scored yet.</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: 12 },
  title: { fontSize: 20, fontWeight: "700", color: colors.foreground, marginBottom: 12 },
  error: { color: colors.error },
  row: { flexDirection: "row", paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.border },
  rank: { width: 28, color: colors.muted },
  name: { flex: 1, color: colors.foreground },
  score: { color: colors.accent, fontWeight: "600" },
  muted: { color: colors.muted, marginTop: 16 },
});
