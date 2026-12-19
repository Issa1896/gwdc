"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bot,
  Bus,
  Compass,
  ExternalLink,
  Globe,
  LayoutDashboard,
  LogOut,
  Map as MapIcon,
  Menu,
  Moon,
  Route,
  ShieldCheck,
  Ship,
  Sun,
  Ticket,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/progress";
import { useTheme } from "@/components/theme-provider";
import { useTransport } from "@/lib/transport-store";
import { TRANSPORT_SUBDOMAIN_URL, useTransportPath } from "@/lib/transport/subdomain";
import type { TransportRole } from "@/data/transport/types";
import { cn } from "@/lib/utils";

interface NavItem {
  subpath: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  exact?: boolean;
  badge?: string;
  roles?: TransportRole[];
}

const ROLE_LABELS: Record<TransportRole, string> = {
  SUPER_ADMIN: "Super Admin",
  ADMIN_OPERADOR: "Operador Admin",
  FISCAL_EMBARQUE: "Fiscal Embarque",
  MOTORISTA: "Motorista / Capitão",
  PASSAGEIRO: "Passageiro",
};

const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: "Operação & Mobilidade",
    items: [
      { subpath: "/", label: "Painel Geral", icon: LayoutDashboard, exact: true },
      { subpath: "/bilhetes", label: "Bilhetes & QR Code", icon: Ticket },
      { subpath: "/rotas", label: "Rotas & Tarifas", icon: MapIcon },
      { subpath: "/frota", label: "Frotas & GPS", icon: Route },
      {
        subpath: "/motoristas",
        label: "Motoristas & Capitães",
        icon: Users,
        roles: ["SUPER_ADMIN", "ADMIN_OPERADOR", "FISCAL_EMBARQUE"],
      },
    ],
  },
  {
    label: "Gestão & Automação",
    items: [
      {
        subpath: "/financeiro",
        label: "Financeiro & Relatórios",
        icon: Wallet,
        roles: ["SUPER_ADMIN", "ADMIN_OPERADOR"],
      },
      {
        subpath: "/admin",
        label: "Administração & Usuários",
        icon: ShieldCheck,
        roles: ["SUPER_ADMIN", "ADMIN_OPERADOR"],
      },
      {
        subpath: "/chatbot",
        label: "API de Chatbot",
        icon: Bot,
        badge: "API",
      },
    ],
  },
];

function isPublicTransportRoute(cleanPath: string): boolean {
  return (
    cleanPath === "/login" ||
    cleanPath.startsWith("/login/") ||
    cleanPath === "/cadastro" ||
    cleanPath.startsWith("/cadastro/")
  );
}

