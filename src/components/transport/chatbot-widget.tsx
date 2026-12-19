"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bot, KeyRound, MessageCircle, Send, Sparkles, X } from "lucide-react";
import { useTransport } from "@/lib/transport-store";
import { useTransportPath } from "@/lib/transport/subdomain";

interface ChatMsg {
  id: string;
  role: "user" | "assistant";
  content: string;
  mode?: "live_api" | "awaiting_api_key";
}

const QUICK_PROMPTS = [
  "Horários de barcos para Bubaque",
  "Preços para Bafatá e Gabú",
  "Consultar bilhete GW-BIL-88645",
  "Como pagar com Orange Money?",
];

export function TransportChatbotWidget() {
  const { state, user } = useTransport();
  const { to } = useTransportPath();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (messages.length === 0) {
      setMessages([
        {
          id: "welcome",
          role: "assistant",
          content: state.chatbot.welcomeMessage,
          mode: state.chatbot.hasApiKey ? "live_api" : "awaiting_api_key",
        },
      ]);
    }
  }, [state.chatbot.welcomeMessage, state.chatbot.hasApiKey, messages.length]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open]);

  if (!state.chatbot.enabled || !state.chatbot.webWidgetEnabled) {
    return null;
  }

  async function sendMessage(textToSend?: string) {
    const content = (textToSend ?? input).trim();
    if (!content || sending) return;

    const userMsg: ChatMsg = { id: `u-${Date.now()}`, role: "user", content };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput("");
    setSending(true);

    try {
      const res = await fetch("/api/v1/transport/chatbot/message", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: content,
          history: nextHistory.slice(-8).map((m) => ({ role: m.role, content: m.content })),
        }),
      });
      const json = (await res.json()) as {
        reply?: string;
        mode?: "live_api" | "awaiting_api_key";
        warning?: string;
        error?: { message?: string };
      };
      if (res.ok && json.reply) {
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: "assistant",
            content: json.warning ? `${json.reply}\n\n⚠️ ${json.warning}` : json.reply!,
            mode: json.mode,
          },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: `e-${Date.now()}`,
            role: "assistant",
            content: json.error?.message || "Não foi possível processar sua mensagem agora.",
          },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        { id: `e-${Date.now()}`, role: "assistant", content: "Erro de conexão com o endpoint do Chatbot." },
      ]);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="fixed right-5 bottom-5 z-50">
      {open ? (
        <div className="flex h-[510px] w-[360px] max-w-[92vw] flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-2xl">
          {/* Header */}
          <div className="flex items-center justify-between bg-gradient-to-r from-navy-900 via-sky-900 to-brand-700 px-4 py-3 text-white">
            <div className="flex items-center gap-2.5">
              <span className="grid size-9 place-items-center rounded-xl bg-white/15">
                <Bot className="size-5" />
              </span>
              <div>
                <p className="font-display text-sm font-bold leading-tight">Assistente GW Transport</p>
                <p className="flex items-center gap-1.5 text-[10px] text-sky-100">
                  <span
                    className={`size-1.5 rounded-full ${state.chatbot.hasApiKey ? "bg-emerald-400" : "bg-amber-300"}`}
                  />
                  {state.chatbot.hasApiKey
                    ? `API Conectada (${state.chatbot.provider})`
                    : "Pronto para API Key · Modo Local"}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg p-1 text-white/80 hover:bg-white/15 hover:text-white"
              aria-label="Fechar chatbot"
            >
              <X className="size-4" />
            </button>
          </div>

          {/* Aviso de API Key para Admins */}
          {!state.chatbot.hasApiKey && user && (user.role === "SUPER_ADMIN" || user.role === "ADMIN_OPERADOR") && (
            <div className="flex items-center justify-between gap-2 border-b border-amber-500/20 bg-amber-50 px-3 py-2 text-[11px] text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
              <span className="flex items-center gap-1.5">
                <KeyRound className="size-3.5 shrink-0" /> Falta apenas inserir sua API Key
              </span>
              <Link
                href={to("/chatbot")}
                onClick={() => setOpen(false)}
                className="shrink-0 font-bold underline hover:opacity-80"
              >
                Configurar
              </Link>
            </div>
          )}

          {/* Mensagens */}
          <div className="flex-1 space-y-3 overflow-y-auto p-3.5 text-xs">
            {messages.map((m) => (
              <div key={m.id} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 leading-relaxed whitespace-pre-line ${
                    m.role === "user"
                      ? "rounded-br-sm bg-sky-600 text-white"
                      : "rounded-bl-sm border border-border bg-surface-alt text-ink"
                  }`}
                >
                  {m.content}
                </div>
              </div>
            ))}
            {sending && (
              <div className="flex justify-start">
                <div className="rounded-2xl border border-border bg-surface-alt px-3.5 py-2 text-ink-muted">
                  Consultando rotas e horários…
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Sugestões rápidas */}
          <div className="flex gap-1.5 overflow-x-auto border-t border-border bg-surface-alt/60 px-3 py-2">
            {QUICK_PROMPTS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => sendMessage(p)}
                className="shrink-0 rounded-full border border-border bg-surface px-2.5 py-1 text-[10px] font-medium text-ink-muted transition hover:border-sky-500 hover:text-sky-700 dark:hover:text-sky-300"
              >
                {p}
              </button>
            ))}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="flex items-center gap-2 border-t border-border bg-surface p-2.5"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Pergunte sobre horários, preços ou bilhete..."
              className="flex-1 rounded-xl border border-border bg-surface-alt px-3 py-2 text-xs text-ink placeholder:text-ink-faint focus:border-sky-600 focus:outline-hidden"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="grid size-9 place-items-center rounded-xl bg-sky-600 text-white transition hover:bg-sky-700 disabled:opacity-50"
              aria-label="Enviar mensagem"
            >
              <Send className="size-4" />
            </button>
          </form>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="group flex items-center gap-2.5 rounded-full bg-gradient-to-r from-navy-900 via-sky-700 to-brand-600 px-4 py-3 text-xs font-bold text-white shadow-xl transition hover:scale-105"
          aria-label="Abrir assistente de transporte"
        >
          <MessageCircle className="size-4.5" />
          <span className="hidden sm:inline">Chatbot GW Transport</span>
          <Sparkles className="size-3.5 text-amber-300" />
        </button>
      )}
    </div>
  );
}
