import React from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  type ListRenderItemInfo,
} from "react-native";
import DraggableFlatList, { ScaleDecorator, RenderItemParams } from "react-native-draggable-flatlist";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { TeamBadge } from "@/components/TeamBadge";
import type { BoardTeam } from "@/lib/types";
import { colors } from "@/constants/Colors";

type Props = {
  teams: BoardTeam[];
  onChange: (teams: BoardTeam[]) => void;
  disabled?: boolean;
};

function Row({
  item,
  drag,
  isActive,
  rank,
  onGdChange,
  disabled,
}: RenderItemParams<BoardTeam> & {
  rank: number;
  onGdChange: (id: string, value: string) => void;
  disabled?: boolean;
}) {
  return (
    <ScaleDecorator>
      <TouchableOpacity
        onLongPress={disabled ? undefined : drag}
        disabled={isActive || disabled}
        style={[styles.row, isActive && styles.rowActive]}
      >
        <Text style={styles.pos}>{rank}</Text>
        <TeamBadge team={item} size={28} />
        <Text style={styles.name} numberOfLines={1}>
          {item.name}
        </Text>
        <TextInput
          style={styles.gdInput}
          keyboardType="numbers-and-punctuation"
          placeholder="GD"
          placeholderTextColor={colors.muted}
          editable={!disabled}
          value={item.predicted_gd === "" ? "" : String(item.predicted_gd)}
          onChangeText={(v) => onGdChange(item.id, v)}
        />
        {!disabled && <Text style={styles.handle}>≡</Text>}
      </TouchableOpacity>
    </ScaleDecorator>
  );
}

export function PredictionBoard({ teams, onChange, disabled }: Props) {
  function onGdChange(id: string, value: string) {
    const trimmed = value.trim();
    const parsed = trimmed === "" ? "" : Number(trimmed);
    onChange(
      teams.map((t) =>
        t.id === id
          ? { ...t, predicted_gd: trimmed === "" || Number.isNaN(parsed) ? "" : (parsed as number) }
          : t
      )
    );
  }

  return (
    <GestureHandlerRootView style={styles.flex}>
      <DraggableFlatList
        data={teams}
        keyExtractor={(item) => item.id}
        onDragEnd={({ data }) => onChange(data)}
        renderItem={(params) => (
          <Row
            {...params}
            rank={(params.getIndex?.() ?? 0) + 1}
            onGdChange={onGdChange}
            disabled={disabled}
          />
        )}
        containerStyle={styles.flex}
      />
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 8,
    marginBottom: 6,
    backgroundColor: colors.surface,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  rowActive: {
    opacity: 0.9,
    borderColor: colors.accent,
  },
  pos: {
    width: 22,
    color: colors.muted,
    fontWeight: "600",
    textAlign: "center",
  },
  name: {
    flex: 1,
    color: colors.foreground,
    fontSize: 14,
  },
  gdInput: {
    width: 52,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 6,
    color: colors.foreground,
    textAlign: "center",
    fontSize: 13,
  },
  handle: {
    color: colors.muted,
    fontSize: 18,
    paddingHorizontal: 4,
  },
});