function NavMenu({
  role,
  chatbotActive,
  onNavigate,
}: {
  role?: TransportRole;
  chatbotActive: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const { to, stripPrefix } = useTransportPath();
  const current = stripPrefix(pathname);

  return (
    <nav className="flex-1 space-y-5 overflow-y-auto p-3" aria-label="Menu do GW Transport">
      {NAV_GROUPS.map((group) => {
        const visibleItems = group.items.filter(
          (item) => !item.roles || !role || item.roles.includes(role),
        );
        if (visibleItems.length === 0) return null;

        return (
          <div key={group.label}>
            <p className="px-3 pb-1.5 text-[11px] font-semibold tracking-wider text-ink-faint uppercase">
              {group.label}
            </p>
            <div className="flex flex-col gap-0.5">
              {visibleItems.map((item) => {
                const isActive = item.exact
                  ? current === "/" || current === ""
                  : current === item.subpath || current.startsWith(`${item.subpath}/`);

                return (
                  <Link
                    key={item.subpath}
                    href={to(item.subpath)}
                    onClick={onNavigate}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                      isActive
                        ? "bg-sky-50 font-semibold text-sky-800 dark:bg-sky-950/60 dark:text-sky-300"
                        : "text-ink-muted hover:bg-surface-strong hover:text-ink",
                    )}
                  >
                    <span className="flex items-center gap-3 truncate">
                      <item.icon className="size-4.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.badge && (
                      <span
                        className={cn(
                          "rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase",
                          chatbotActive
                            ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                            : "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
                        )}
                      >
                        {chatbotActive ? "LIVE" : "PRONTO"}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        );
      })}
    </nav>
  );
}

export function TransportGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const { user, authChecked, logout, state } = useTransport();
  const { isSubdomain, to, stripPrefix } = useTransportPath();
  const [mobileOpen, setMobileOpen] = useState(false);

  const cleanPath = stripPrefix(pathname);
  const isPublic = isPublicTransportRoute(cleanPath);

  useEffect(() => {
    if (!isPublic && authChecked && !user) {
      const next = cleanPath && cleanPath !== "/" ? `?next=${encodeURIComponent(to(cleanPath))}` : "";
      router.replace(`${to("/login")}${next}`);
    }
  }, [isPublic, authChecked, user, cleanPath, router, to]);

  // Páginas públicas de Login e Cadastro renderizam em tela cheia sem sidebar
  if (isPublic) {
    return <>{children}</>;
  }

  if (!authChecked || !user) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-surface-alt p-6 text-center">
        <Logo />
        <div className="flex items-center gap-2 text-sm text-ink-muted">
          <span className="size-2.5 animate-pulse rounded-full bg-sky-600" />
          Validando sessão do GW Transport…
        </div>
      </div>
    );
  }

  async function handleSignOut() {
    await logout();
    router.replace(to("/login"));
  }

  const portalRootHref = isSubdomain ? "https://gwdigitalcompany.com" : "/";

  return (
    <div className="flex min-h-screen bg-surface-muted text-ink">
      {/* Sidebar desktop */}
      <aside className="hidden w-68 shrink-0 flex-col border-r border-border bg-surface lg:flex">
        <div className="flex h-16 items-center justify-between border-b border-border px-4">
          <Link href={to("/")} className="inline-flex">
            <Logo compact />
          </Link>
          <div className="text-right">
            <p className="font-display text-xs font-bold text-ink">GW Transport</p>
            <p className="text-[10px] font-medium text-sky-600 dark:text-sky-400">
              transportes.gwdigitalcompany.com
            </p>
          </div>
        </div>

        <div className="border-b border-border px-3 py-2.5">
          <div className="flex items-center justify-between rounded-lg border border-sky-500/20 bg-sky-50/70 px-2.5 py-2 dark:bg-sky-950/30">
            <div className="flex items-center gap-2 min-w-0">
              <span className="grid size-6 shrink-0 place-items-center rounded-md bg-sky-600 text-white">
                <Bus className="size-3.5" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-ink">Portal Nacional</p>
                <p className="truncate text-[10px] text-ink-muted">Rodoviário & Bijagós</p>
              </div>
            </div>
            <Badge tone="info" className="text-[9px] uppercase">
              {ROLE_LABELS[user.role]}
            </Badge>
          </div>
        </div>

        <NavMenu role={user.role} chatbotActive={state.chatbot.hasApiKey} />

        {/* Link Ecossistema & Perfil */}
        <div className="space-y-2 border-t border-border p-3">
          <a
            href={portalRootHref}
            className="flex items-center justify-between rounded-lg border border-border bg-surface-alt px-3 py-1.5 text-[11px] font-medium text-ink-muted transition hover:text-ink"
          >
            <span className="flex items-center gap-1.5">
              <Globe className="size-3.5 text-brand-600" /> Ecossistema GWDC
            </span>
            <ExternalLink className="size-3" />
          </a>

          <div className="flex items-center gap-2.5 rounded-lg border border-border bg-surface-muted p-2">
            <Avatar name={user.name} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-ink">{user.name}</p>
              <p className="truncate text-[10px] text-ink-muted">{user.email}</p>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              title="Encerrar sessão"
              className="rounded-lg p-1.5 text-ink-faint transition hover:bg-surface hover:text-danger"
            >
              <LogOut className="size-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="fixed inset-0 bg-black/50 backdrop-blur-xs" onClick={() => setMobileOpen(false)} />
          <div className="fixed inset-y-0 left-0 flex w-72 flex-col bg-surface shadow-2xl">
            <div className="flex h-16 items-center justify-between border-b border-border px-4">
              <Logo compact />
              <span className="font-display text-sm font-bold text-ink">GW Transport</span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg p-1.5 text-ink-muted hover:bg-surface-strong"
              >
                <X className="size-5" />
              </button>
            </div>
            <NavMenu
              role={user.role}
              chatbotActive={state.chatbot.hasApiKey}
              onNavigate={() => setMobileOpen(false)}
            />
            <div className="border-t border-border p-3">
              <button
                type="button"
                onClick={handleSignOut}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-danger hover:bg-surface-strong"
              >
                <LogOut className="size-4" /> Sair da conta ({user.name})
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Conteúdo principal */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-surface/90 px-4 backdrop-blur-md lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-border p-2 text-ink hover:bg-surface-strong lg:hidden"
              aria-label="Abrir menu"
            >
              <Menu className="size-5" />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display text-sm font-bold text-ink sm:text-base">
                  GW Transport — Painel de Mobilidade
                </h1>
                <a
                  href={TRANSPORT_SUBDOMAIN_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="hidden items-center gap-1 rounded-full border border-sky-500/25 bg-sky-500/10 px-2.5 py-0.5 text-[10px] font-semibold text-sky-700 hover:bg-sky-500/20 sm:inline-flex dark:text-sky-300"
                >
                  <Compass className="size-3" /> transportes.gwdigitalcompany.com
                </a>
              </div>
              <p className="hidden text-xs text-ink-muted sm:block">
                Gestão integrada de bilhetagem QR Code, frotas rodoviárias, travessias Bijagós e atendimento
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href={to("/chatbot")}
              className={cn(
                "hidden items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition sm:inline-flex",
                state.chatbot.hasApiKey
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                  : "border-amber-500/30 bg-amber-500/10 text-amber-700 hover:bg-amber-500/20 dark:text-amber-300",
              )}
            >
              <Bot className="size-3.5" />
              {state.chatbot.hasApiKey ? "Chatbot API Ativa" : "Conectar API Chatbot"}
            </Link>
            <button
              type="button"
              onClick={toggleTheme}
              className="rounded-lg border border-border p-2 text-ink-muted hover:bg-surface-strong hover:text-ink"
              title="Alternar tema"
              aria-label="Alternar tema"
            >
              {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </button>
            <div className="hidden items-center gap-1.5 rounded-lg border border-sky-500/20 bg-sky-500/10 px-2.5 py-1.5 text-xs font-medium text-sky-700 xl:flex dark:text-sky-300">
              <Ship className="size-3.5" />
              <span>{state.frota.filter((v) => v.status === "em_transito").length} em viagem</span>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
