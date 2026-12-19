"use client";

import React, { createContext, useContext, useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  Bot,
  Send,
  Sparkles,
  X,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  RotateCcw,
  Copy,
  Check,
  ExternalLink,
  ChevronRight,
  Globe,
  Compass,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { detectFraud, mockOcr, summarize, translate } from "@/lib/ai";

export interface MessageAction {
  label: string;
  href?: string;
  prompt?: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  actions?: MessageAction[];
  timestamp?: string;
}

export interface ProductContextInfo {
  name: string;
  category: string;
  badge: string;
  description: string;
  suggestions: string[];
}

export const ROUTE_CATALOG: Record<string, ProductContextInfo> = {
  "/app/gw-transport": {
    name: "GW Transport",
    category: "Mobilidade & Logística",
    badge: "Rotas & Bilhetes",
    description: "Mobilidade urbana e marítima Bissau ↔ Bubaque e interior.",
    suggestions: [
      "Horários de barcos para Bubaque",
      "Rotas terrestres Bissau ↔ Gabú",
      "Consultar preços em FCFA",
      "Validação de bilhete com QR Code",
    ],
  },
  "/app/gw-justice": {
    name: "GW Justice",
    category: "Justiça & Notariado",
    badge: "Tribunais & Certidões",
    description: "Modernização judiciária, certidões online e peticionamento.",
    suggestions: [
      "Como emitir certidão de nascimento online?",
      "Consultar andamento de processo",
      "Peticionamento eletrônico para advogados",
      "Audiências telemáticas regionais",
    ],
  },
  "/app/gw-citizen": {
    name: "GW Citizen",
    category: "Cidadania & Identidade",
    badge: "Portal do Cidadão",
    description: "Serviços públicos digitais integrados para todo o cidadão.",
    suggestions: [
      "Como emitir Bilhete de Identidade?",
      "Solicitar atestado de residência digital",
      "Consultar certidões emitidas",
      "Agendamento biométrico regional",
    ],
  },
  "/app/gw-identity": {
    name: "GW Identity",
    category: "Identidade & Biometria",
    badge: "Validação Criptográfica",
    description: "Identidade digital soberana com biometria e assinatura digital.",
    suggestions: [
      "Validar documento com QR Code",
      "Segurança da biometria soberana",
      "Integração do NIF ao BI",
      "Auditoria de emissões",
    ],
  },
  "/app/gw-government": {
    name: "GW Government",
    category: "Governo Digital",
    badge: "Protocolo do Estado",
    description: "Protocolo Geral Eletrónico interministerial e arrecadação fiscal.",
    suggestions: [
      "Como tramitar no Protocolo Único?",
      "Resumo da arrecadação do Estado",
      "Consultar Diário da República digital",
      "Interligação ministerial sem papel",
    ],
  },
  "/app/gw-bank": {
    name: "GW Bank",
    category: "Inclusão Financeira",
    badge: "Banco Digital Soberano",
    description: "Contas digitais em FCFA com interoperabilidade Mobile Money.",
    suggestions: [
      "Como abrir conta digital em FCFA?",
      "Interoperabilidade Orange Money e MTN MoMo",
      "Taxas e limites de transferência",
      "Auditoria antifraude de transações",
    ],
  },
  "/app/gw-pay": {
    name: "GW Pay",
    category: "Pagamentos & FinTech",
    badge: "Gateway Nacional",
    description: "Gateway de pagamentos digitais e QR Code para comerciantes.",
    suggestions: [
      "Como receber pagamentos por QR Code?",
      "Taxas de processamento em FCFA",
      "Transferir saldo para Orange Money",
      "Histórico e conciliação de faturas",
    ],
  },
  "/app/gw-pos": {
    name: "GW POS",
    category: "Comércio & Retalho",
    badge: "Modo 100% Offline",
    description: "Ponto de venda com sincronização e emissão fiscal para mercados.",
    suggestions: [
      "Como funciona o modo offline no Mercado de Bandim?",
      "Emitir talão fiscal com QR Code",
      "Fecho de caixa do dia",
      "Sincronização de vendas pós-reconexão",
    ],
  },
  "/app/gw-business": {
    name: "GW Business",
    category: "Comercial & CRM",
    badge: "Pipeline B2B",
    description: "CRM, funil de vendas e contratos para empresas da Guiné-Bissau.",
    suggestions: [
      "Resuma os negócios ativos no pipeline",
      "Previsão de receitas em FCFA para o mês",
      "Cadastrar nova oportunidade com NIF",
      "Classificação automática de leads com IA",
    ],
  },
  "/app/gw-erp": {
    name: "GW ERP",
    category: "Gestão Empresarial",
    badge: "SYSCOHADA & Stocks",
    description: "Gestão completa de inventário, tesouraria e RH em conformidade.",
    suggestions: [
      "Consultar estoques críticos de mercadorias",
      "Fluxo de caixa e conformidade SYSCOHADA",
      "Folha de pagamento em FCFA",
      "Relatório fiscal consolidado",
    ],
  },
  "/app/gw-health": {
    name: "GW Health",
    category: "Saúde Digital",
    badge: "SIS-GB & Hospitais",
    description: "Prontuário eletrônico nacional e vigilância epidemiológica.",
    suggestions: [
      "Agendamento de consultas no Hospital Simão Mendes",
      "Vigilância epidemiológica regional",
      "Histórico de vacinação do cidadão",
      "Telemedicina e receituário eletrónico",
    ],
  },
  "/app/gw-school": {
    name: "GW School",
    category: "Educação Básica",
    badge: "Escolas & Merenda",
    description: "Matrículas, caderneta digital e gestão da merenda escolar.",
    suggestions: [
      "Controle de distribuição de merenda escolar",
      "Matrículas escolares digitais",
      "Frequência escolar e boletins",
      "Cardápio nutricional das escolas",
    ],
  },
  "/app/gw-campus": {
    name: "GW Campus",
    category: "Ensino Superior",
    badge: "Univ. Amílcar Cabral",
    description: "Gestão universitária, propinas digitais e diplomas com QR Code.",
    suggestions: [
      "Cursos e faculdades da Univ. Amílcar Cabral",
      "Pagamento de propinas via GW Pay",
      "Autenticação de diplomas digitais",
      "Inscrições para novos exames de acesso",
    ],
  },
  "/app/gw-climate": {
    name: "GW Climate",
    category: "Meio Ambiente & Clima",
    badge: "Satélite & Carbono",
    description: "Monitoramento dos parques nacionais, mangais e créditos verdes.",
    suggestions: [
      "Alertas de desmatamento e queimadas hoje",
      "Proteção dos parques de Cantanhez e Bijagós",
      "Cálculo de créditos de carbono azul",
      "Índices de qualidade do ar e chuvas",
    ],
  },
  "/app/gw-security": {
    name: "GW Security",
    category: "Cibersegurança",
    badge: "SOC Nacional",
    description: "Centro de operações de segurança e proteção de redes críticas.",
    suggestions: [
      "Incidentes de segurança detectados nas últimas 24h",
      "Status das regras do WAF Soberano",
      "Bloqueio de ataques DDoS internacionais",
      "Auditoria de conformidade e acessos",
    ],
  },
  "/app/gw-analytics": {
    name: "GW Analytics",
    category: "Inteligência de Dados",
    badge: "BI & Dashboards",
    description: "Dashboards analíticos e projeções macroeconômicas nacionais.",
    suggestions: [
      "Resuma os principais indicadores macroeconómicos",
      "Projeção de safra da castanha de caju",
      "Desempenho de arrecadação por região",
      "Exportar relatório executivo",
    ],
  },
  "/app/gw-open-data": {
    name: "GW Open Data",
    category: "Transparência Pública",
    badge: "Dados Abertos",
    description: "Portal de estatísticas abertas e indicadores do INE Guiné-Bissau.",
    suggestions: [
      "Consultar dados demográficos do INE",
      "Estatísticas da balança comercial",
      "APIs públicas disponíveis para desenvolvedores",
      "Metadados de transparência orçamentária",
    ],
  },
  "/transporte": {
    name: "GW Transport",
    category: "Solução de Transporte",
    badge: "Marítimo & Terrestre",
    description: "Conheça as linhas marítimas para Bijagós e frotas interurbanas.",
    suggestions: [
      "Quais os horários de barcos para Bubaque?",
      "Como adquirir passagens pelo telemóvel?",
      "Rotas para Bafatá e Gabú",
      "Quero agendar uma demonstração",
    ],
  },
  "/justica": {
    name: "GW Justice",
    category: "Solução Judiciária",
    badge: "Justiça Soberana",
    description: "Transformação dos tribunais e cartórios da Guiné-Bissau.",
    suggestions: [
      "Como funciona a emissão de certidões online?",
      "Quais as vantagens do peticionamento eletrónico?",
      "Integração com o Ministério da Justiça",
      "Agendar apresentação institucional",
    ],
  },
  "/governo-digital": {
    name: "Governo Digital",
    category: "Transformação do Estado",
    badge: "GOV.GW",
    description: "Modernização dos ministérios, protocolo único e arrecadação.",
    suggestions: [
      "O que é o Protocolo Geral Eletrónico?",
      "Como a plataforma elimina o papel no Estado?",
      "Integração com a Direção-Geral das Contribuições",
      "Solicitar proposta para órgão governamental",
    ],
  },
  "/banco-digital": {
    name: "Banco Digital & FinTech",
    category: "Inclusão Financeira",
    badge: "Moeda Soberana",
    description: "Acesso bancário universal, interoperabilidade e pagamentos móveis.",
    suggestions: [
      "Como integrar Orange Money e MTN MoMo?",
      "Como funcionam pagamentos por QR Code?",
      "Conformidade com as diretrizes do BCEAO",
      "Conhecer soluções para instituições financeiras",
    ],
  },
  "/educacao": {
    name: "Educação Soberana",
    category: "EdTech Nacional",
    badge: "Ensino & Futuro",
    description: "Conexão de escolas primárias, secundárias e universidades.",
    suggestions: [
      "Como o GW School monitora a merenda escolar?",
      "Matrícula digital em todo o território nacional",
      "Plataforma para a Universidade Amílcar Cabral",
      "Demonstração para escolas e faculdades",
    ],
  },
  "/saude": {
    name: "Saúde Digital",
    category: "HealthTech Guiné-Bissau",
    badge: "Hospitais & SIS-GB",
    description: "Prontuário único, telemedicina e controle de medicamentos.",
    suggestions: [
      "Como funciona o SIS-GB nos hospitais regionais?",
      "Redução de filas com agendamento online",
      "Monitoramento de surtos de malária",
      "Falar com especialista em saúde pública",
    ],
  },
  "/empresas": {
    name: "Soluções Empresariais",
    category: "B2B & PMEs",
    badge: "Comércio & Indústria",
    description: "Ferramentas para pequenas, médias e grandes empresas guineenses.",
    suggestions: [
      "Como o GW POS opera sem sinal de internet?",
      "Gestão comercial com NIF e emissão de fatura",
      "Planos e implantação para empresas",
      "Agendar consultoria técnica",
    ],
  },
  "/meio-ambiente": {
    name: "Clima & Biodiversidade",
    category: "Preservação Soberana",
    badge: "Mangais & Florestas",
    description: "Tecnologia de satélites para proteção dos ecossistemas guineenses.",
    suggestions: [
      "Como funciona a proteção dos Bijagós por satélite?",
      "Certificação de créditos de carbono verde e azul",
      "Monitoramento de desmatamento ilegal",
      "Parcerias para conservação ambiental",
    ],
  },
  "/produtos": {
    name: "Catálogo de Produtos GWDC",
    category: "Ecossistema Completo",
    badge: "18 Soluções Digitais",
    description: "Explore os 18 produtos que compõem a transformação soberana.",
    suggestions: [
      "Quais são os 18 produtos da GWDC?",
      "Qual produto atende meu ministério ou empresa?",
      "Como testar o ambiente de demonstração (MVPs)?",
      "Falar com equipe de parcerias",
    ],
  },
  "/mvps": {
    name: "Ambiente de Demonstração (MVPs)",
    category: "Demonstração Interativa",
    badge: "Simulador Operacional",
    description: "Teste na prática as telas, fluxos e operações de todos os produtos.",
    suggestions: [
      "Como navegar pelos 18 produtos no simulador?",
      "Testar caixa offline do GW POS",
      "Simular emissão de certidão no GW Justice",
      "Acessar pipeline do GW Business",
    ],
  },
  "/contato": {
    name: "Atendimento & Contato Comercial",
    category: "Suporte e Negócios",
    badge: "Atendimento Direto",
    description: "Canais oficiais de comunicação com a equipa da GWDC em Bissau.",
    suggestions: [
      "Qual o endereço e telefone da GWDC em Bissau?",
      "Como agendar uma demonstração técnica?",
      "Quero propor uma parceria institucional",
      "Falar com atendimento em Crioulo",
    ],
  },
  "/login": {
    name: "Acesso à Plataforma GWDC",
    category: "Autenticação Segura",
    badge: "Acesso Soberano",
    description: "Login corporativo e governamental protegido com criptografia.",
    suggestions: [
      "Como solicitar credenciais de acesso?",
      "Esqueci minha senha de acesso institucional",
      "Autenticação de dois fatores e biometria",
      "Falar com o suporte técnico",
    ],
  },
};

const DEFAULT_CONTEXT: ProductContextInfo = {
  name: "GW Digital Company",
  category: "Plataforma Central",
  badge: "IA Soberana v2.4",
  description: "Assistente de inteligência artificial para todas as páginas e produtos da GWDC.",
  suggestions: [
    "Apresentar as soluções da GW Digital Company",
    "Quais serviços de transporte estão disponíveis?",
    "Como emitir certidão de nascimento online?",
    "Kuma ku bu sta? (Falar em Crioulo)",
  ],
};

function resolveContext(pathname: string, overrideName?: string): ProductContextInfo {
  if (overrideName) {
    const found = Object.values(ROUTE_CATALOG).find(
      (p) => p.name.toLowerCase() === overrideName.toLowerCase()
    );
    if (found) return found;
    return {
      name: overrideName,
      category: "Módulo Operacional",
      badge: "Soberano",
      description: `Operando no contexto de ${overrideName}.`,
      suggestions: [
        `Resuma os dados do painel de ${overrideName}`,
        "Traduza para Crioulo da Guiné-Bissau",
        "Analise risco e integridade de operações",
        "Digitalize um documento (OCR)",
      ],
    };
  }

  for (const [route, info] of Object.entries(ROUTE_CATALOG)) {
    if (pathname === route || pathname.startsWith(route + "/")) {
      return info;
    }
  }

  return DEFAULT_CONTEXT;
}

/** Fallback local caso a API esteja indisponível */
function localReply(input: string, productName: string): string {
  const text = input.toLowerCase();

  if (text.includes("resum") || text.includes("sumar") || text.includes("kpi")) {
    return summarize(
      `O painel de ${productName} registra crescimento consistente e alto índice de prontidão digital em 2026. Todas as operações estão auditadas em FCFA com integração a mobile money nacional e suporte operacional offline. Recomenda-se expandir os pontos de validação para as regiões de Bafatá e Gabú.`
    );
  }
  if (text.includes("kuma") || text.includes("bu sta") || text.includes("crioulo") || text.includes("kriolu") || text.includes("traduz")) {
    const sample = translate("Bem-vindo à plataforma digital da Guiné-Bissau", "crioulo");
    return `Kuma ku bu sta! N sta diritu! 🇬🇼 Tradução de exemplo: "${sample}". Sou o assistente da GWDC e falo Português e Crioulo da Guiné-Bissau. Como posso ajudar nas operações de ${productName}?`;
  }
  if (text.includes("fraude") || text.includes("risco") || text.includes("transa")) {
    const { risk, score, reasons } = detectFraud(2800000, new Date().getHours(), true, 4);
    return `Avaliação Antifraude (IA Soberana):\n• Nível de Risco: ${risk} (Score ${score}/100)\n• Motivos: ${reasons.join("; ")}\n• Ação Sugerida: Exigir validação biométrica via GW Identity.`;
  }
  if (text.includes("ocr") || text.includes("document") || text.includes("digitaliz")) {
    const ocr = mockOcr("certidao-nascimento-bissau.jpg");
    return `OCR concluído com ${ocr.confidence}% de acurácia:\n${ocr.text}\nCampos: ${Object.entries(ocr.fields)
      .map(([k, v]) => `${k}: ${v}`)
      .join(" · ")}`;
  }
  if (text.includes("transporte") || text.includes("barco") || text.includes("bubaque")) {
    return `GW Transport: Linhas regulares Bissau ↔ Bubaque (7.500 FCFA) às quartas, sextas e domingos. Travessia para Bolama diária (4.500 FCFA). Bilhetes integrados com QR Code.`;
  }
  if (text.includes("justica") || text.includes("certid") || text.includes("processo")) {
    return `GW Justice: Emissão instantânea de Certidões de Nascimento e Registo Criminal com assinatura digital do Estado e peticionamento eletrônico sem deslocamento físico.`;
  }
  return `Compreendido! No contexto de ${productName}, posso resumir relatórios, consultar rotas e certidões, realizar auditoria antifraude, extrair dados com OCR e traduzir para Crioulo da Guiné-Bissau. Como posso ajudar?`;
}

// Contexto do Chatbot
interface AiChatContextType {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  overrideName: string | null;
  setOverrideName: (name: string | null) => void;
  openWithPrompt: (prompt: string) => void;
}

const AiChatContext = createContext<AiChatContextType | null>(null);

export function AiAssistantProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [overrideName, setOverrideName] = useState<string | null>(null);
  const [initialPrompt, setInitialPrompt] = useState<string | null>(null);

  const openWithPrompt = (prompt: string) => {
    setInitialPrompt(prompt);
    setIsOpen(true);
  };

  return (
    <AiChatContext.Provider
      value={{
        isOpen,
        setIsOpen,
        overrideName,
        setOverrideName,
        openWithPrompt,
      }}
    >
      {children}
      <AiAssistantChatWidget
        isOpen={isOpen}
        setIsOpen={setIsOpen}
        overrideName={overrideName}
        initialPrompt={initialPrompt}
        clearInitialPrompt={() => setInitialPrompt(null)}
      />
    </AiChatContext.Provider>
  );
}

