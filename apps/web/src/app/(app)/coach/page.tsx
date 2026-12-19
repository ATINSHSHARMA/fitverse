'use client';

import React, { useEffect, useState } from 'react';
import { Bot, Send, ShieldAlert, Sparkles, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
}

interface ConversationRecord {
  id: string;
  title: string;
  messages: ChatMessage[];
  updated_at: string;
}

const SUGGESTED_PROMPTS = [
  'Analyze my protein and calorie intake this week based on my logged meals.',
  'Suggest a personalized Indian vegetarian high-protein meal plan for my goal.',
  'Review my workout performance this week and suggest progressive overload adjustments.',
  'Explain proper form and breathing for Barbell Back Squats.',
];

export default function AICoachPage() {
  const [conversations, setConversations] = useState<ConversationRecord[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [openAiConfigured, setOpenAiConfigured] = useState(true);
  const [contextSummary, setContextSummary] = useState<{
    last_7_days_summary?: {
      completed_workouts_count: number;
      avg_daily_calories_logged: number | null;
      avg_daily_protein_g_logged: number | null;
    };
    targets?: {
      calorie_goal: number;
      protein_goal_g: number;
    };
  } | null>(null);

  useEffect(() => {
    const load = async () => {
      const res = await fetch('/api/ai/coach');
      const data = await res.json();
      if (res.ok) {
        setOpenAiConfigured(Boolean(data.openAiConfigured));
        setContextSummary(data.contextSummary ?? null);
        const convs: ConversationRecord[] = data.conversations ?? [];
        setConversations(convs);
        if (convs.length > 0) {
          setActiveConvId(convs[0].id);
          setMessages(convs[0].messages ?? []);
        }
      }
    };
    load();
  }, []);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    const optimisticUser: ChatMessage = {
      role: 'user',
      content: trimmed,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimisticUser]);
    setInput('');
    setSending(true);

    try {
      const res = await fetch('/api/ai/coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: trimmed, conversation_id: activeConvId }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'AI Coach is unavailable right now.');
        setMessages((prev) => prev.slice(0, -1));
        return;
      }
      if (data.conversation_id) setActiveConvId(data.conversation_id);
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: data.reply,
          created_at: new Date().toISOString(),
        },
      ]);
    } catch {
      toast.error('Network error reaching AI Coach.');
      setMessages((prev) => prev.slice(0, -1));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Bot className="h-6 w-6 text-[var(--accent)]" />
            FITVERSE AI Coach
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Grounded strictly in your private workouts, nutrition logs, and body progress.
          </p>
        </div>
        <Button
          size="sm"
          variant="secondary"
          onClick={() => {
            setActiveConvId(null);
            setMessages([]);
          }}
        >
          <Plus className="h-4 w-4" /> New Chat
        </Button>
      </div>

      {!openAiConfigured && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-300 flex items-start gap-2.5">
          <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">OpenAI API key not configured on server</p>
            <p className="mt-0.5">
              Set <code>OPENAI_API_KEY</code> in <code>.env.local</code> to enable live OpenAI coaching.
              FITVERSE never fakes AI responses when the API key is absent.
            </p>
          </div>
        </div>
      )}

      {/* Grounded Context Bar */}
      {contextSummary && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Card>
            <CardContent className="p-4">
              <p className="text-[11px] text-[var(--text-muted)]">7-Day Workouts</p>
              <p className="text-lg font-bold tabular-nums">
                {contextSummary.last_7_days_summary?.completed_workouts_count ?? 0} completed
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-[11px] text-[var(--text-muted)]">7-Day Avg Calories</p>
              <p className="text-lg font-bold tabular-nums">
                {contextSummary.last_7_days_summary?.avg_daily_calories_logged ?? '--'} /{' '}
                {contextSummary.targets?.calorie_goal ?? '--'} kcal
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-[11px] text-[var(--text-muted)]">7-Day Avg Protein</p>
              <p className="text-lg font-bold tabular-nums">
                {contextSummary.last_7_days_summary?.avg_daily_protein_g_logged ?? '--'} /{' '}
                {contextSummary.targets?.protein_goal_g ?? '--'} g
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        {/* Conversation History Sidebar */}
        <Card className="lg:col-span-1">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Past Sessions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1.5">
            {conversations.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">No saved sessions yet.</p>
            ) : (
              conversations.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setActiveConvId(c.id);
                    setMessages(c.messages ?? []);
                  }}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs truncate cursor-pointer transition-colors ${
                    activeConvId === c.id
                      ? 'bg-[var(--accent-soft)] text-[var(--accent)] font-medium'
                      : 'hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                  }`}
                >
                  {c.title}
                </button>
              ))
            )}
          </CardContent>
        </Card>

        {/* Chat Window */}
        <Card className="lg:col-span-3 flex flex-col min-h-[460px]">
          <CardHeader className="pb-3 border-b border-[var(--border-subtle)]">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-sm flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[var(--accent)]" />
                  Coach Conversation
                </CardTitle>
                <CardDescription className="text-[11px]">
                  Informational fitness guidance only — not medical advice or diagnosis.
                </CardDescription>
              </div>
              <Badge variant="secondary">RLS Grounded</Badge>
            </div>
          </CardHeader>

          <CardContent className="flex-1 flex flex-col justify-between p-4 space-y-4">
            <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
              {messages.length === 0 ? (
                <div className="py-8 space-y-4">
                  <p className="text-sm text-center text-[var(--text-secondary)]">
                    Ask a question or pick a quick coaching prompt:
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {SUGGESTED_PROMPTS.map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => sendMessage(p)}
                        className="text-left p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--accent)]/40 text-xs transition-colors cursor-pointer"
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                messages.map((m, idx) => (
                  <div
                    key={idx}
                    className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm whitespace-pre-wrap leading-relaxed ${
                        m.role === 'user'
                          ? 'bg-[var(--accent)] text-[var(--accent-foreground)] font-medium'
                          : 'bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-primary)]'
                      }`}
                    >
                      {m.content}
                    </div>
                  </div>
                ))
              )}
              {sending && (
                <div className="flex justify-start">
                  <div className="rounded-2xl px-4 py-2.5 text-xs bg-[var(--bg-elevated)] text-[var(--text-muted)]">
                    Analyzing your logged records...
                  </div>
                </div>
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage(input);
              }}
              className="flex gap-2 pt-2 border-t border-[var(--border-subtle)]"
            >
              <Input
                placeholder="Ask about your workouts, protein, Indian meals, or progress..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={sending}
              />
              <Button type="submit" disabled={sending || !input.trim()}>
                <Send className="h-4 w-4" />
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
