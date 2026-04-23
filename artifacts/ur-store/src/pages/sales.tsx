import React, { useState } from "react";
import { AppShell } from "@/components/AppShell";
import { useAppContext } from "@/components/AppContext";
import { 
  useListSales, 
  getListSalesQueryKey,
  useCreateSale,
  useUpdateSaleStatus,
  Sale,
  CreateSaleInputPaymentMethod,
  CreateSaleInputStatus,
  useListProducts,
  useListCustomers,
  getListProductsQueryKey,
  getListCustomersQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { DataTable } from "@/components/ui/data-table";
import { Button } from "@/components/ui/button";
import { Plus, Eye, CheckCircle, XCircle, Trash2 } from "lucide-react";
import { formatCurrency, formatDateTime } from "@/lib/formatters";
import { StatusBadge } from "@/components/ui/status-badge";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";

const paymentMethodLabels: Record<string, string> = {
  cash: "Dinheiro",
  pix: "PIX",
  credit: "Cartão de Crédito",
  debit: "Cartão de Débito",
  term: "A Prazo",
};

const saleItemSchema = z.object({
  productId: z.string().min(1, "Selecione um produto"),
  quantity: z.coerce.number().min(1, "Quantidade deve ser maior que 0"),
  unitPrice: z.coerce.number().min(0, "Preço deve ser maior ou igual a 0"),
});

const saleSchema = z.object({
  customerId: z.string().optional(),
  items: z.array(saleItemSchema).min(1, "Adicione pelo menos um item"),
  discount: z.coerce.number().min(0).optional(),
  paymentMethod: z.nativeEnum(CreateSaleInputPaymentMethod),
  installments: z.coerce.number().min(1).optional(),
  status: z.nativeEnum(CreateSaleInputStatus).default(CreateSaleInputStatus.paid),
  notes: z.string().optional(),
});

type SaleFormValues = z.infer<typeof saleSchema>;

export default function Sales() {
  const { activeStore } = useAppContext();
  const storeId = activeStore?.id || "";
  const queryClient = useQueryClient();

  const [isSheetOpen, setIsSheetOpen] = useState(false);

  const { data: sales, isLoading } = useListSales({
    query: { enabled: !!storeId, queryKey: getListSalesQueryKey() }
  });

  const { data: products } = useListProducts({
    query: { enabled: !!storeId, queryKey: getListProductsQueryKey() }
  });

  const { data: customers } = useListCustomers({
    query: { enabled: !!storeId, queryKey: getListCustomersQueryKey() }
  });

  const createSale = useCreateSale();
  const updateStatus = useUpdateSaleStatus();

  const form = useForm<SaleFormValues>({
    resolver: zodResolver(saleSchema),
    defaultValues: {
      customerId: "none",
      items: [{ productId: "", quantity: 1, unitPrice: 0 }],
      discount: 0,
      paymentMethod: "pix",
      installments: 1,
      status: "paid",
      notes: ""
    }
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "items",
  });

  const watchItems = form.watch("items");
  const watchDiscount = form.watch("discount") || 0;
  const watchPaymentMethod = form.watch("paymentMethod");

  const subtotal = watchItems.reduce((acc, item) => acc + (item.quantity * item.unitPrice), 0);
  const total = Math.max(0, subtotal - watchDiscount);

  const openCreate = () => {
    form.reset({
      customerId: "none",
      items: [{ productId: "", quantity: 1, unitPrice: 0 }],
      discount: 0,
      paymentMethod: "pix",
      installments: 1,
      status: "paid",
      notes: ""
    });
    setIsSheetOpen(true);
  };

  const handleProductSelect = (index: number, productId: string) => {
    const product = products?.find(p => p.id === productId);
    if (product) {
      form.setValue(`items.${index}.unitPrice`, product.price);
    }
  };

  const onSubmit = async (data: SaleFormValues) => {
    try {
      await createSale.mutateAsync({ data: {
          ...data,
          customerId: data.customerId === "none" ? undefined : data.customerId,
          discount: data.discount || 0,
        }
      });
      toast.success("Venda registrada com sucesso");
      queryClient.invalidateQueries({ queryKey: getListSalesQueryKey() });
      setIsSheetOpen(false);
    } catch (e) {
      toast.error("Erro ao registrar venda");
    }
  };

  const handleStatusUpdate = async (id: string, status: "paid" | "cancelled") => {
    try {
      await updateStatus.mutateAsync({ saleId: id, data: { status } });
      toast.success("Status da venda atualizado");
      queryClient.invalidateQueries({ queryKey: getListSalesQueryKey() });
    } catch (e) {
      toast.error("Erro ao atualizar status");
    }
  };

  const columns = [
    {
      header: "Data",
      cell: (s: Sale) => <span className="text-sm">{formatDateTime(s.createdAt)}</span>
    },
    {
      header: "Cliente",
      cell: (s: Sale) => <span className="font-medium">{s.customerName || "Consumidor Final"}</span>
    },
    {
      header: "Pagamento",
      cell: (s: Sale) => (
        <div className="flex flex-col">
          <span className="text-sm">{paymentMethodLabels[s.paymentMethod]}</span>
          {s.installments && s.installments > 1 && (
            <span className="text-xs text-muted-foreground">{s.installments}x</span>
          )}
        </div>
      )
    },
    {
      header: "Total",
      cell: (s: Sale) => <span className="font-medium text-emerald-600 dark:text-emerald-400">{formatCurrency(s.total)}</span>
    },
    {
      header: "Status",
      cell: (s: Sale) => (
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
      cell: (s: Sale) => (
        <div className="flex items-center justify-end gap-2">
          {s.status === "pending" && (
            <Button variant="ghost" size="icon" onClick={() => handleStatusUpdate(s.id, "paid")} className="text-emerald-600">
              <CheckCircle className="h-4 w-4" />
            </Button>
          )}
          {s.status !== "cancelled" && (
            <Button variant="ghost" size="icon" onClick={() => handleStatusUpdate(s.id, "cancelled")} className="text-destructive">
              <XCircle className="h-4 w-4" />
            </Button>
          )}
          <Link href={`/sales/${s.id}`}>
            <Button variant="ghost" size="icon">
              <Eye className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      )
    }
  ];

  return (
    <AppShell>
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight">Vendas</h1>
        <Button onClick={openCreate} size="lg">
          <Plus className="mr-2 h-4 w-4" /> Nova Venda
        </Button>
      </div>

      <DataTable
        data={sales}
        columns={columns}
        isLoading={isLoading}
        emptyTitle="Nenhuma venda registrada"
        emptyDescription="Você ainda não registrou nenhuma venda na sua loja."
        emptyActionLabel="Nova Venda"
        onEmptyAction={openCreate}
      />

      <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
        <SheetContent className="sm:max-w-[600px] overflow-y-auto w-full">
          <SheetHeader>
            <SheetTitle>Nova Venda</SheetTitle>
            <SheetDescription>
              Registre uma nova venda no PDV.
            </SheetDescription>
          </SheetHeader>
          <div className="mt-6">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <FormField
                  control={form.control}
                  name="customerId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Cliente</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Consumidor Final" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="none">Consumidor Final</SelectItem>
                          {customers?.map(c => (
                            <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-medium">Itens</h3>
                    <Button type="button" variant="outline" size="sm" onClick={() => append({ productId: "", quantity: 1, unitPrice: 0 })}>
                      <Plus className="h-4 w-4 mr-2" /> Adicionar Item
                    </Button>
                  </div>
                  
                  {fields.map((field, index) => (
                    <Card key={field.id} className="bg-muted/50">
                      <CardContent className="p-4 flex flex-col gap-4">
                        <div className="flex items-start justify-between">
                          <FormField
                            control={form.control}
                            name={`items.${index}.productId`}
                            render={({ field: f }) => (
                              <FormItem className="flex-1 mr-4">
                                <FormLabel>Produto</FormLabel>
                                <Select 
                                  onValueChange={(val) => {
                                    f.onChange(val);
                                    handleProductSelect(index, val);
                                  }} 
                                  value={f.value}
                                >
                                  <FormControl>
                                    <SelectTrigger>
                                      <SelectValue placeholder="Selecione um produto" />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                    {products?.filter(p => p.active).map(p => (
                                      <SelectItem key={p.id} value={p.id}>
                                        {p.name} - {formatCurrency(p.price)}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          {fields.length > 1 && (
                            <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)} className="mt-8 text-destructive">
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <FormField
                            control={form.control}
                            name={`items.${index}.quantity`}
                            render={({ field: f }) => (
                              <FormItem>
                                <FormLabel>Quantidade</FormLabel>
                                <FormControl><Input type="number" min="1" {...f} /></FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name={`items.${index}.unitPrice`}
                            render={({ field: f }) => (
                              <FormItem>
                                <FormLabel>Preço Unitário (R$)</FormLabel>
                                <FormControl><Input type="number" step="0.01" min="0" {...f} /></FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                  {form.formState.errors.items?.root && (
                    <p className="text-sm font-medium text-destructive">{form.formState.errors.items.root.message}</p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="paymentMethod"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Forma de Pagamento</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Selecione" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {Object.entries(paymentMethodLabels).map(([key, label]) => (
                              <SelectItem key={key} value={key}>{label}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  {(watchPaymentMethod === "credit" || watchPaymentMethod === "term") && (
                    <FormField
                      control={form.control}
                      name="installments"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Parcelas</FormLabel>
                          <FormControl><Input type="number" min="1" max="12" {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="status"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Status do Pagamento</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Selecione" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="paid">Pago</SelectItem>
                            <SelectItem value="pending">Pendente</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="discount"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Desconto (R$)</FormLabel>
                        <FormControl><Input type="number" step="0.01" min="0" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="notes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Observações</FormLabel>
                      <FormControl><Textarea className="resize-none" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Card className="bg-primary/5 border-primary/20">
                  <CardContent className="p-6">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-muted-foreground">Subtotal</span>
                      <span className="font-medium">{formatCurrency(subtotal)}</span>
                    </div>
                    <div className="flex justify-between items-center mb-4">
                      <span className="text-muted-foreground">Desconto</span>
                      <span className="font-medium text-destructive">- {formatCurrency(watchDiscount)}</span>
                    </div>
                    <div className="flex justify-between items-center border-t border-primary/10 pt-4">
                      <span className="text-xl font-bold">Total</span>
                      <span className="text-2xl font-bold text-primary">{formatCurrency(total)}</span>
                    </div>
                  </CardContent>
                </Card>

                <div className="pt-4 flex justify-end">
                  <Button type="submit" size="lg" disabled={createSale.isPending || fields.length === 0 || total < 0}>
                    Finalizar Venda
                  </Button>
                </div>
              </form>
            </Form>
          </div>
        </SheetContent>
      </Sheet>
    </AppShell>
  );
}
