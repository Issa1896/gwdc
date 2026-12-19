"use client";

import { useEffect, useState } from "react";
import {
  Bot,
  CheckCircle2,
  KeyRound,
  MessageSquare,
  Save,
  Send,
  Sparkles,
  Trash2,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { useTransport } from "@/lib/transport-store";
import type { ChatbotProvider } from "@/data/transport/types";

const PROVIDER_DEFAULTS: Record<ChatbotProvider, { endpoint: string; model: string; label: string }> = {
  openai: {
    label: "OpenAI / Compatível (Groq, DeepSeek, OpenRouter)",
    endpoint: "https://api.openai.com/v1/chat/completions",
    model: "gpt-4o-mini",
  },
  gemini: {
    label: "Google Gemini API",
    endpoint: "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent",
    model: "gemini-2.0-flash",
  },
  anthropic: {
    label: "Anthropic Claude API",
    endpoint: "https://api.anthropic.com/v1/messages",
    model: "claude-3-5-haiku-latest",
  },
  custom_webhook: {
    label: "Webhook Próprio / Evolution API / n8n / WhatsApp Bot",
    endpoint: "https://seu-servidor-chatbot.com/api/chat",
    model: "custom-agent",
  },
};

export default function ChatbotConfigPage() {
  const { state, user, salvarChatbotConfig } = useTransport();
  const cfg = state.chatbot;

  const [enabled, setEnabled] = useState(cfg.enabled);
  const [provider, setProvider] = useState<ChatbotProvider>(cfg.provider);
  const [endpointUrl, setEndpointUrl] = useState(cfg.endpointUrl);
  const [model, setModel] = useState(cfg.model);
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [whatsappEnabled, setWhatsappEnabled] = useState(cfg.whatsappEnabled);
  const [whatsappNumber, setWhatsappNumber] = useState(cfg.whatsappNumber);
  const [webWidgetEnabled, setWebWidgetEnabled] = useState(cfg.webWidgetEnabled);
  const [welcomeMessage, setWelcomeMessage] = useState(cfg.welcomeMessage);
  const [systemPrompt, setSystemPrompt] = useState(cfg.systemPrompt);
  const [temperature, setTemperature] = useState(cfg.temperature);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ tone: "success" | "danger"; msg: string } | null>(null);

  // Playground de teste
  const [testInput, setTestInput] = useState("Quais os horários e preços dos barcos para Bubaque?");
  const [testReply, setTestReply] = useState<string | null>(null);
  const [testMode, setTestMode] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    setEnabled(cfg.enabled);
    setProvider(cfg.provider);
    setEndpointUrl(cfg.endpointUrl);
    setModel(cfg.model);
    setWhatsappEnabled(cfg.whatsappEnabled);
    setWhatsappNumber(cfg.whatsappNumber);
    setWebWidgetEnabled(cfg.webWidgetEnabled);
    setWelcomeMessage(cfg.welcomeMessage);
    setSystemPrompt(cfg.systemPrompt);
    setTemperature(cfg.temperature);
  }, [cfg]);

  const isAdmin = user?.role === "SUPER_ADMIN" || user?.role === "ADMIN_OPERADOR";

  function handleProviderChange(next: ChatbotProvider) {
    setProvider(next);
    setEndpointUrl(PROVIDER_DEFAULTS[next].endpoint);
    setModel(PROVIDER_DEFAULTS[next].model);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    const res = await salvarChatbotConfig({
      enabled,
      provider,
      endpointUrl,
      model,
      apiKey: apiKeyInput.trim() || undefined,
      whatsappEnabled,
      whatsappNumber,
      webWidgetEnabled,
      welcomeMessage,
      systemPrompt,
      temperature,
    });
    setSaving(false);
    if (!res.ok) {
      setNotice({ tone: "danger", msg: res.error });
      return;
    }
    setApiKeyInput("");
    setNotice({
      tone: "success",
      msg: res.config.hasApiKey
        ? "Configuração salva! Sua API de Chatbot está conectada e pronta para atender passageiros."
        : "Configurações salvas! O sistema permanece pronto aguardando apenas a inserção da API Key.",
    });
  }

  async function handleClearKey() {
    setSaving(true);
    const res = await salvarChatbotConfig({ clearApiKey: true });
    setSaving(false);
    if (res.ok) {
      setNotice({ tone: "success", msg: "API Key removida. O chatbot voltou ao modo local de demonstração." });
    }
  }

  async function handleTestChatbot(e: React.FormEvent) {
    e.preventDefault();
    if (!testInput.trim()) return;
    setTesting(true);
    try {
      const res = await fetch("/api/v1/transport/chatbot/message", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: testInput }),
      });
      const json = (await res.json()) as {
        success: boolean;
        data?: { reply: string; mode: string; warning?: string };
      };
      if (json.success && json.data) {
        setTestReply(json.data.warning ? `${json.data.reply}\n\n⚠️ ${json.data.warning}` : json.data.reply);
        setTestMode(json.data.mode);
      }
    } finally {
      setTesting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="font-display text-xl font-bold text-ink sm:text-2xl">
              Central de Integração — API de Chatbot
            </h2>
            <Badge tone={cfg.hasApiKey ? "success" : "warning"} className="text-[10px] uppercase">
              {cfg.hasApiKey ? "API Conectada (LIVE)" : "Pronto — Aguardando API Key"}
            </Badge>
          </div>
          <p className="text-xs text-ink-muted sm:text-sm">
            Toda a arquitetura, contexto em tempo real de rotas/bilhetes e widget já estão prontos. Basta plugar a API
            Key do seu provedor ou variável de ambiente <code className="font-mono">TRANSPORT_CHATBOT_API_KEY</code>.
          </p>
        </div>
      </div>

      {notice && (
        <Alert tone={notice.tone} title={notice.tone === "success" ? "Atualizado" : "Erro"}>
          {notice.msg}
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Formulário de Configuração da API */}
        <Card className="p-6 lg:col-span-7">
          <form onSubmit={handleSave} className="space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <KeyRound className="size-4.5 text-sky-600" />
                <h3 className="font-display text-base font-bold text-ink">Credenciais & Provedor do Chatbot</h3>
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold text-ink">
                <input
                  type="checkbox"
                  checked={enabled}
                  disabled={!isAdmin}
                  onChange={(e) => setEnabled(e.target.checked)}
                />
                Chatbot Ativo
              </label>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink">Provedor de IA / Webhook</label>
              <select
                value={provider}
                disabled={!isAdmin}
                onChange={(e) => handleProviderChange(e.target.value as ChatbotProvider)}
                className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink"
              >
                {(Object.keys(PROVIDER_DEFAULTS) as ChatbotProvider[]).map((k) => (
                  <option key={k} value={k}>
                    {PROVIDER_DEFAULTS[k].label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-ink">Endpoint da API</label>
                <input
                  type="url"
                  disabled={!isAdmin}
                  value={endpointUrl}
                  onChange={(e) => setEndpointUrl(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 font-mono text-xs text-ink"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink">Modelo</label>
                <input
                  type="text"
                  disabled={!isAdmin}
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 font-mono text-xs text-ink"
                />
              </div>
            </div>

            <div className="rounded-xl border border-sky-500/30 bg-sky-50/50 p-4 dark:bg-sky-950/25">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold text-ink">
                  API Key do Chatbot {cfg.hasApiKey ? `(Atual: ${cfg.apiKeyMasked})` : "(Ainda não inserida)"}
                </label>
                {cfg.hasApiKey && isAdmin && (
                  <button
                    type="button"
                    onClick={handleClearKey}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-danger hover:underline"
                  >
                    <Trash2 className="size-3" /> Remover chave
                  </button>
                )}
              </div>
              <input
                type="password"
                disabled={!isAdmin}
                placeholder="Cole aqui sua API Key (ex: sk-..., AIza..., sk-ant-...)"
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
                className="mt-2 w-full rounded-lg border border-border bg-surface px-3 py-2 font-mono text-xs text-ink"
              />
              <p className="mt-1.5 text-[11px] text-ink-muted">
                Também pode ser definida no servidor via variável de ambiente{" "}
                <code className="font-mono font-semibold text-ink">TRANSPORT_CHATBOT_API_KEY</code>.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="flex items-center gap-2 rounded-lg border border-border bg-surface-alt p-3 text-xs font-medium text-ink">
                <input
                  type="checkbox"
                  disabled={!isAdmin}
                  checked={webWidgetEnabled}
                  onChange={(e) => setWebWidgetEnabled(e.target.checked)}
                />
                Exibir Widget Web em todo o portal
              </label>

              <label className="flex items-center gap-2 rounded-lg border border-border bg-surface-alt p-3 text-xs font-medium text-ink">
                <input
                  type="checkbox"
                  disabled={!isAdmin}
                  checked={whatsappEnabled}
                  onChange={(e) => setWhatsappEnabled(e.target.checked)}
                />
                Habilitar Canal WhatsApp Business
              </label>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-ink">Número WhatsApp Oficial</label>
                <input
                  type="text"
                  disabled={!isAdmin}
                  value={whatsappNumber}
                  onChange={(e) => setWhatsappNumber(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink">Temperatura ({temperature})</label>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.1}
                  disabled={!isAdmin}
                  value={temperature}
                  onChange={(e) => setTemperature(Number(e.target.value))}
                  className="mt-2 w-full"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink">Mensagem de Boas-Vindas</label>
              <textarea
                rows={2}
                disabled={!isAdmin}
                value={welcomeMessage}
                onChange={(e) => setWelcomeMessage(e.target.value)}
                className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink">
                System Prompt (o sistema injeta rotas, tarifas e horários ao vivo automaticamente)
              </label>
              <textarea
                rows={5}
                disabled={!isAdmin}
                value={systemPrompt}
                onChange={(e) => setSystemPrompt(e.target.value)}
                className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 font-mono text-[11px] text-ink"
              />
            </div>

            {isAdmin && (
              <div className="flex justify-end pt-2">
                <Button type="submit" loading={saving} className="bg-sky-600 hover:bg-sky-700">
                  <Save className="size-4" /> Salvar Configuração da API
                </Button>
              </div>
            )}
          </form>
        </Card>

        {/* Playground ao Vivo + Documentação do Endpoint */}
        <div className="space-y-4 lg:col-span-5">
          <Card className="space-y-4 p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bot className="size-5 text-sky-600" />
                <h3 className="font-display text-base font-bold text-ink">Playground de Teste ao Vivo</h3>
              </div>
              <Sparkles className="size-4 text-amber-500" />
            </div>

            <form onSubmit={handleTestChatbot} className="space-y-3">
              <textarea
                rows={3}
                value={testInput}
                onChange={(e) => setTestInput(e.target.value)}
                placeholder="Digite uma pergunta de passageiro..."
                className="w-full rounded-xl border border-border bg-surface-alt p-3 text-xs text-ink"
              />
              <Button type="submit" loading={testing} className="w-full bg-navy-900 text-white hover:bg-navy-800">
                <Send className="size-3.5" /> Testar Endpoint /api/v1/transport/chatbot/message
              </Button>
            </form>

            {testReply && (
              <div className="space-y-2 rounded-xl border border-border bg-surface-alt p-4 text-xs">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1 font-bold text-ink">
                    <MessageSquare className="size-3.5 text-sky-600" /> Resposta do Chatbot
                  </span>
                  <Badge tone={testMode === "live_api" ? "success" : "warning"} className="text-[9px] uppercase">
                    {testMode === "live_api" ? "API REAL" : "MODO LOCAL"}
                  </Badge>
                </div>
                <p className="leading-relaxed whitespace-pre-line text-ink-muted">{testReply}</p>
              </div>
            )}
          </Card>

          <Card className="space-y-3 p-5">
            <h4 className="font-display text-sm font-bold text-ink">Pronto para Plug-and-Play</h4>
            <ul className="space-y-2 text-xs text-ink-muted">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-emerald-600" />
                <span>
                  Endpoint pronto: <code className="font-mono text-ink">POST /api/v1/transport/chatbot/message</code>
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-emerald-600" />
                <span>Injeção automática de rotas, tarifas FCFA, horários, frota GPS e alertas de maré em tempo real.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-emerald-600" />
                <span>Suporte nativo a OpenAI, Google Gemini, Anthropic Claude ou Webhook próprio (WhatsApp/n8n).</span>
              </li>
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
