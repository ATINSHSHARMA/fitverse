import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Send } from 'lucide-react-native';
import { FITVERSE_COLORS } from '@fitverse/design-system';
import { getApiBaseUrl, getAuthHeaders } from '../src/lib/api';

interface Msg {
  role: 'user' | 'assistant';
  content: string;
}

export default function MobileAICoachScreen() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  const send = async () => {
    const trimmed = input.trim();
    if (!trimmed || sending) return;
    setMessages((prev) => [...prev, { role: 'user', content: trimmed }]);
    setInput('');
    setSending(true);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(`${getApiBaseUrl()}/api/ai/coach`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({ message: trimmed }),
      });
      const json = await res.json();
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: res.ok ? json.reply : json.error || 'Coach unavailable right now.',
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: 'Network error reaching FITVERSE AI Coach.' },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.scroll}>
        {messages.length === 0 && (
          <Text style={styles.empty}>
            Ask FITVERSE AI Coach about your weekly protein, workout progression, or Indian meal ideas.
          </Text>
        )}
        {messages.map((m, idx) => (
          <View
            key={idx}
            style={[styles.bubble, m.role === 'user' ? styles.userBubble : styles.aiBubble]}
          >
            <Text style={m.role === 'user' ? styles.userText : styles.aiText}>{m.content}</Text>
          </View>
        ))}
      </ScrollView>

      <View style={styles.inputBar}>
        <TextInput
          style={styles.input}
          placeholder="Ask your coach..."
          placeholderTextColor="#667085"
          value={input}
          onChangeText={setInput}
        />
        <TouchableOpacity style={styles.sendBtn} onPress={send} disabled={sending}>
          <Send color={FITVERSE_COLORS.obsidian} size={18} />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: FITVERSE_COLORS.obsidian },
  scroll: { padding: 16, gap: 10 },
  empty: { color: '#98A2B3', fontSize: 13, textAlign: 'center', marginTop: 40 },
  bubble: { maxWidth: '85%', borderRadius: 16, padding: 12 },
  userBubble: { alignSelf: 'flex-end', backgroundColor: FITVERSE_COLORS.electricLime },
  aiBubble: { alignSelf: 'flex-start', backgroundColor: FITVERSE_COLORS.obsidianSurface },
  userText: { color: FITVERSE_COLORS.obsidian, fontWeight: '600', fontSize: 14 },
  aiText: { color: '#F4F7FB', fontSize: 14, lineHeight: 20 },
  inputBar: {
    flexDirection: 'row',
    gap: 8,
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.08)',
    backgroundColor: FITVERSE_COLORS.obsidianSurface,
  },
  input: {
    flex: 1,
    backgroundColor: FITVERSE_COLORS.obsidianElevated,
    color: '#F4F7FB',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: FITVERSE_COLORS.electricLime,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
