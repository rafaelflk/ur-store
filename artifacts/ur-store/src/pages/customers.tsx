import React, { useState } from "react";
import { AppShell } from "@/components/AppShell";
import { useAppContext } from "@/components/AppContext";
import { 
  useListCustomers, 
  getListCustomersQueryKey,
  useCreateCustomer,
  useUpdateCustomer,
  useDeleteCustomer,
  Customer
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { DataTable } from "@/components/ui/data-table";
import { Button } from "@/components/ui/button";
import { Plus, Edit, Trash2, Eye } from "lucide-react";
import { formatCurrency, maskCPF_CNPJ, maskPhone } from "@/lib/formatters";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { MaskedInput } from "@/components/ui/masked-input";
import { Link } from "wouter";

const customerSchema = z.object({
  name: z.string().min(1, "Nome é obrigatório"),
  document: z.string().optional(),
  phone: z.string().optional(),
  whatsapp: z.string().optional(),
  email: z.string().email("Email inválido").optional().or(z.literal("")),
  address: z.string().optional(),
  notes: z.string().optional(),
});

type CustomerFormValues = z.infer<typeof customerSchema>;

export default function Customers() {
  const { activeStore } = useAppContext();
  const storeId = activeStore?.id || "";
  const queryClient = useQueryClient();

  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);

  const { data: customers, isLoading } = useListCustomers({
    query: { enabled: !!storeId, queryKey: getListCustomersQueryKey() }
  });

  const createCustomer = useCreateCustomer();
  const updateCustomer = useUpdateCustomer();
  const deleteCustomer = useDeleteCustomer();

  const form = useForm<CustomerFormValues>({
    resolver: zodResolver(customerSchema),
    defaultValues: {
      name: "", document: "", phone: "", whatsapp: "", email: "", address: "", notes: ""
    }
  });

  const openCreate = () => {
    setEditingCustomer(null);
    form.reset({ name: "", document: "", phone: "", whatsapp: "", email: "", address: "", notes: "" });
    setIsSheetOpen(true);
  };

  const openEdit = (customer: Customer) => {
    setEditingCustomer(customer);
    form.reset({
      name: customer.name,
      document: customer.document || "",
      phone: customer.phone || "",
      whatsapp: customer.whatsapp || "",
      email: customer.email || "",
      address: customer.address || "",
      notes: customer.notes || "",
    });
    setIsSheetOpen(true);
  };

  const onSubmit = async (data: CustomerFormValues) => {
    try {
      if (editingCustomer) {
        await updateCustomer.mutateAsync({ customerId: editingCustomer.id, data });
        toast.success("Cliente atualizado com sucesso");
      } else {
        await createCustomer.mutateAsync({ data });
        toast.success("Cliente criado com sucesso");
      }
      queryClient.invalidateQueries({ queryKey: getListCustomersQueryKey() });
      setIsSheetOpen(false);
    } catch (e) {
      toast.error("Erro ao salvar cliente");
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteCustomer.mutateAsync({ customerId: id });
      toast.success("Cliente excluído");
      queryClient.invalidateQueries({ queryKey: getListCustomersQueryKey() });
    } catch (e) {
      toast.error("Erro ao excluir cliente");
    }
  };

  const columns = [
    {
      header: "Nome",
      cell: (c: Customer) => <div className="font-medium">{c.name}</div>
    },
    {
      header: "Contato",
      cell: (c: Customer) => (
        <div className="flex flex-col text-sm">
          {c.whatsapp ? maskPhone(c.whatsapp) : c.phone ? maskPhone(c.phone) : "-"}
          <span className="text-xs text-muted-foreground">{c.email}</span>
        </div>
      )
    },
    {
      header: "CPF/CNPJ",
      cell: (c: Customer) => <span className="text-sm">{c.document ? maskCPF_CNPJ(c.document) : "-"}</span>
    },
    {
      header: "Total Gasto",
      cell: (c: Customer) => <span className="font-medium text-emerald-600 dark:text-emerald-400">{formatCurrency(c.totalSpent || 0)}</span>
    },
    {
      header: "",
      className: "text-right",
      cell: (c: Customer) => (
        <div className="flex items-center justify-end gap-2">
          <Link href={`/customers/${c.id}`}>
            <Button variant="ghost" size="icon">
              <Eye className="h-4 w-4" />
            </Button>
          </Link>
          <Button variant="ghost" size="icon" onClick={() => openEdit(c)}>
            <Edit className="h-4 w-4" />
          </Button>
          <ConfirmDialog
            title="Excluir Cliente"
            description={`Tem certeza que deseja excluir o cliente "${c.name}"?`}
            onConfirm={() => handleDelete(c.id)}
            variant="destructive"
            trigger={
              <Button variant="ghost" size="icon" className="text-destructive">
                <Trash2 className="h-4 w-4" />
              </Button>
            }
          />
        </div>
      )
    }
  ];

  return (
    <AppShell>
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight">Clientes</h1>
        <Button onClick={openCreate}>
          <Plus className="mr-2 h-4 w-4" /> Novo Cliente
        </Button>
      </div>

      <DataTable
        data={customers}
        columns={columns}
        isLoading={isLoading}
        emptyTitle="Nenhum cliente cadastrado"
        emptyDescription="Você ainda não possui clientes. Comece adicionando seu primeiro cliente."
        emptyActionLabel="Novo Cliente"
        onEmptyAction={openCreate}
      />

      <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
        <SheetContent className="sm:max-w-md overflow-y-auto">
          <SheetHeader>
            <SheetTitle>{editingCustomer ? "Editar Cliente" : "Novo Cliente"}</SheetTitle>
            <SheetDescription>
              Preencha os detalhes do cliente abaixo.
            </SheetDescription>
          </SheetHeader>
          <div className="mt-6">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nome Completo *</FormLabel>
                      <FormControl><Input {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="document"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>CPF / CNPJ</FormLabel>
                      <FormControl>
                        <MaskedInput maskType="cpf_cnpj" placeholder="000.000.000-00" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="whatsapp"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>WhatsApp</FormLabel>
                        <FormControl>
                          <MaskedInput maskType="phone" placeholder="(00) 00000-0000" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="phone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Telefone Fixo</FormLabel>
                        <FormControl>
                          <MaskedInput maskType="phone" placeholder="(00) 0000-0000" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>E-mail</FormLabel>
                      <FormControl><Input type="email" placeholder="email@exemplo.com" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="address"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Endereço Completo</FormLabel>
                      <FormControl><Input placeholder="Rua, número, bairro..." {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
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
                <div className="pt-4 flex justify-end">
                  <Button type="submit" disabled={createCustomer.isPending || updateCustomer.isPending}>
                    {editingCustomer ? "Salvar Alterações" : "Criar Cliente"}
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
