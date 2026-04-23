import React, { useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { useAppContext } from "@/components/AppContext";
import {
  useListSales,
  useListExpenses,
  getListSalesQueryKey,
  getListExpensesQueryKey,
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { formatCurrency, formatDate } from "@/lib/formatters";
import { Download, FileSpreadsheet, FileText, Mail, Receipt, TrendingDown, TrendingUp, Wallet } from "lucide-react";
import { toast } from "sonner";
import { format, parseISO, startOfMonth, endOfMonth } from "date-fns";

const paymentMethodLabels: Record<string, string> = {
  cash: "Dinheiro",
  pix: "PIX",
  credit: "Cartão de Crédito",
  debit: "Cartão de Débito",
  term: "A Prazo",
};

const expenseCategoryLabels: Record<string, string> = {
  rent: "Aluguel",
  energy: "Energia",
  water: "Água",
  payroll: "Folha de Pagamento",
  purchases: "Compras",
  other: "Outros",
};

const saleStatusLabels: Record<string, string> = {
  paid: "Pago",
  pending: "Pendente",
  cancelled: "Cancelado",
};

function csvEscape(value: unknown): string {
  if (value == null) return "";
  const str = String(value);
  if (/[",;\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function downloadFile(content: string, filename: string, mimeType: string) {
  const blob = new Blob(["\uFEFF" + content], { type: `${mimeType};charset=utf-8;` });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export default function Reports() {
  const { activeStore } = useAppContext();
  const today = new Date();
  const [startDate, setStartDate] = useState(format(startOfMonth(today), "yyyy-MM-dd"));
  const [endDate, setEndDate] = useState(format(endOfMonth(today), "yyyy-MM-dd"));
  const [accountantEmail, setAccountantEmail] = useState("");

  const { data: sales = [], isLoading: loadingSales } = useListSales({
    query: { enabled: !!activeStore, queryKey: getListSalesQueryKey() },
  });
  const { data: expenses = [], isLoading: loadingExpenses } = useListExpenses({
    query: { enabled: !!activeStore, queryKey: getListExpensesQueryKey() },
  });

  const isLoading = loadingSales || loadingExpenses;

  const filtered = useMemo(() => {
    const start = parseISO(startDate);
    const end = parseISO(endDate);
    end.setHours(23, 59, 59, 999);
    const inRange = (iso: string) => {
      const d = parseISO(iso);
      return d >= start && d <= end;
    };
    const fSales = sales.filter((s) => inRange(s.createdAt) && s.status !== "cancelled");
    const fExpenses = expenses.filter((e) => inRange(e.dueDate));
    return { fSales, fExpenses };
  }, [sales, expenses, startDate, endDate]);

  const totals = useMemo(() => {
    const revenue = filtered.fSales.reduce((acc, s) => acc + (s.total || 0), 0);
    const expensesTotal = filtered.fExpenses.reduce((acc, e) => acc + (e.amount || 0), 0);
    return {
      revenue,
      expensesTotal,
      result: revenue - expensesTotal,
      salesCount: filtered.fSales.length,
      expensesCount: filtered.fExpenses.length,
    };
  }, [filtered]);

  const periodLabel = `${formatDate(startDate)}_${formatDate(endDate)}`.replace(/\//g, "-");
  const storeSlug = (activeStore?.name ?? "loja").toLowerCase().replace(/[^a-z0-9]+/g, "-");

  const buildSalesCsv = () => {
    const header = [
      "Data",
      "Recibo",
      "Cliente",
      "CPF/CNPJ",
      "Vendedor",
      "Forma de Pagamento",
      "Parcelas",
      "Status",
      "Subtotal (R$)",
      "Desconto (R$)",
      "Total (R$)",
    ];
    const rows = filtered.fSales.map((s) => [
      format(parseISO(s.createdAt), "dd/MM/yyyy HH:mm"),
      s.id.slice(0, 8).toUpperCase(),
      s.customerName ?? "Consumidor Final",
      s.customerDocument ?? "",
      s.sellerName ?? "",
      paymentMethodLabels[s.paymentMethod] ?? s.paymentMethod,
      s.installments ?? 1,
      saleStatusLabels[s.status] ?? s.status,
      (s.subtotal ?? 0).toFixed(2).replace(".", ","),
      (s.discount ?? 0).toFixed(2).replace(".", ","),
      (s.total ?? 0).toFixed(2).replace(".", ","),
    ]);
    return [header, ...rows].map((r) => r.map(csvEscape).join(";")).join("\r\n");
  };

  const buildExpensesCsv = () => {
    const header = ["Vencimento", "Descrição", "Categoria", "Status", "Valor (R$)", "Observações"];
    const rows = filtered.fExpenses.map((e) => [
      format(parseISO(e.dueDate), "dd/MM/yyyy"),
      e.description,
      expenseCategoryLabels[e.category] ?? e.category,
      e.status === "paid" ? "Pago" : "Pendente",
      (e.amount ?? 0).toFixed(2).replace(".", ","),
      e.notes ?? "",
    ]);
    return [header, ...rows].map((r) => r.map(csvEscape).join(";")).join("\r\n");
  };

  const buildSummaryCsv = () => {
    const lines: string[][] = [
      ["Relatório Contábil"],
      ["Loja", activeStore?.name ?? ""],
      ["Período", `${formatDate(startDate)} a ${formatDate(endDate)}`],
      ["Gerado em", format(new Date(), "dd/MM/yyyy HH:mm")],
      [],
      ["Resumo"],
      ["Receita Bruta (R$)", totals.revenue.toFixed(2).replace(".", ",")],
      ["Despesas (R$)", totals.expensesTotal.toFixed(2).replace(".", ",")],
      ["Resultado (R$)", totals.result.toFixed(2).replace(".", ",")],
      ["Nº de Vendas", String(totals.salesCount)],
      ["Nº de Despesas", String(totals.expensesCount)],
    ];
    return lines.map((r) => r.map(csvEscape).join(";")).join("\r\n");
  };

  const handleDownloadSales = () => {
    if (filtered.fSales.length === 0) {
      toast.warning("Nenhuma venda no período selecionado");
      return;
    }
    downloadFile(buildSalesCsv(), `vendas_${storeSlug}_${periodLabel}.csv`, "text/csv");
    toast.success("Relatório de vendas exportado");
  };

  const handleDownloadExpenses = () => {
    if (filtered.fExpenses.length === 0) {
      toast.warning("Nenhuma despesa no período selecionado");
      return;
    }
    downloadFile(buildExpensesCsv(), `despesas_${storeSlug}_${periodLabel}.csv`, "text/csv");
    toast.success("Relatório de despesas exportado");
  };

  const handleDownloadFull = () => {
    const parts: string[] = [];
    parts.push(buildSummaryCsv());
    parts.push("");
    parts.push("VENDAS");
    parts.push(buildSalesCsv());
    parts.push("");
    parts.push("DESPESAS");
    parts.push(buildExpensesCsv());
    downloadFile(parts.join("\r\n"), `relatorio-contabil_${storeSlug}_${periodLabel}.csv`, "text/csv");
    toast.success("Relatório contábil exportado");
  };

  const handlePrint = () => {
    window.print();
  };

  const handleEmailAccountant = () => {
    if (!accountantEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(accountantEmail)) {
      toast.error("Informe um e-mail válido da contabilidade");
      return;
    }
    const subject = `Relatório contábil - ${activeStore?.name ?? "Loja"} - ${formatDate(startDate)} a ${formatDate(endDate)}`;
    const body = [
      `Olá,`,
      ``,
      `Segue o resumo contábil do período de ${formatDate(startDate)} a ${formatDate(endDate)}.`,
      ``,
      `Loja: ${activeStore?.name ?? ""}`,
      ``,
      `RESUMO`,
      `- Receita Bruta: ${formatCurrency(totals.revenue)}`,
      `- Despesas: ${formatCurrency(totals.expensesTotal)}`,
      `- Resultado: ${formatCurrency(totals.result)}`,
      `- Nº de Vendas: ${totals.salesCount}`,
      `- Nº de Despesas: ${totals.expensesCount}`,
      ``,
      `Os arquivos detalhados (vendas e despesas em CSV) seguem em anexo.`,
      ``,
      `Atenciosamente,`,
      activeStore?.name ?? "",
    ]
      .filter(Boolean)
      .join("\n");
    const mailto = `mailto:${encodeURIComponent(accountantEmail)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.location.href = mailto;
    handleDownloadFull();
    toast.success("E-mail aberto. Anexe o CSV baixado antes de enviar.");
  };

  return (
    <AppShell>
      <div className="flex flex-col gap-6 max-w-6xl mx-auto w-full">
        <div className="flex flex-col gap-2 print:hidden">
          <h1 className="text-3xl font-bold tracking-tight">Relatórios Contábeis</h1>
          <p className="text-muted-foreground">
            Gere e envie um pacote consolidado de receitas e despesas para a sua contabilidade.
          </p>
        </div>

        <Card className="print:hidden">
          <CardHeader>
            <CardTitle>Período</CardTitle>
            <CardDescription>Defina o intervalo de datas a incluir no relatório.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="start">Data inicial</Label>
                <Input id="start" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="end">Data final</Label>
                <Input id="end" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
              </div>
              <div className="flex items-end gap-2">
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => {
                    setStartDate(format(startOfMonth(today), "yyyy-MM-dd"));
                    setEndDate(format(endOfMonth(today), "yyyy-MM-dd"));
                  }}
                >
                  Mês atual
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Receita Bruta</CardTitle>
              <TrendingUp className="h-4 w-4 text-emerald-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-emerald-600">{formatCurrency(totals.revenue)}</div>
              <p className="text-xs text-muted-foreground mt-1">{totals.salesCount} vendas no período</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Despesas</CardTitle>
              <TrendingDown className="h-4 w-4 text-rose-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-rose-600">{formatCurrency(totals.expensesTotal)}</div>
              <p className="text-xs text-muted-foreground mt-1">{totals.expensesCount} lançamentos</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Resultado</CardTitle>
              <Wallet className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className={`text-2xl font-bold ${totals.result >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
                {formatCurrency(totals.result)}
              </div>
              <p className="text-xs text-muted-foreground mt-1">Receitas − despesas</p>
            </CardContent>
          </Card>
        </div>

        <Card className="print:hidden">
          <CardHeader>
            <CardTitle>Exportar</CardTitle>
            <CardDescription>
              Os arquivos são gerados em CSV (compatível com Excel, Google Sheets e os principais sistemas contábeis).
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 md:grid-cols-3">
              <Button onClick={handleDownloadFull} disabled={isLoading} className="justify-start">
                <FileSpreadsheet className="mr-2 h-4 w-4" />
                Relatório completo (CSV)
              </Button>
              <Button onClick={handleDownloadSales} disabled={isLoading} variant="outline" className="justify-start">
                <Download className="mr-2 h-4 w-4" />
                Apenas vendas
              </Button>
              <Button onClick={handleDownloadExpenses} disabled={isLoading} variant="outline" className="justify-start">
                <Download className="mr-2 h-4 w-4" />
                Apenas despesas
              </Button>
            </div>

            <div className="rounded-lg border p-4 bg-muted/30 space-y-3">
              <div className="flex items-center gap-2 font-medium">
                <Mail className="h-4 w-4 text-primary" />
                Enviar para a contabilidade
              </div>
              <p className="text-xs text-muted-foreground">
                Informe o e-mail do contador. O Ur Store abrirá o seu app de e-mail com a mensagem pronta e fará o download do
                CSV automaticamente para você anexar.
              </p>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Input
                  type="email"
                  placeholder="contador@escritorio.com.br"
                  value={accountantEmail}
                  onChange={(e) => setAccountantEmail(e.target.value)}
                  className="flex-1"
                />
                <Button onClick={handleEmailAccountant} disabled={isLoading}>
                  <Mail className="mr-2 h-4 w-4" />
                  Enviar para contabilidade
                </Button>
              </div>
            </div>

            <div className="flex justify-end">
              <Button variant="ghost" onClick={handlePrint}>
                <FileText className="mr-2 h-4 w-4" />
                Visualizar / imprimir
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Receipt className="h-5 w-5" /> Pré-visualização
            </CardTitle>
            <CardDescription>
              {formatDate(startDate)} a {formatDate(endDate)} — {activeStore?.name}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <h3 className="font-semibold mb-2">Vendas ({filtered.fSales.length})</h3>
              <div className="rounded-md border overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-muted text-muted-foreground">
                    <tr>
                      <th className="px-3 py-2 text-left font-medium">Data</th>
                      <th className="px-3 py-2 text-left font-medium">Cliente</th>
                      <th className="px-3 py-2 text-left font-medium">Pagamento</th>
                      <th className="px-3 py-2 text-right font-medium">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {filtered.fSales.slice(0, 10).map((s) => (
                      <tr key={s.id}>
                        <td className="px-3 py-2">{format(parseISO(s.createdAt), "dd/MM HH:mm")}</td>
                        <td className="px-3 py-2">{s.customerName ?? "Consumidor Final"}</td>
                        <td className="px-3 py-2">{paymentMethodLabels[s.paymentMethod]}</td>
                        <td className="px-3 py-2 text-right font-medium">{formatCurrency(s.total)}</td>
                      </tr>
                    ))}
                    {filtered.fSales.length === 0 && (
                      <tr>
                        <td colSpan={4} className="px-3 py-6 text-center text-muted-foreground">
                          Nenhuma venda no período.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              {filtered.fSales.length > 10 && (
                <p className="text-xs text-muted-foreground mt-2">
                  Exibindo 10 de {filtered.fSales.length}. O CSV exporta todas as linhas.
                </p>
              )}
            </div>

            <div>
              <h3 className="font-semibold mb-2">Despesas ({filtered.fExpenses.length})</h3>
              <div className="rounded-md border overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-muted text-muted-foreground">
                    <tr>
                      <th className="px-3 py-2 text-left font-medium">Vencimento</th>
                      <th className="px-3 py-2 text-left font-medium">Descrição</th>
                      <th className="px-3 py-2 text-left font-medium">Categoria</th>
                      <th className="px-3 py-2 text-right font-medium">Valor</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {filtered.fExpenses.slice(0, 10).map((e) => (
                      <tr key={e.id}>
                        <td className="px-3 py-2">{format(parseISO(e.dueDate), "dd/MM/yyyy")}</td>
                        <td className="px-3 py-2">{e.description}</td>
                        <td className="px-3 py-2">{expenseCategoryLabels[e.category]}</td>
                        <td className="px-3 py-2 text-right font-medium">{formatCurrency(e.amount)}</td>
                      </tr>
                    ))}
                    {filtered.fExpenses.length === 0 && (
                      <tr>
                        <td colSpan={4} className="px-3 py-6 text-center text-muted-foreground">
                          Nenhuma despesa no período.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              {filtered.fExpenses.length > 10 && (
                <p className="text-xs text-muted-foreground mt-2">
                  Exibindo 10 de {filtered.fExpenses.length}. O CSV exporta todas as linhas.
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
