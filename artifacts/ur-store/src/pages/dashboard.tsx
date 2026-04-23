import React from "react";
import { AppShell } from "@/components/AppShell";
import { KpiCard } from "@/components/ui/kpi-card";
import { formatCurrency } from "@/lib/formatters";
import { 
  useGetDashboardSummary, 
  useGetSalesTrend, 
  useGetTopProducts, 
  useGetRecentSales,
  useGetLowStockProducts,
  getGetDashboardSummaryQueryKey,
  getGetSalesTrendQueryKey,
  getGetTopProductsQueryKey,
  getGetRecentSalesQueryKey,
  getGetLowStockProductsQueryKey
} from "@workspace/api-client-react";
import { useAppContext } from "@/components/AppContext";
import { 
  DollarSign, 
  ShoppingCart, 
  TrendingUp, 
  CreditCard, 
  Users, 
  Package, 
  Clock, 
  AlertTriangle 
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";

export default function Dashboard() {
  const { activeStore } = useAppContext();
  const storeId = activeStore?.id || "";

  const { data: summary, isLoading: isSummaryLoading } = useGetDashboardSummary({ query: { enabled: !!storeId, queryKey: getGetDashboardSummaryQueryKey() } }
  );

  const { data: salesTrend, isLoading: isTrendLoading } = useGetSalesTrend({ query: { enabled: !!storeId, queryKey: getGetSalesTrendQueryKey() } }
  );

  const { data: topProducts, isLoading: isTopProductsLoading } = useGetTopProducts({ query: { enabled: !!storeId, queryKey: getGetTopProductsQueryKey() } }
  );

  const { data: recentSales, isLoading: isRecentSalesLoading } = useGetRecentSales({ query: { enabled: !!storeId, queryKey: getGetRecentSalesQueryKey() } }
  );

  const { data: lowStock, isLoading: isLowStockLoading } = useGetLowStockProducts({ query: { enabled: !!storeId, queryKey: getGetLowStockProductsQueryKey() } }
  );

  return (
    <AppShell>
      <div className="flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        </div>

        {/* KPIs */}
        {isSummaryLoading ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-[120px] rounded-xl" />)}
          </div>
        ) : summary ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <KpiCard 
              title="Vendas Hoje" 
              value={formatCurrency(summary.salesToday)} 
              icon={DollarSign} 
            />
            <KpiCard 
              title="Vendas do Mês" 
              value={formatCurrency(summary.salesMonth)} 
              icon={ShoppingCart} 
            />
            <KpiCard 
              title="Lucro do Mês" 
              value={formatCurrency(summary.profitMonth)} 
              icon={TrendingUp} 
            />
            <KpiCard 
              title="Despesas do Mês" 
              value={formatCurrency(summary.expensesMonth)} 
              icon={CreditCard} 
            />
            <KpiCard 
              title="Clientes" 
              value={summary.customerCount} 
              icon={Users} 
            />
            <KpiCard 
              title="Produtos Ativos" 
              value={summary.productCount} 
              icon={Package} 
            />
            <KpiCard 
              title="Vendas Pendentes" 
              value={summary.pendingSalesCount} 
              icon={Clock} 
            />
            <KpiCard 
              title="Estoque Baixo" 
              value={summary.lowStockCount} 
              icon={AlertTriangle} 
              className={summary.lowStockCount > 0 ? "border-amber-500/50 bg-amber-500/5 dark:bg-amber-500/10" : ""}
            />
          </div>
        ) : null}

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
          {/* Sales Trend Chart */}
          <Card className="col-span-4">
            <CardHeader>
              <CardTitle>Visão Geral de Vendas</CardTitle>
              <CardDescription>Receita diária nos últimos 30 dias</CardDescription>
            </CardHeader>
            <CardContent className="pl-2">
              {isTrendLoading ? (
                <Skeleton className="h-[300px] w-full" />
              ) : salesTrend && salesTrend.length > 0 ? (
                <div className="h-[300px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={salesTrend} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                      <XAxis 
                        dataKey="date" 
                        tickFormatter={(value) => {
                          try {
                            return format(parseISO(value), "dd/MM", { locale: ptBR });
                          } catch {
                            return value;
                          }
                        }}
                        tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
                        axisLine={false}
                        tickLine={false}
                        dy={10}
                      />
                      <YAxis 
                        tickFormatter={(value) => `R$${value}`} 
                        tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
                        axisLine={false}
                        tickLine={false}
                        dx={-10}
                      />
                      <Tooltip 
                        formatter={(value: number) => [formatCurrency(value), "Total"]}
                        labelFormatter={(label) => {
                          try {
                            return format(parseISO(label as string), "dd 'de' MMMM", { locale: ptBR });
                          } catch {
                            return label;
                          }
                        }}
                        contentStyle={{ backgroundColor: "hsl(var(--card))", borderColor: "hsl(var(--border))", borderRadius: "8px" }}
                      />
                      <Area type="monotone" dataKey="total" stroke="hsl(var(--primary))" strokeWidth={2} fillOpacity={1} fill="url(#colorTotal)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                  Sem dados suficientes
                </div>
              )}
            </CardContent>
          </Card>

          {/* Top Products */}
          <Card className="col-span-3">
            <CardHeader>
              <CardTitle>Produtos Mais Vendidos</CardTitle>
              <CardDescription>Por quantidade vendida neste mês</CardDescription>
            </CardHeader>
            <CardContent>
              {isTopProductsLoading ? (
                <Skeleton className="h-[300px] w-full" />
              ) : topProducts && topProducts.length > 0 ? (
                <div className="h-[300px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={topProducts} layout="vertical" margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="hsl(var(--border))" />
                      <XAxis type="number" hide />
                      <YAxis dataKey="productName" type="category" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "hsl(var(--foreground))" }} width={120} />
                      <Tooltip 
                        formatter={(value: number, name: string) => [value, name === "quantitySold" ? "Qtd. Vendida" : "Receita"]}
                        contentStyle={{ backgroundColor: "hsl(var(--card))", borderColor: "hsl(var(--border))", borderRadius: "8px" }}
                      />
                      <Bar dataKey="quantitySold" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} barSize={24} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                  Nenhuma venda registrada
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {/* Recent Sales */}
          <Card>
            <CardHeader>
              <CardTitle>Vendas Recentes</CardTitle>
            </CardHeader>
            <CardContent>
              {isRecentSalesLoading ? (
                <div className="space-y-4">
                  {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
                </div>
              ) : recentSales && recentSales.length > 0 ? (
                <div className="space-y-4">
                  {recentSales.map((sale) => (
                    <div key={sale.id} className="flex items-center justify-between border-b pb-2 last:border-0 last:pb-0">
                      <div>
                        <p className="text-sm font-medium">{sale.customerName || "Cliente não informado"}</p>
                        <p className="text-xs text-muted-foreground">
                          {format(parseISO(sale.createdAt), "dd/MM/yyyy HH:mm", { locale: ptBR })}
                        </p>
                      </div>
                      <div className="flex items-center gap-4">
                        <StatusBadge 
                          status={sale.status} 
                          label={sale.status === "paid" ? "Pago" : sale.status === "pending" ? "Pendente" : "Cancelado"}
                          variantMap={{ "paid": "success", "pending": "warning", "cancelled": "destructive" }}
                        />
                        <span className="font-bold">{formatCurrency(sale.total)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-4 text-center text-muted-foreground">Sem vendas recentes</div>
              )}
            </CardContent>
          </Card>

          {/* Low Stock */}
          <Card>
            <CardHeader>
              <CardTitle>Estoque Baixo</CardTitle>
            </CardHeader>
            <CardContent>
              {isLowStockLoading ? (
                <div className="space-y-4">
                  {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
                </div>
              ) : lowStock && lowStock.length > 0 ? (
                <div className="space-y-4">
                  {lowStock.map((product) => (
                    <div key={product.id} className="flex items-center justify-between border-b pb-2 last:border-0 last:pb-0">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-md bg-muted overflow-hidden flex-shrink-0">
                          {product.imageUrl ? (
                            <img src={product.imageUrl} alt={product.name} className="h-full w-full object-cover" />
                          ) : (
                            <div className="h-full w-full flex items-center justify-center"><Package className="h-5 w-5 text-muted-foreground" /></div>
                          )}
                        </div>
                        <div>
                          <p className="text-sm font-medium line-clamp-1">{product.name}</p>
                          <p className="text-xs text-muted-foreground">SKU: {product.sku}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-sm font-bold text-destructive">{product.stock}</span>
                        <span className="text-xs text-muted-foreground ml-1">/ min: {product.minStock || 0}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-4 text-center text-muted-foreground">Todos os produtos com estoque adequado</div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
