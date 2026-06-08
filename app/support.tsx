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
import { apiGet, apiPostForm } from "@/lib/api";
import type { SupportMessage } from "@/lib/types";
import { colors } from "@/constants/Colors";

type ChatResponse = {
  thread: { id: string } | null;
  messages: SupportMessage[];
};

export default function SupportScreen() {
  const [messages, setMessages] = useState<SupportMessage[]>([]);
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  async function load() {
    try {
      const data = await apiGet<ChatResponse>("/api/support/chat");
      setMessages(data.messages ?? []);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load chat");
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function send() {
    const trimmed = text.trim();
    if (!trimmed) return;
    setSending(true);
    const form = new FormData();
    form.append("text", trimmed);
    try {
      await apiPostForm("/api/support/chat", form);
      setText("");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Send failed");
    } finally {
      setSending(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={80}
    >
      {error && <Text style={styles.error}>{error}</Text>}
      <FlatList
        data={messages}
        keyExtractor={(item) => item.id}
        style={{ flex: 1 }}
        renderItem={({ item }) => (
          <View style={[styles.bubble, item.sender_role === "user" ? styles.userBubble : styles.adminBubble]}>
            <Text style={styles.bubbleText}>{item.body}</Text>
            <Text style={styles.time}>{new Date(item.created_at).toLocaleString()}</Text>
          </View>
        )}
        ListEmptyComponent={<Text style={styles.muted}>No messages yet. Say hello!</Text>}
      />
      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          placeholder="Message support…"
          placeholderTextColor={colors.muted}
          value={text}
          onChangeText={setText}
          multiline
        />
        <TouchableOpacity style={styles.sendBtn} onPress={send} disabled={sending}>
          <Text style={styles.sendText}>Send</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: 12 },
  error: { color: colors.error, marginBottom: 8 },
  bubble: { maxWidth: "85%", padding: 10, borderRadius: 12, marginBottom: 8 },
  userBubble: { alignSelf: "flex-end", backgroundColor: colors.accent },
  adminBubble: { alignSelf: "flex-start", backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  bubbleText: { color: colors.foreground },
  time: { color: colors.muted, fontSize: 10, marginTop: 4 },
  muted: { color: colors.muted, textAlign: "center", marginTop: 24 },
  inputRow: { flexDirection: "row", gap: 8, alignItems: "flex-end", paddingTop: 8 },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: 10,
    color: colors.foreground,
    backgroundColor: colors.surface,
    maxHeight: 100,
  },
  sendBtn: { backgroundColor: colors.accent, borderRadius: 10, paddingHorizontal: 16, paddingVertical: 12 },
  sendText: { color: "#fff", fontWeight: "600" },
});
