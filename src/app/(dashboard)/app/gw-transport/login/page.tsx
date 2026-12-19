"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Bus,
  CheckCircle2,
  Lock,
  Mail,
  ShieldCheck,
  Ship,
  Ticket,
  UserPlus,
} from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { useTransport } from "@/lib/transport-store";
import { useTransportPath } from "@/lib/transport/subdomain";

const QUICK_ACCOUNTS = [
  {
    label: "Super Admin",
    email: "admin@transportes.gwdigitalcompany.com",
    pass: "Admin@2026",
    desc: "Acesso total (Admin, Financeiro, Chatbot API)",
  },
  {
    label: "Operador",
    email: "operador@transportes.gwdigitalcompany.com",
    pass: "Operador@2026",
    desc: "Rotas, Frotas, Bilhetes e Relatórios",
  },
  {
    label: "Fiscal",
    email: "fiscal@transportes.gwdigitalcompany.com",
    pass: "Fiscal@2026",
    desc: "Validação de QR Code e Embarque",
  },
  {
    label: "Passageiro",
    email: "passageiro@transportes.gwdigitalcompany.com",
    pass: "Passageiro@2026",
    desc: "Compra de bilhetes e consultas",
  },
];

export default function TransportLoginPage() {
  return (
    <Suspense>
      <TransportLoginForm />
    </Suspense>
  );
}

function TransportLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login } = useTransport();
  const { to, isSubdomain } = useTransportPath();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submitCredentials(eMail: string, pass: string) {
    setLoading(true);
    setError(null);
    const res = await login(eMail, pass);
    if (!res.ok) {
      setError(res.error);
      setLoading(false);
      return;
    }
    const next = searchParams.get("next");
    router.replace(next || to("/"));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await submitCredentials(email, password);
  }

  return (
    <main className="grid min-h-screen lg:grid-cols-12">
      {/* Painel Institucional Esquerdo */}
      <section className="relative hidden overflow-hidden bg-gradient-to-br from-navy-950 via-sky-950 to-brand-900 p-10 text-white lg:col-span-6 lg:flex lg:flex-col lg:justify-between xl:p-14">
        <div className="flex items-center justify-between">
          <Logo variant="dark" />
          <span className="rounded-full border border-sky-400/30 bg-sky-500/15 px-3 py-1 text-[11px] font-semibold text-sky-200">
            transportes.gwdigitalcompany.com
          </span>
        </div>

        <div className="my-auto max-w-lg space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-amber-300">
            <Bus className="size-3.5" /> <Ship className="size-3.5" /> Plataforma Nacional de Mobilidade
          </div>
          <h1 className="font-display text-3xl leading-tight font-bold xl:text-4xl">
            GW Transport — Bilhetagem, Frotas e Gestão Rodoviária & Marítima
          </h1>
          <p className="text-sm leading-relaxed text-sky-100/85">
            Sistema completo da GW Digital Company para gestão de terminais rodoviários, travessias para o Arquipélago
            dos Bijagós, venda online com Mobile Money, mapa de assentos e validação antifraude por QR Code.
          </p>

          <div className="grid gap-3 pt-2 sm:grid-cols-2">
            {[
              { icon: Ticket, text: "Bilhetes digitais com QR Code e mapa de assentos" },
              { icon: Ship, text: "Conexão Bissau ↔ Bubaque, Bolama, Bafatá e Gabú" },
              { icon: ShieldCheck, text: "Painel Administrativo multi-perfil (RBAC)" },
              { icon: CheckCircle2, text: "Integração pronta para API de Chatbot & WhatsApp" },
            ].map(({ icon: Icon, text }) => (
              <div
                key={text}
                className="flex items-start gap-2.5 rounded-xl border border-white/10 bg-white/5 p-3 text-xs text-sky-100"
              >
                <Icon className="mt-0.5 size-4 shrink-0 text-brand-300" />
                <span>{text}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-white/10 pt-5 text-xs text-sky-200/70">
          <span>© {new Date().getFullYear()} GW Digital Company · Bissau, Guiné-Bissau</span>
          <span>Conectando pessoas, transformando ideias</span>
        </div>
      </section>

      {/* Formulário de Login */}
      <section className="flex items-center justify-center bg-surface p-6 lg:col-span-6 lg:p-12">
        <div className="w-full max-w-md space-y-6">
          <div className="flex flex-col items-center text-center lg:items-start lg:text-left">
            <div className="mb-4 lg:hidden">
              <Logo full />
            </div>
            <span className="text-[11px] font-bold tracking-widest text-sky-600 uppercase dark:text-sky-400">
              Acesso ao Portal GW Transport
            </span>
            <h2 className="mt-1 font-display text-2xl font-bold text-ink">Entrar na sua conta</h2>
            <p className="mt-1 text-sm text-ink-muted">
              Acesse o painel administrativo, operacional ou sua carteira de bilhetes digitais.
            </p>
          </div>

          {error && (
            <Alert tone="danger" title="Falha no login">
              {error}
            </Alert>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label>E-mail</Label>
              <div className="relative">
                <Mail className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-faint" />
                <Input
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="seu.email@transportes.gwdigitalcompany.com"
                  className="pl-9"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            <div>
              <Label>Senha</Label>
              <div className="relative">
                <Lock className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-faint" />
                <Input
                  type="password"
                  required
                  autoComplete="current-password"
                  placeholder="••••••••"
                  className="pl-9"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            </div>

            <Button type="submit" size="lg" loading={loading} className="w-full bg-sky-600 hover:bg-sky-700">
              Entrar no GW Transport <ArrowRight className="size-4" />
            </Button>
          </form>

          {/* Acesso Rápido para Testes/Demonstração */}
          <div className="rounded-2xl border border-border bg-surface-alt p-4">
            <p className="text-[11px] font-bold tracking-wider text-ink-muted uppercase">
              Acesso rápido por perfil (clique para entrar)
            </p>
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              {QUICK_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword(acc.pass);
                    submitCredentials(acc.email, acc.pass);
                  }}
                  className="cursor-pointer rounded-xl border border-border bg-surface p-2.5 text-left transition hover:border-sky-500 hover:bg-sky-50/40 dark:hover:bg-sky-950/30"
                >
                  <p className="text-xs font-bold text-ink">{acc.label}</p>
                  <p className="mt-0.5 text-[10px] leading-snug text-ink-muted">{acc.desc}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col items-center gap-3 border-t border-border pt-4 text-center text-xs">
            <p className="text-ink-muted">
              Ainda não tem conta no GW Transport?{" "}
              <Link
                href={to("/cadastro")}
                className="inline-flex items-center gap-1 font-bold text-sky-600 hover:underline dark:text-sky-400"
              >
                <UserPlus className="size-3.5" /> Criar conta grátis
              </Link>
            </p>
            <a
              href={isSubdomain ? "https://gwdigitalcompany.com" : "/"}
              className="font-medium text-ink-faint hover:text-ink hover:underline"
            >
              ← Voltar ao portal principal GW Digital Company
            </a>
          </div>
        </div>
      </section>
    </main>
  );
}