/**
 * Componente legado ou auxiliar para compatibilidade com layouts específicos.
 * Quando o AiAssistantProvider estiver presente na raiz, este componente apenas
 * sincroniza o productName ativo com o assistente global. Se montado sozinho, renderiza o widget.
 */
export function AiAssistant({ productName }: { productName?: string }) {
  const ctx = useContext(AiChatContext);

  useEffect(() => {
    if (ctx && productName) {
      ctx.setOverrideName(productName);
      return () => {
        ctx.setOverrideName(null);
      };
    }
  }, [ctx, productName]);

  // Se o contexto global estiver ativo, ele não duplica o botão na tela
  if (ctx) {
    return null;
  }

  // Fallback se usado isoladamente sem o provider global
  return <StandaloneAiAssistant productName={productName} />;
}

function StandaloneAiAssistant({ productName }: { productName?: string }) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <AiAssistantChatWidget
      isOpen={isOpen}
      setIsOpen={setIsOpen}
      overrideName={productName ?? null}
    />
  );
}

/**
 * Widget conversacional flutuante completo de alta fidelidade
 */
function AiAssistantChatWidget({
  isOpen,
  setIsOpen,
  overrideName,
  initialPrompt,
  clearInitialPrompt,
}: {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  overrideName: string | null;
  initialPrompt?: string | null;
  clearInitialPrompt?: () => void;
}) {
  const pathname = usePathname() || "/";
  const router = useRouter();
  const [, startTransition] = useTransition();

  const activeContext = resolveContext(pathname, overrideName ?? undefined);

  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: "welcome-1",
      role: "assistant",
      content: `Olá! Sou a **IA Central da GW Digital Company**, operando no contexto de **${activeContext.name}**.\n\nPosso detalhar qualquer funcionalidade deste módulo, consultar rotas e certidões, auditar transações antifraude ou conversar em **Crioulo da Guiné-Bissau**.\n\nComo posso apoiar suas atividades hoje?`,
      timestamp: "Agora",
    },
  ]);

  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-scroll ao receber novas mensagens
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, thinking]);

  // Foco no input ao abrir
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 150);
    }
  }, [isOpen]);

  // Leitura em voz alta via Web Speech API
  const speak = (text: string) => {
    if (!soundEnabled || typeof window === "undefined" || !("speechSynthesis" in window)) return;
    try {
      window.speechSynthesis.cancel();
      const clean = text.replace(/[*_#•`]/g, " ");
      const utterance = new SpeechSynthesisUtterance(clean);
      utterance.lang = "pt-PT";
      utterance.rate = 1.05;
      window.speechSynthesis.speak(utterance);
    } catch {
      // Ignora erro de síntese de voz
    }
  };

  const copyToClipboard = (text: string, id: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  const sendMessage = async (rawText?: string) => {
    const text = (rawText ?? input).trim();
    if (!text) return;

    const userMsg: ChatMessage = {
      id: "msg-" + Date.now(),
      role: "user",
      content: text,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setThinking(true);

    try {
      const res = await fetch("/api/v1/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          productName: activeContext.name,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const assistantText = data?.data?.reply || data?.reply || localReply(text, activeContext.name);
        const actions = data?.data?.suggestedActions || data?.suggestedActions || [];

        const assistantMsg: ChatMessage = {
          id: "reply-" + Date.now(),
          role: "assistant",
          content: assistantText,
          actions: actions.length > 0 ? actions : undefined,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        };

        setMessages((prev) => [...prev, assistantMsg]);
        speak(assistantText);
      } else {
        const fallbackText = localReply(text, activeContext.name);
        const assistantMsg: ChatMessage = {
          id: "reply-" + Date.now(),
          role: "assistant",
          content: fallbackText,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        };
        setMessages((prev) => [...prev, assistantMsg]);
        speak(fallbackText);
      }
    } catch {
      const fallbackText = localReply(text, activeContext.name);
      const assistantMsg: ChatMessage = {
        id: "reply-" + Date.now(),
        role: "assistant",
        content: fallbackText,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      setMessages((prev) => [...prev, assistantMsg]);
      speak(fallbackText);
    } finally {
      setThinking(false);
    }
  };

  // Se foi acionado com prompt inicial
  useEffect(() => {
    if (initialPrompt && isOpen) {
      sendMessage(initialPrompt);
      clearInitialPrompt?.();
    }
  }, [initialPrompt, isOpen]);

  const clearChat = () => {
    setMessages([
      {
        id: "welcome-" + Date.now(),
        role: "assistant",
        content: `Histórico limpo com sucesso.\n\nComo posso apoiar você agora no contexto de **${activeContext.name}**?`,
        timestamp: "Agora",
      },
    ]);
  };

  return (
    <>
      {/* Botão Flutuante com indicador de pulso e badge */}
      <div className="fixed right-5 bottom-5 z-50 flex items-center gap-3 select-none">
        {!isOpen && (
          <div
            onClick={() => setIsOpen(true)}
            className="hidden sm:flex items-center gap-2 cursor-pointer rounded-full border border-border-strong bg-surface/90 backdrop-blur-md px-3.5 py-1.5 shadow-xl transition-all hover:scale-105 hover:border-brand-500 hover:shadow-brand-500/20"
          >
            <span className="relative flex size-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
            </span>
            <span className="text-xs font-semibold text-ink">IA GWDC</span>
            <span className="rounded-full bg-surface-strong px-2 py-0.5 text-[10px] font-medium text-ink-muted">
              {activeContext.name}
            </span>
          </div>
        )}

        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          aria-label={isOpen ? "Fechar assistente de IA" : "Abrir assistente de IA da GWDC"}
          className={cn(
            "relative group grid size-14 place-items-center rounded-full shadow-2xl transition-all duration-300 focus:outline-none focus-visible:ring-4 focus-visible:ring-brand-400",
            isOpen
              ? "bg-surface-strong text-ink hover:bg-surface border border-border"
              : "bg-gradient-to-tr from-brand-700 via-brand-600 to-indigo-600 text-white hover:scale-105 hover:shadow-brand-500/40"
          )}
        >
          {isOpen ? (
            <X className="size-6 transition-transform duration-200 group-hover:rotate-90" />
          ) : (
            <>
              <span className="absolute -top-1 -right-1 flex size-3.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75" />
                <span className="relative inline-flex size-3.5 rounded-full bg-amber-500 border-2 border-surface" />
              </span>
              <Bot className="size-7 transition-transform group-hover:scale-110" />
            </>
          )}
        </button>
      </div>

      {/* Janela do Chatbot */}
      {isOpen && (
        <aside
          role="dialog"
          aria-label={`Assistente Virtual GWDC - ${activeContext.name}`}
          className={cn(
            "fixed right-5 bottom-22 z-50 flex flex-col overflow-hidden rounded-2xl border border-border bg-surface/95 backdrop-blur-xl shadow-2xl transition-all duration-300 animate-in fade-in zoom-in-95",
            isExpanded
              ? "w-[min(94vw,560px)] h-[min(88vh,720px)]"
              : "w-[min(94vw,400px)] h-[min(80vh,580px)]"
          )}
        >
          {/* Header */}
          <div className="relative flex items-center justify-between border-b border-border bg-gradient-to-r from-slate-900 via-brand-950 to-brand-900 px-4 py-3 text-white">
            <div className="flex items-center gap-3 min-w-0">
              <div className="relative grid size-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-indigo-600 shadow-md">
                <Sparkles className="size-5 text-amber-300" aria-hidden="true" />
                <span className="absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full bg-emerald-400 ring-2 ring-slate-900" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-bold tracking-tight text-white truncate">
                    Assistente GWDC IA
                  </p>
                  <span className="inline-flex items-center rounded-full bg-brand-500/20 border border-brand-400/30 px-1.5 py-0.2 text-[10px] font-medium text-brand-200 shrink-0">
                    Soberana v2.4
                  </span>
                </div>
                <p className="text-[11px] text-slate-300 truncate">
                  Contexto: <strong className="text-white">{activeContext.name}</strong> · {activeContext.badge}
                </p>
              </div>
            </div>

            {/* Controles do Header */}
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setSoundEnabled(!soundEnabled)}
                title={soundEnabled ? "Desativar voz" : "Ativar leitura de voz"}
                aria-label={soundEnabled ? "Desativar voz" : "Ativar voz"}
                className={cn(
                  "grid size-8 place-items-center rounded-lg text-slate-300 transition-colors hover:bg-white/10 hover:text-white",
                  soundEnabled && "text-amber-300 bg-white/15"
                )}
              >
                {soundEnabled ? <Volume2 className="size-4" /> : <VolumeX className="size-4" />}
              </button>
              <button
                type="button"
                onClick={clearChat}
                title="Limpar conversa"
                aria-label="Limpar histórico da conversa"
                className="grid size-8 place-items-center rounded-lg text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
              >
                <RotateCcw className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsExpanded(!isExpanded)}
                title={isExpanded ? "Reduzir janela" : "Expandir janela"}
                aria-label={isExpanded ? "Reduzir janela" : "Expandir janela"}
                className="hidden sm:grid size-8 place-items-center rounded-lg text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
              >
                {isExpanded ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Fechar chat"
                aria-label="Fechar janela do assistente"
                className="grid size-8 place-items-center rounded-lg text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
              >
                <X className="size-4" />
              </button>
            </div>
          </div>

          {/* Sub-barra de Contexto com rota ativa */}
          <div className="flex items-center justify-between border-b border-border bg-surface-strong/60 px-3.5 py-1.5 text-[11px] text-ink-muted">
            <span className="flex items-center gap-1.5 truncate">
              <Compass className="size-3.5 text-brand-600 shrink-0" />
              <span className="truncate">{activeContext.category}</span>
            </span>
            <span className="flex items-center gap-1 shrink-0 font-mono text-[10px] bg-surface px-1.5 py-0.5 rounded border border-border">
              <Globe className="size-3 text-emerald-600" />
              PT · Crioulo 🇬🇼
            </span>
          </div>

          {/* Lista de Mensagens */}
          <div
            ref={listRef}
            className="flex-1 space-y-3.5 overflow-y-auto p-4 scroll-smooth"
            aria-live="polite"
          >
            {messages.map((m) => (
              <div
                key={m.id}
                className={cn("flex flex-col group", m.role === "user" ? "items-end" : "items-start")}
              >
                <div
                  className={cn(
                    "relative max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm",
                    m.role === "user"
                      ? "rounded-br-sm bg-gradient-to-br from-brand-600 to-brand-700 text-white"
                      : "rounded-bl-sm border border-border bg-surface-strong text-ink"
                  )}
                >
                  <div className="whitespace-pre-line break-words">{formatMessageContent(m.content)}</div>

                  {/* Ações sugeridas embutidas */}
                  {m.actions && m.actions.length > 0 && (
                    <div className="mt-3 pt-2.5 border-t border-border/60 flex flex-wrap gap-1.5">
                      {m.actions.map((act, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            if (act.href) {
                              startTransition(() => {
                                router.push(act.href!);
                              });
                            } else if (act.prompt) {
                              sendMessage(act.prompt);
                            }
                          }}
                          className="inline-flex items-center gap-1 rounded-full border border-brand-500/30 bg-brand-500/10 px-2.5 py-1 text-xs font-medium text-brand-700 dark:text-brand-300 transition-colors hover:bg-brand-500 hover:text-white"
                        >
                          <span>{act.label}</span>
                          {act.href ? <ExternalLink className="size-3" /> : <ChevronRight className="size-3" />}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Rodapé da Mensagem (Copiar / Hora) */}
                  <div
                    className={cn(
                      "mt-1.5 flex items-center justify-between text-[10px] opacity-70",
                      m.role === "user" ? "text-white/80" : "text-ink-muted"
                    )}
                  >
                    <span>{m.timestamp || ""}</span>
                    {m.role === "assistant" && (
                      <button
                        type="button"
                        onClick={() => copyToClipboard(m.content, m.id)}
                        className="ml-2 inline-flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity hover:underline"
                        title="Copiar mensagem"
                      >
                        {copiedId === m.id ? (
                          <>
                            <Check className="size-3 text-emerald-600" />
                            <span>Copiado</span>
                          </>
                        ) : (
                          <>
                            <Copy className="size-3" />
                            <span>Copiar</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}

            {/* Indicador de Digitação */}
            {thinking && (
              <div className="flex items-center gap-2 text-ink-muted">
                <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-sm border border-border bg-surface-strong px-4 py-2.5">
                  <span className="size-2 animate-bounce rounded-full bg-brand-500 [animation-delay:0ms]" />
                  <span className="size-2 animate-bounce rounded-full bg-brand-500 [animation-delay:150ms]" />
                  <span className="size-2 animate-bounce rounded-full bg-brand-500 [animation-delay:300ms]" />
                  <span className="ml-2 text-xs font-medium">Processando com IA...</span>
                </div>
              </div>
            )}
          </div>

          {/* Sugestões Rápidas Contextuais */}
          <div className="border-t border-border bg-surface-strong/40 px-3 py-2">
            <p className="mb-1.5 text-[10px] font-semibold text-ink-muted uppercase tracking-wider">
              Perguntas Frequentes · {activeContext.name}:
            </p>
            <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
              {activeContext.suggestions.map((s, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => sendMessage(s)}
                  disabled={thinking}
                  className="shrink-0 cursor-pointer rounded-full border border-border-strong bg-surface px-2.5 py-1 text-[11px] text-ink-muted transition-all hover:border-brand-500 hover:text-brand-600 hover:shadow-xs disabled:opacity-50"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* Formulário de Envio */}
          <form
            className="flex items-center gap-2 border-t border-border bg-surface p-3"
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
          >
            <Input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={`Pergunte à IA sobre ${activeContext.name} ou digite em Crioulo...`}
              aria-label="Mensagem para a IA"
              disabled={thinking}
              className="h-10 text-sm bg-surface-strong/50"
            />
            <Button
              type="submit"
              size="icon"
              disabled={!input.trim() || thinking}
              aria-label="Enviar mensagem"
              className="size-10 shrink-0 bg-brand-600 hover:bg-brand-700 text-white"
            >
              <Send className="size-4" />
            </Button>
          </form>
        </aside>
      )}
    </>
  );
}

/** Formatador simples de texto para markdown leve (negrito, marcadores) */
function formatMessageContent(content: string) {
  const lines = content.split("\n");
  return lines.map((line, lineIdx) => {
    // Processa **negrito**
    const parts = line.split(/(\*\*.*?\*\*)/g);
    const formattedLine = parts.map((part, partIdx) => {
      if (part.startsWith("**") && part.endsWith("**")) {
        return (
          <strong key={partIdx} className="font-semibold text-ink">
            {part.slice(2, -2)}
          </strong>
        );
      }
      return part;
    });

    return (
      <span key={lineIdx} className="block min-h-[1.25rem]">
        {formattedLine}
      </span>
    );
  });
}
