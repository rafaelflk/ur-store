import React from "react";
import { AppShell } from "@/components/AppShell";
import { useAppContext } from "@/components/AppContext";
import { 
  useGetCustomer, 
  getGetCustomerQueryKey,
} from "@workspace/api-client-react";
import { useRoute, Link } from "wouter";
import { Button } from "@/components/ui/button";
import { formatCurrency, formatDateTime, maskCPF_CNPJ, maskPhone, formatDate } from "@/lib/formatters";
import { StatusBadge } from "@/components/ui/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, User, Phone, MapPin, Mail, FileText, ShoppingBag } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { DataTable } from "@/components/ui/data-table";

export default function CustomerDetail() {
  const [, params] = useRoute("/customers/:id");
  const customerId = params?.id || "";
  const { activeStore } = useAppContext();
  const storeId = activeStore?.id || "";

  const { data: customer, isLoading } = useGetCustomer(customerId, {
    query: { enabled: !!customerId && !!storeId, queryKey: getGetCustomerQueryKey(customerId) }
  });

  if (isLoading) {
    return (
      <AppShell>
        <div className="space-y-6">
          <Skeleton className="h-10 w-48" />
          <div className="grid md:grid-cols-3 gap-6">
            <Skeleton className="h-[300px] w-full" />
            <Skeleton className="h-[400px] w-full md:col-span-2" />
          </div>
        </div>
      </AppShell>
    );
  }

  if (!customer) {
    return (
      <AppShell>
        <div className="flex flex-col items-center justify-center h-[50vh]">
          <h2 className="text-2xl font-bold">Cliente não encontrado</h2>
          <Link href="/customers">
            <Button variant="link" className="mt-4">Voltar para clientes</Button>
          </Link>
        </div>
      </AppShell>
    );
  }

  const salesColumns = [
    {
      header: "Data",
      cell: (s: any) => <span className="text-sm">{formatDateTime(s.createdAt)}</span>
    },
    {
      header: "Total",
      cell: (s: any) => <span className="font-medium">{formatCurrency(s.total)}</span>
    },
    {
      header: "Status",
      cell: (s: any) => (
        <StatusBadge 
          status={s.status} 
          label={s.status === "paid" ? "Pago" : s.status === "pending" ? "Pendente" : "Cancelado"} 
          variantMap={{ paid: "success", pending: "warning", cancelled: "destructive" }} 
        />
      )
    },
    {
      header: "",
      className: "text-right",
      cell: (s: any) => (
        <Link href={`/sales/${s.id}`}>
          <Button variant="ghost" size="sm">Ver Venda</Button>
        </Link>
      )
    }
  ];

  return (
    <AppShell>
      <div className="flex flex-col gap-6 max-w-6xl mx-auto w-full">
        <div className="flex items-center gap-4">
          <Link href="/customers">
            <Button variant="outline" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">{customer.name}</h1>
            <p className="text-muted-foreground mt-1">Cliente desde {formatDate(customer.createdAt)}</p>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <User className="h-5 w-5 text-primary" /> Perfil
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {customer.document && (
                  <div>
                    <div className="text-sm text-muted-foreground">CPF / CNPJ</div>
                    <div className="font-medium">{maskCPF_CNPJ(customer.document)}</div>
                  </div>
                )}
                
                {customer.whatsapp && (
                  <div>
                    <div className="text-sm text-muted-foreground flex items-center gap-1"><Phone className="h-3 w-3"/> WhatsApp</div>
                    <div className="font-medium">{maskPhone(customer.whatsapp)}</div>
                  </div>
                )}

                {customer.phone && !customer.whatsapp && (
                  <div>
                    <div className="text-sm text-muted-foreground flex items-center gap-1"><Phone className="h-3 w-3"/> Telefone</div>
                    <div className="font-medium">{maskPhone(customer.phone)}</div>
                  </div>
                )}

                {customer.email && (
                  <div>
                    <div className="text-sm text-muted-foreground flex items-center gap-1"><Mail className="h-3 w-3"/> E-mail</div>
                    <div className="font-medium">{customer.email}</div>
                  </div>
                )}

                {customer.address && (
                  <div>
                    <div className="text-sm text-muted-foreground flex items-center gap-1"><MapPin className="h-3 w-3"/> Endereço</div>
                    <div className="font-medium">{customer.address}</div>
                  </div>
                )}

                {customer.birthDate && (
                  <div>
                    <div className="text-sm text-muted-foreground">Data de Nascimento</div>
                    <div className="font-medium">{formatDate(customer.birthDate)}</div>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="bg-primary/5 border-primary/20">
              <CardHeader>
                <CardTitle className="text-lg">Resumo Financeiro</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-primary mb-1">
                  {formatCurrency(customer.totalSpent || 0)}
                </div>
                <div className="text-sm text-muted-foreground">Total gasto na loja</div>
              </CardContent>
            </Card>

            {customer.notes && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <FileText className="h-5 w-5 text-muted-foreground" /> Observações
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm whitespace-pre-wrap">{customer.notes}</p>
                </CardContent>
              </Card>
            )}
          </div>

          <div className="md:col-span-2 space-y-6">
            <Card className="h-full">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <ShoppingBag className="h-5 w-5 text-primary" /> Histórico de Compras
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <DataTable
                  data={customer.sales}
                  columns={salesColumns}
                  isLoading={false}
                  emptyTitle="Nenhuma compra registrada"
                  emptyDescription="Este cliente ainda não realizou nenhuma compra na sua loja."
                />
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
