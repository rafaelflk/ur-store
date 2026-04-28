import React from "react";
import { AppShell } from "@/components/AppShell";
import { useAppContext } from "@/components/AppContext";
import { 
  useGetSale, 
  getGetSaleQueryKey,
  useUpdateSaleStatus,
  usePayInstallment
} from "@workspace/api-client-react";
import { useRoute, Link } from "wouter";
import { Button } from "@/components/ui/button";
import { formatCurrency, formatDateTime } from "@/lib/formatters";
import { StatusBadge } from "@/components/ui/status-badge";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { ArrowLeft, Printer, Receipt, CheckCircle, XCircle, Share2 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";

const paymentMethodLabels: Record<string, string> = {
  cash: "Dinheiro",
  pix: "PIX",
  credit: "Cartão de Crédito",
  debit: "Cartão de Débito",
  term: "A Prazo",
};

export default function SaleDetail() {
  const [, params] = useRoute("/sales/:id");
  const saleId = params?.id || "";
  const { activeStore } = useAppContext();
  const storeId = activeStore?.id || "";
  const queryClient = useQueryClient();

  const { data: sale, isLoading } = useGetSale(saleId, {
    query: { enabled: !!saleId && !!storeId, queryKey: getGetSaleQueryKey(saleId) }
  });

  const updateStatus = useUpdateSaleStatus();
  const payInstallment = usePayInstallment();

  const handlePayInstallment = async () => {
    try {
      await payInstallment.mutateAsync({ saleId });
      toast.success("Parcela marcada como paga");
      queryClient.invalidateQueries({ queryKey: getGetSaleQueryKey(saleId) });
    } catch (e) {
      toast.error("Erro ao registrar pagamento da parcela");
    }
  };

  const handleStatusUpdate = async (status: "paid" | "cancelled") => {
    try {
      await updateStatus.mutateAsync({ saleId: saleId, data: { status } });
      toast.success("Status da venda atualizado");
      queryClient.invalidateQueries({ queryKey: getGetSaleQueryKey(saleId) });
    } catch (e) {
      toast.error("Erro ao atualizar status");
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const buildReceiptText = () => {
    if (!sale) return "";
    const lines: string[] = [];
    lines.push(`*${activeStore?.name ?? "Loja"}*`);
    if (activeStore?.address) lines.push(activeStore.address);
    if (activeStore?.phone) lines.push(`Tel: ${activeStore.phone}`);
    lines.push("");
    lines.push(`*RECIBO #${sale.id.slice(0, 8).toUpperCase()}*`);
    lines.push(`Data: ${formatDateTime(sale.createdAt)}`);
    lines.push(`Cliente: ${sale.customerName || "Consumidor Final"}`);
    lines.push("");
    lines.push("*Itens:*");
    sale.items?.forEach((item) => {
      lines.push(
        `• ${item.quantity}x ${item.productName ?? "Produto"} — ${formatCurrency(item.quantity * item.unitPrice)}`,
      );
    });
    lines.push("");
    lines.push(`Subtotal: ${formatCurrency(sale.subtotal || 0)}`);
    if (sale.discount) lines.push(`Desconto: -${formatCurrency(sale.discount)}`);
    lines.push(`*TOTAL: ${formatCurrency(sale.total)}*`);
    lines.push("");
    lines.push(`Pagamento: ${paymentMethodLabels[sale.paymentMethod]}`);
    if (sale.installments && sale.installments > 1) {
      lines.push(`Parcelas: ${sale.installments}x de ${formatCurrency(sale.total / sale.installments)}`);
    }
    lines.push("");
    lines.push("Obrigado pela preferência!");
    return lines.join("\n");
  };

  const handleShareWhatsApp = async () => {
    const text = buildReceiptText();
    const phone = (sale?.customerPhone || "").replace(/\D/g, "");
    const url = phone
      ? `https://wa.me/55${phone}?text=${encodeURIComponent(text)}`
      : `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const handleNativeShare = async () => {
    const text = buildReceiptText();
    if (navigator.share) {
      try {
        await navigator.share({ title: `Recibo #${sale?.id.slice(0, 8)}`, text });
        return;
      } catch {
        // user cancelled
        return;
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Recibo copiado para a área de transferência");
    } catch {
      toast.error("Não foi possível compartilhar");
    }
  };

  if (isLoading) {
    return (
      <AppShell>
        <div className="space-y-6">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-[400px] w-full" />
        </div>
      </AppShell>
    );
  }

  if (!sale) {
    return (
      <AppShell>
        <div className="flex flex-col items-center justify-center h-[50vh]">
          <h2 className="text-2xl font-bold">Venda não encontrada</h2>
          <Link href="/sales">
            <Button variant="link" className="mt-4">Voltar para vendas</Button>
          </Link>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="flex flex-col gap-6 max-w-4xl mx-auto w-full print:hidden">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/sales">
              <Button variant="outline" size="icon">
                <ArrowLeft className="h-4 w-4" />
              </Button>
            </Link>
            <h1 className="text-3xl font-bold tracking-tight">Detalhes da Venda</h1>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              onClick={handleShareWhatsApp}
              className="text-emerald-600 border-emerald-600/30 hover:bg-emerald-600/10 hover:text-emerald-700"
            >
              <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.247-.694.247-1.289.173-1.413-.074-.124-.272-.198-.57-.347zM12.057 21.785h-.005a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982 1-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.992c-.003 5.45-4.437 9.886-9.886 9.886zm8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.473-8.413z"/>
              </svg>
              WhatsApp
            </Button>
            <Button variant="outline" onClick={handleNativeShare}>
              <Share2 className="mr-2 h-4 w-4" /> Compartilhar
            </Button>
            <Button variant="outline" onClick={handlePrint}>
              <Printer className="mr-2 h-4 w-4" /> Imprimir Recibo
            </Button>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          <div className="md:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Itens da Venda</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="rounded-md border">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-muted text-muted-foreground">
                      <tr>
                        <th className="px-4 py-3 font-medium">Produto</th>
                        <th className="px-4 py-3 font-medium text-right">Qtd</th>
                        <th className="px-4 py-3 font-medium text-right">Valor Unit.</th>
                        <th className="px-4 py-3 font-medium text-right">Subtotal</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {sale.items?.map((item, idx) => (
                        <tr key={idx}>
                          <td className="px-4 py-3 font-medium">{item.productName || "Produto Removido"}</td>
                          <td className="px-4 py-3 text-right">{item.quantity}</td>
                          <td className="px-4 py-3 text-right">{formatCurrency(item.unitPrice)}</td>
                          <td className="px-4 py-3 text-right font-medium">{formatCurrency(item.quantity * item.unitPrice)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
              <CardFooter className="flex flex-col items-end gap-2 bg-muted/20 border-t p-6">
                <div className="flex justify-between w-full md:w-1/2">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span>{formatCurrency(sale.subtotal || 0)}</span>
                </div>
                {sale.discount ? (
                  <div className="flex justify-between w-full md:w-1/2 text-destructive">
                    <span>Desconto</span>
                    <span>- {formatCurrency(sale.discount)}</span>
                  </div>
                ) : null}
                <div className="flex justify-between w-full md:w-1/2 text-lg font-bold border-t pt-2 mt-2">
                  <span>Total</span>
                  <span className="text-primary">{formatCurrency(sale.total)}</span>
                </div>
              </CardFooter>
            </Card>

            {sale.paymentMethod === "term" && sale.installments && sale.installments > 1 && (
              <Card>
                <CardHeader>
                  <CardTitle>Parcelas</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="rounded-md border">
                    <table className="w-full text-sm text-left">
                      <thead className="bg-muted text-muted-foreground">
                        <tr>
                          <th className="px-4 py-3 font-medium">Parcela</th>
                          <th className="px-4 py-3 font-medium text-right">Valor</th>
                          <th className="px-4 py-3 font-medium text-center">Status</th>
                          <th className="px-4 py-3 font-medium text-right"></th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {Array.from({ length: sale.installments }, (_, i) => {
                          const num = i + 1;
                          const paid = num <= (sale.paidInstallments ?? 0);
                          const isNext = num === (sale.paidInstallments ?? 0) + 1;
                          return (
                            <tr key={num}>
                              <td className="px-4 py-3 font-medium">{num}ª parcela</td>
                              <td className="px-4 py-3 text-right">{formatCurrency(sale.total / sale.installments!)}</td>
                              <td className="px-4 py-3 text-center">
                                {paid ? (
                                  <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600">
                                    <CheckCircle className="h-3.5 w-3.5" /> Pago
                                  </span>
                                ) : (
                                  <span className="text-xs font-medium text-amber-600">Pendente</span>
                                )}
                              </td>
                              <td className="px-4 py-3 text-right">
                                {isNext && sale.status !== "cancelled" && (
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="h-7 text-xs text-emerald-600 border-emerald-600/30 hover:bg-emerald-600/10"
                                    onClick={handlePayInstallment}
                                    disabled={payInstallment.isPending}
                                  >
                                    <CheckCircle className="mr-1 h-3 w-3" /> Marcar Pago
                                  </Button>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            )}

            {sale.notes && (
              <Card>
                <CardHeader>
                  <CardTitle>Observações</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm whitespace-pre-wrap">{sale.notes}</p>
                </CardContent>
              </Card>
            )}
          </div>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Informações Gerais</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <div className="text-sm text-muted-foreground mb-1">Status</div>
                  <div className="flex items-center gap-2">
                    <StatusBadge 
                      status={sale.status} 
                      label={sale.status === "paid" ? "Pago" : sale.status === "pending" ? "Pendente" : "Cancelado"} 
                      variantMap={{ paid: "success", pending: "warning", cancelled: "destructive" }} 
                    />
                    
                    {sale.status === "pending" && (
                      <Button variant="outline" size="sm" onClick={() => handleStatusUpdate("paid")} className="text-emerald-600 h-7 text-xs">
                        <CheckCircle className="mr-1 h-3 w-3" /> Marcar Pago
                      </Button>
                    )}
                    {sale.status !== "cancelled" && (
                      <Button variant="outline" size="sm" onClick={() => handleStatusUpdate("cancelled")} className="text-destructive h-7 text-xs">
                        <XCircle className="mr-1 h-3 w-3" /> Cancelar
                      </Button>
                    )}
                  </div>
                </div>
                
                <div>
                  <div className="text-sm text-muted-foreground mb-1">Data</div>
                  <div className="font-medium">{formatDateTime(sale.createdAt)}</div>
                </div>
                
                <div>
                  <div className="text-sm text-muted-foreground mb-1">Cliente</div>
                  <div className="font-medium">{sale.customerName || "Consumidor Final"}</div>
                  {sale.customerId && (
                    <Link href={`/customers/${sale.customerId}`}>
                      <Button variant="link" className="h-auto p-0 text-xs mt-1">Ver cliente</Button>
                    </Link>
                  )}
                </div>

                <div>
                  <div className="text-sm text-muted-foreground mb-1">Vendedor</div>
                  <div className="font-medium">{sale.sellerName || "-"}</div>
                </div>

                <div className="border-t pt-4 mt-4">
                  <div className="text-sm text-muted-foreground mb-1">Forma de Pagamento</div>
                  <div className="font-medium">{paymentMethodLabels[sale.paymentMethod]}</div>
                  {sale.installments && sale.installments > 1 && (
                    <div className="text-sm text-muted-foreground mt-1">Em {sale.installments}x de {formatCurrency(sale.total / sale.installments)}</div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Print View */}
      <div className="hidden print:block max-w-sm mx-auto font-mono text-sm">
        <div className="text-center mb-6 border-b pb-4 border-dashed border-black">
          <Receipt className="h-8 w-8 mx-auto mb-2" />
          <h2 className="font-bold text-lg uppercase">{activeStore?.name}</h2>
          {activeStore?.address && <div>{activeStore.address}</div>}
          {activeStore?.phone && <div>Tel: {activeStore.phone}</div>}
        </div>
        
        <div className="mb-4">
          <div>RECIBO DE VENDA #{sale.id.slice(0, 8)}</div>
          <div>DATA: {formatDateTime(sale.createdAt)}</div>
          <div>CLIENTE: {sale.customerName || "CONSUMIDOR FINAL"}</div>
        </div>

        <div className="border-y border-dashed border-black py-2 mb-4">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-dashed border-black">
                <th className="text-left font-normal pb-1">QTD x ITEM</th>
                <th className="text-right font-normal pb-1">TOTAL</th>
              </tr>
            </thead>
            <tbody>
              {sale.items?.map((item, idx) => (
                <tr key={idx}>
                  <td className="py-1 uppercase">{item.quantity}x {item.productName?.slice(0, 20)}</td>
                  <td className="text-right py-1">{formatCurrency(item.quantity * item.unitPrice)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mb-6 space-y-1">
          <div className="flex justify-between">
            <span>SUBTOTAL:</span>
            <span>{formatCurrency(sale.subtotal || 0)}</span>
          </div>
          {sale.discount ? (
            <div className="flex justify-between">
              <span>DESCONTO:</span>
              <span>- {formatCurrency(sale.discount)}</span>
            </div>
          ) : null}
          <div className="flex justify-between font-bold text-base mt-2 pt-2 border-t border-dashed border-black">
            <span>TOTAL:</span>
            <span>{formatCurrency(sale.total)}</span>
          </div>
        </div>

        <div className="mb-8">
          <div>PAGAMENTO: {paymentMethodLabels[sale.paymentMethod].toUpperCase()}</div>
          {sale.installments && sale.installments > 1 && (
            <div>PARCELAS: {sale.installments}x</div>
          )}
        </div>

        <div className="text-center mt-12 border-t pt-4 border-dashed border-black">
          Obrigado pela preferência!
        </div>
      </div>
    </AppShell>
  );
}
