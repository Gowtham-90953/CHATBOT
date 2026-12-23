import React, { useEffect, useRef, useState } from 'react';
import {
  MessageSquare,
  X,
  Send,
  RotateCcw,
  Bot,
  User,
  AlertCircle,
} from 'lucide-react';
import type { ChatMessage } from '../../shared/types.ts';
import { apiRequest } from '../lib/api.ts';

const WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome-ta',
  role: 'assistant',
  text: 'வணக்கம்! Smart Campus AI கல்லூரி உதவியாளருக்கு வரவேற்கிறேன். துறைகள், பேராசிரியர்கள், முன்னாள் மாணவர்கள், வளாக வரைபடம், சேர்க்கை (Admissions) அல்லது பேருந்து வசதிகள் பற்றி தமிழ், Tanglish அல்லது English-ல் கேள்விகள் கேட்கலாம்.',
  timestamp: new Date().toISOString(),
};

const SUGGESTED_QUESTIONS = [
  'CSE துறை HOD யார்? அவர்களின் email என்ன?',
  'Library eppo open agum, enga irukku?',
  'Courses offered & admission eligibility sollunga',
  'Zoho மற்றும் Microsoft-ல் பணிபுரியும் Alumni யார்?',
  'Hostel மற்றும் College bus details என்ன?',
];

export function ChatbotWidget({
  isOpen,
  onToggle,
}: {
  isOpen: boolean;
  onToggle: (open: boolean) => void;
}) {
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
      window.setTimeout(() => inputRef.current?.focus(), 120);
    }
  }, [isOpen, messages, sending]);

  const sendMessage = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || sending) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text,
      timestamp: new Date().toISOString(),
    };

    const historySnapshot = messages
      .filter((m) => !m.isError && m.id !== 'welcome-ta')
      .slice(-8)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);

    try {
      const response = await apiRequest<{ reply: string }>('/api/chat', {
        method: 'POST',
        body: JSON.stringify({
          message: text,
          history: historySnapshot,
        }),
      });

      const assistantMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: response.reply,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      const errText =
        err instanceof Error
          ? err.message
          : 'Unable to reach Smart Campus AI right now. Please try again.';
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          text: errText,
          timestamp: new Date().toISOString(),
          isError: true,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const resetChat = () => {
    setMessages([
      {
        ...WELCOME_MESSAGE,
        timestamp: new Date().toISOString(),
      },
    ]);
    setInput('');
  };

  const formatTime = (iso: string) => {
    try {
      return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  };

  return (
    <>
      {/* Chat Panel */}
      {isOpen && (
        <section
          aria-label="Smart Campus AI Assistant"
          className="fixed bottom-20 right-4 z-50 flex h-[min(580px,calc(100vh-7rem))] w-[calc(100vw-2rem)] max-w-[400px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl animate-slide-up sm:right-6"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-3 bg-[#0F172A] px-4 py-3.5 text-white">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white">
                <Bot className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h3 className="truncate font-display text-sm font-bold leading-tight">
                  Smart Campus AI
                </h3>
                <p className="truncate text-xs text-slate-300">
                  தமிழ் · Tanglish · English Assistant
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={resetChat}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
                title="Reset conversation"
                aria-label="Reset conversation"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onToggle(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
                title="Close chat"
                aria-label="Close chat"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto bg-[#F4F7FB] px-4 py-4 space-y-3">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex items-start gap-2.5 ${
                  msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'
                }`}
              >
                <div
                  className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                    msg.role === 'user'
                      ? 'bg-blue-700 text-white'
                      : msg.isError
                      ? 'bg-red-100 text-red-700'
                      : 'bg-white text-blue-700 border border-slate-200'
                  }`}
                >
                  {msg.role === 'user' ? (
                    <User className="h-3.5 w-3.5" />
                  ) : msg.isError ? (
                    <AlertCircle className="h-3.5 w-3.5" />
                  ) : (
                    <Bot className="h-3.5 w-3.5" />
                  )}
                </div>
                <div
                  className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-[13.5px] leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-blue-700 text-white rounded-tr-sm'
                      : msg.isError
                      ? 'bg-red-50 text-red-800 border border-red-200 rounded-tl-sm'
                      : 'bg-white text-slate-800 border border-slate-200 rounded-tl-sm'
                  }`}
                >
                  <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                  <p
                    className={`mt-1 text-[10.5px] tabular-nums ${
                      msg.role === 'user' ? 'text-blue-200' : 'text-slate-400'
                    }`}
                  >
                    {formatTime(msg.timestamp)}
                  </p>
                </div>
              </div>
            ))}

            {sending && (
              <div className="flex items-start gap-2.5">
                <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-blue-700">
                  <Bot className="h-3.5 w-3.5" />
                </div>
                <div className="rounded-2xl rounded-tl-sm border border-slate-200 bg-white px-4 py-3 text-sm text-slate-500">
                  <span className="inline-flex items-center gap-1.5">
                    <span>பதில் தயாராகிறது…</span>
                  </span>
                </div>
              </div>
            )}

            {/* Suggested Prompts on initial view */}
            {messages.length <= 2 && !sending && (
              <div className="pt-2">
                <p className="mb-2 text-xs font-medium text-slate-500">
                  Suggested questions
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {SUGGESTED_QUESTIONS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => void sendMessage(q)}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-left text-xs font-medium text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-800 transition-colors"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          {/* Input Bar */}
          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-slate-200 bg-white p-3"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="தமிழ், Tanglish அல்லது English-ல் கேளுங்கள்…"
              disabled={sending}
              className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              aria-label="Send message"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-700 text-white hover:bg-blue-800 disabled:opacity-45 transition-colors"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </section>
      )}

      {/* Floating Toggle Button */}
      <button
        type="button"
        onClick={() => onToggle(!isOpen)}
        aria-label={isOpen ? 'Close AI Campus Chatbot' : 'Open AI Campus Chatbot'}
        className="fixed bottom-4 right-4 z-50 inline-flex h-12 items-center gap-2.5 rounded-full bg-blue-700 px-4 text-sm font-semibold text-white shadow-lg shadow-blue-900/20 hover:bg-blue-800 active:scale-[0.98] transition-all sm:bottom-6 sm:right-6 whitespace-nowrap"
      >
        {isOpen ? (
          <>
            <X className="h-5 w-5" />
            <span className="hidden sm:inline">Close Chat</span>
          </>
        ) : (
          <>
            <MessageSquare className="h-5 w-5" />
            <span>Ask Campus AI</span>
          </>
        )}
      </button>
    </>
  );
}
