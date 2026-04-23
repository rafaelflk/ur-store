import React from "react";
import { AppShell } from "@/components/AppShell";
import { useAppContext } from "@/components/AppContext";
import { 
  useGetSale, 
  getGetSaleQueryKey,
  useUpdateSaleStatus
} from "@workspace/api-client-react";
import { useRoute, Link } from "wouter";
import { Button } from "@/components/ui/button";
import { formatCurrency, formatDateTime } from "@/lib/formatters";
import { StatusBadge } from "@/components/ui/status-badge";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { ArrowLeft, Printer, Receipt, CheckCircle, XCircle } from "lucide-react";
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
