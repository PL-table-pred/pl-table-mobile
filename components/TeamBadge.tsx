import React from "react";
import { View, Text, StyleSheet } from "react-native";
import type { Team } from "@/lib/types";

export function TeamBadge({ team, size = 32 }: { team: Pick<Team, "short_code" | "badge_color">; size?: number }) {
  return (
    <View
      style={[
        styles.badge,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: team.badge_color || "#555",
        },
      ]}
    >
      <Text style={[styles.code, { fontSize: size * 0.28 }]}>{team.short_code}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignItems: "center",
    justifyContent: "center",
  },
  code: {
    color: "#fff",
    fontWeight: "700",
  },
});
