"use client";

import { Download, Landmark, Percent, Smartphone, TrendingUp, Wallet } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useTransport } from "@/lib/transport-store";

const PIE_COLORS = ["#f97316", "#eab308", "#0B9E8A", "#0284c7", "#6366f1"];

export default function FinanceiroPage() {
  const { state, metrics } = useTransport();

  const receitaTotal = metrics?.receitaTotalFCFA ?? 18_420_000;
  const taxaPlataformaPct = 4.5;
  const taxaPlataformaFCFA = Math.round(receitaTotal * (taxaPlataformaPct / 100));
  const repasseOperadorasFCFA = receitaTotal - taxaPlataformaFCFA;

  function exportCsv() {
    const headers = [
      "NumeroBilhete",
      "DataEmissao",
      "Passageiro",
      "Rota",
      "Modalidade",
      "Classe",
      "MetodoPagamento",
      "Referencia",
      "ValorFCFA",
      "Status",
    ];
    const rows = state.bilhetes.map((b) => [
      b.numeroBilhete,
      b.dataEmissao,
      `"${b.passageiroNome.replace(/"/g, '""')}"`,
      `"${b.rotaNome.replace(/"/g, '""')}"`,
      b.modalidade,
      b.classe,
      b.metodoPagamento,
      b.referenciaPagamento,
      b.precoPagoFCFA,
      b.status,
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `gw-transport-financeiro-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-ink sm:text-2xl">
            Financeiro, Conciliação & Relatórios
          </h2>
          <p className="text-xs text-ink-muted sm:text-sm">
            Auditoria de receitas Mobile Money, repasse às operadoras rodoviárias/marítimas e exportação contábil.
          </p>
        </div>

        <Button onClick={exportCsv} className="bg-sky-600 hover:bg-sky-700">
          <Download className="size-4" /> Exportar Relatório CSV
        </Button>
      </div>

      {/* Cards Financeiros */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-ink-muted">Receita Bruta Total</p>
            <Wallet className="size-5 text-sky-600" />
          </div>
          <p className="mt-3 font-display text-2xl font-bold text-ink">{receitaTotal.toLocaleString()} FCFA</p>
          <p className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-emerald-600">
            <TrendingUp className="size-3.5" /> +16.4% vs mês anterior
          </p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-ink-muted">Repasse às Operadoras</p>
            <Landmark className="size-5 text-brand-600" />
          </div>
          <p className="mt-3 font-display text-2xl font-bold text-ink">
            {repasseOperadorasFCFA.toLocaleString()} FCFA
          </p>
          <p className="mt-1 text-xs text-ink-muted">95.5% líquido distribuído D+1</p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-ink-muted">Taxa GW Transport ({taxaPlataformaPct}%)</p>
            <Percent className="size-5 text-amber-600" />
          </div>
          <p className="mt-3 font-display text-2xl font-bold text-ink">
            {taxaPlataformaFCFA.toLocaleString()} FCFA
          </p>
          <p className="mt-1 text-xs text-ink-muted">Receita líquida da plataforma</p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-ink-muted">Pagamentos Digitais</p>
            <Smartphone className="size-5 text-emerald-600" />
          </div>
          <p className="mt-3 font-display text-2xl font-bold text-ink">92.1%</p>
          <p className="mt-1 text-xs text-ink-muted">Orange Money, MTN MoMo & GW Pay</p>
        </Card>
      </div>

      {/* Gráficos */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="p-5 lg:col-span-7">
          <h3 className="font-display text-base font-bold text-ink">Receita por Rota (Top 6 — FCFA)</h3>
          <p className="mb-4 text-xs text-ink-muted">Desempenho financeiro consolidado das principais linhas</p>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics?.receitaPorRota ?? []} layout="vertical" margin={{ left: 20, right: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis type="number" tick={{ fontSize: 11 }} tickFormatter={(v) => `${(Number(v) / 1_000_000).toFixed(1)}M`} />
                <YAxis type="category" dataKey="rota" width={145} tick={{ fontSize: 10 }} />
                <Tooltip formatter={(val) => [`${Number(val).toLocaleString()} FCFA`, "Receita"]} />
                <Bar dataKey="valor" fill="#0284c7" radius={[0, 8, 8, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5 lg:col-span-5">
          <h3 className="font-display text-base font-bold text-ink">Canais de Pagamento</h3>
          <p className="mb-3 text-xs text-ink-muted">Distribuição de arrecadação por gateway</p>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={metrics?.receitaPorMetodo ?? []}
                  dataKey="valor"
                  nameKey="metodo"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={82}
                  paddingAngle={3}
                >
                  {(metrics?.receitaPorMetodo ?? []).map((entry, idx) => (
                    <Cell key={entry.metodo} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(val) => [`${Number(val).toLocaleString()} FCFA`]} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 space-y-1.5 text-xs">
            {(metrics?.receitaPorMetodo ?? []).map((m, idx) => (
              <div key={m.metodo} className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-ink-muted">
                  <span className="size-2.5 rounded-full" style={{ background: PIE_COLORS[idx % PIE_COLORS.length] }} />
                  {m.metodo}
                </span>
                <span className="font-mono font-semibold text-ink">{m.valor.toLocaleString()} FCFA</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Extrato Recente de Transações */}
      <Card className="overflow-hidden p-0">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <div>
            <h3 className="font-display text-base font-bold text-ink">Extrato de Bilhetagem em Tempo Real</h3>
            <p className="text-xs text-ink-muted">Últimas emissões conciliadas na plataforma</p>
          </div>
          <Badge tone="info">{state.bilhetes.length} lançamentos</Badge>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border bg-surface-alt text-[11px] uppercase text-ink-muted">
              <tr>
                <th className="px-4 py-3">Bilhete / Ref.</th>
                <th className="px-4 py-3">Passageiro</th>
                <th className="px-4 py-3">Trajeto</th>
                <th className="px-4 py-3">Pagamento</th>
                <th className="px-4 py-3 text-right">Valor</th>
                <th className="px-4 py-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {state.bilhetes.map((b) => (
                <tr key={b.id} className="hover:bg-surface-alt/60">
                  <td className="px-4 py-3">
                    <p className="font-mono font-bold text-sky-700 dark:text-sky-400">{b.numeroBilhete}</p>
                    <p className="font-mono text-[10px] text-ink-faint">{b.referenciaPagamento}</p>
                  </td>
                  <td className="px-4 py-3 font-medium text-ink">{b.passageiroNome}</td>
                  <td className="px-4 py-3 text-ink-muted">{b.rotaNome}</td>
                  <td className="px-4 py-3 uppercase text-ink-muted">{b.metodoPagamento.replace("_", " ")}</td>
                  <td className="px-4 py-3 text-right font-mono font-bold text-ink">
                    {b.precoPagoFCFA.toLocaleString()} FCFA
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Badge
                      tone={
                        b.status === "validado"
                          ? "success"
                          : b.status === "cancelado" || b.status === "reembolsado"
                            ? "danger"
                            : "info"
                      }
                      className="text-[9px] uppercase"
                    >
                      {b.status.replace("_", " ")}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
