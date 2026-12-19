"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  IdCard,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  User,
} from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { useTransport } from "@/lib/transport-store";
import { useTransportPath } from "@/lib/transport/subdomain";
import type { TransportRole } from "@/data/transport/types";

const ACCOUNT_TYPES: { role: TransportRole; title: string; desc: string }[] = [
  { role: "PASSAGEIRO", title: "Passageiro", desc: "Comprar bilhetes QR e acompanhar viagens" },
  { role: "ADMIN_OPERADOR", title: "Operadora / Agência", desc: "Gerir rotas, frota, vendas e painel" },
  { role: "FISCAL_EMBARQUE", title: "Fiscal de Embarque", desc: "Validar QR Codes nos terminais e portos" },
  { role: "MOTORISTA", title: "Motorista / Capitão", desc: "Acompanhar escala e status da viagem" },
];

export default function TransportRegisterPage() {
  const router = useRouter();
  const { register } = useTransport();
  const { to } = useTransportPath();

  const [role, setRole] = useState<TransportRole>("PASSAGEIRO");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("+245 9");
  const [documentNumber, setDocumentNumber] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (password.length < 6) {
      setError("A senha deve ter pelo menos 6 caracteres.");
      return;
    }
    if (password !== confirmPassword) {
      setError("As senhas digitadas não coincidem.");
      return;
    }
    if (!acceptedTerms) {
      setError("Aceite os termos de uso do GW Transport para continuar.");
      return;
    }

    setLoading(true);
    const res = await register({
      name,
      email,
      phone,
      password,
      documentNumber: documentNumber || undefined,
      companyName: companyName || undefined,
      role,
    });

    if (!res.ok) {
      setError(res.error);
      setLoading(false);
      return;
    }

    router.replace(to("/"));
  }

  return (
    <main className="grid min-h-screen lg:grid-cols-12">
      {/* Lado Esquerdo */}
      <section className="hidden flex-col justify-between bg-gradient-to-br from-navy-950 via-sky-950 to-brand-900 p-10 text-white lg:col-span-5 lg:flex xl:p-14">
        <div className="space-y-4">
          <Logo variant="dark" />
          <p className="text-xs font-semibold tracking-wider text-sky-300 uppercase">
            transportes.gwdigitalcompany.com
          </p>
        </div>

        <div className="space-y-5">
          <h1 className="font-display text-3xl leading-tight font-bold">
            Crie sua conta oficial no GW Transport
          </h1>
          <p className="text-sm leading-relaxed text-sky-100/85">
            Passageiros, empresas de transporte rodoviário, armadores marítimos dos Bijagós e agentes de fiscalização
            integrados em um único ecossistema soberano.
          </p>
          <ul className="space-y-3 text-sm text-sky-100">
            {[
              "Emissão imediata de bilhetes com QR Code seguro",
              "Pagamentos com Orange Money, MTN MoMo e GW Pay",
              "Painel completo para gestão de rotas, frotas e receita",
              "Histórico centralizado e atendimento via Chatbot",
            ].map((item) => (
              <li key={item} className="flex items-center gap-2.5">
                <CheckCircle2 className="size-4 shrink-0 text-brand-300" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex items-center gap-2 text-xs text-sky-200/75">
          <ShieldCheck className="size-4 text-brand-300" />
          <span>Dados protegidos com criptografia scrypt + sessão HttpOnly</span>
        </div>
      </section>

      {/* Formulário de Cadastro */}
      <section className="flex items-center justify-center bg-surface p-6 lg:col-span-7 lg:p-10">
        <div className="w-full max-w-xl space-y-5">
          <div className="flex flex-col items-center text-center lg:items-start lg:text-left">
            <div className="mb-3 lg:hidden">
              <Logo />
            </div>
            <h2 className="font-display text-2xl font-bold text-ink">Criar nova conta</h2>
            <p className="mt-1 text-sm text-ink-muted">
              Escolha o seu perfil e preencha os dados para começar a operar imediatamente.
            </p>
          </div>

          {error && (
            <Alert tone="danger" title="Verifique os dados">
              {error}
            </Alert>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Seleção de Perfil */}
            <div>
              <Label>Tipo de Conta</Label>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                {ACCOUNT_TYPES.map((item) => {
                  const active = role === item.role;
                  return (
                    <button
                      key={item.role}
                      type="button"
                      onClick={() => setRole(item.role)}
                      className={`cursor-pointer rounded-xl border p-3 text-left transition ${
                        active
                          ? "border-sky-600 bg-sky-50/70 ring-1 ring-sky-600 dark:bg-sky-950/40"
                          : "border-border bg-surface hover:border-sky-400"
                      }`}
                    >
                      <p className="text-xs font-bold text-ink">{item.title}</p>
                      <p className="mt-0.5 text-[10px] text-ink-muted">{item.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2">
              <div>
                <Label>Nome Completo *</Label>
                <div className="relative">
                  <User className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-faint" />
                  <Input
                    type="text"
                    required
                    placeholder="Ex: Malam Djassi"
                    className="pl-9"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <Label>E-mail *</Label>
                <div className="relative">
                  <Mail className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-faint" />
                  <Input
                    type="email"
                    required
                    placeholder="nome@exemplo.gw"
                    className="pl-9"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2">
              <div>
                <Label>Telefone (Guiné-Bissau) *</Label>
                <div className="relative">
                  <Phone className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-faint" />
                  <Input
                    type="tel"
                    required
                    placeholder="+245 955 123 456"
                    className="pl-9"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <Label>Nº BI / Passaporte</Label>
                <div className="relative">
                  <IdCard className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-faint" />
                  <Input
                    type="text"
                    placeholder="Ex: GW-109283-2026"
                    className="pl-9"
                    value={documentNumber}
                    onChange={(e) => setDocumentNumber(e.target.value)}
                  />
                </div>
              </div>
            </div>

            {role !== "PASSAGEIRO" && (
              <div>
                <Label>Empresa / Cooperativa / Terminal</Label>
                <div className="relative">
                  <Building2 className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-faint" />
                  <Input
                    type="text"
                    placeholder="Ex: Expresso Nacional da Guiné"
                    className="pl-9"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                  />
                </div>
              </div>
            )}

            <div className="grid gap-3.5 sm:grid-cols-2">
              <div>
                <Label>Senha *</Label>
                <div className="relative">
                  <Lock className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-faint" />
                  <Input
                    type="password"
                    required
                    minLength={6}
                    placeholder="Mínimo 6 caracteres"
                    className="pl-9"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <Label>Confirmar Senha *</Label>
                <div className="relative">
                  <Lock className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-faint" />
                  <Input
                    type="password"
                    required
                    minLength={6}
                    placeholder="Repita a senha"
                    className="pl-9"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                </div>
              </div>
            </div>

            <label className="flex items-start gap-2.5 text-xs text-ink-muted">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="mt-0.5 rounded border-border"
              />
              <span>
                Concordo com os termos operacionais da plataforma <strong>GW Transport</strong> e com a política de
                privacidade da GW Digital Company.
              </span>
            </label>

            <Button type="submit" size="lg" loading={loading} className="w-full bg-sky-600 hover:bg-sky-700">
              Concluir Cadastro e Acessar Painel <ArrowRight className="size-4" />
            </Button>
          </form>

          <p className="border-t border-border pt-4 text-center text-xs text-ink-muted">
            Já possui uma conta?{" "}
            <Link href={to("/login")} className="font-bold text-sky-600 hover:underline dark:text-sky-400">
              Fazer login agora
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}
