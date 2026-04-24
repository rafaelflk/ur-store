import React, { useState } from "react";
import { AppShell } from "@/components/AppShell";
import { useAppContext } from "@/components/AppContext";
import { 
  useListSuppliers, 
  getListSuppliersQueryKey,
  useCreateSupplier,
  useUpdateSupplier,
  useDeleteSupplier,
  Supplier
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { DataTable } from "@/components/ui/data-table";
import { Button } from "@/components/ui/button";
import { Plus, Edit, Trash2, Search } from "lucide-react";
import { maskCPF_CNPJ, maskPhone } from "@/lib/formatters";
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

const supplierSchema = z.object({
  name: z.string().min(1, "Razão Social / Nome é obrigatório"),
  tradeName: z.string().optional(),
  document: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email("Email inválido").optional().or(z.literal("")),
  address: z.string().optional(),
  productsSupplied: z.string().optional(),
});

type SupplierFormValues = z.infer<typeof supplierSchema>;

export default function Suppliers() {
  const { activeStore } = useAppContext();
  const storeId = activeStore?.id || "";
  const queryClient = useQueryClient();

  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  const [search, setSearch] = useState("");

  const { data: suppliers, isLoading } = useListSuppliers({
    query: { enabled: !!storeId, queryKey: getListSuppliersQueryKey() }
  });

  const createSupplier = useCreateSupplier();
  const updateSupplier = useUpdateSupplier();
  const deleteSupplier = useDeleteSupplier();

  const form = useForm<SupplierFormValues>({
    resolver: zodResolver(supplierSchema),
    defaultValues: {
      name: "", tradeName: "", document: "", phone: "", email: "", address: "", productsSupplied: ""
    }
  });

  const openCreate = () => {
    setEditingSupplier(null);
    form.reset({ name: "", tradeName: "", document: "", phone: "", email: "", address: "", productsSupplied: "" });
    setIsSheetOpen(true);
  };

  const openEdit = (supplier: Supplier) => {
    setEditingSupplier(supplier);
    form.reset({
      name: supplier.name,
      tradeName: supplier.tradeName || "",
      document: supplier.document || "",
      phone: supplier.phone || "",
      email: supplier.email || "",
      address: supplier.address || "",
      productsSupplied: supplier.productsSupplied || "",
    });
    setIsSheetOpen(true);
  };

  const onSubmit = async (data: SupplierFormValues) => {
    try {
      if (editingSupplier) {
        await updateSupplier.mutateAsync({ supplierId: editingSupplier.id, data });
        toast.success("Fornecedor atualizado com sucesso");
      } else {
        await createSupplier.mutateAsync({ data });
        toast.success("Fornecedor criado com sucesso");
      }
      queryClient.invalidateQueries({ queryKey: getListSuppliersQueryKey() });
      setIsSheetOpen(false);
    } catch (e) {
      toast.error("Erro ao salvar fornecedor");
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteSupplier.mutateAsync({ supplierId: id });
      toast.success("Fornecedor excluído");
      queryClient.invalidateQueries({ queryKey: getListSuppliersQueryKey() });
    } catch (e) {
      toast.error("Erro ao excluir fornecedor");
    }
  };

  const filtered = (suppliers || []).filter((s) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      s.name.toLowerCase().includes(q) ||
      (s.tradeName || "").toLowerCase().includes(q) ||
      (s.email || "").toLowerCase().includes(q) ||
      (s.document || "").includes(q)
    );
  });

  const columns = [
    {
      header: "Fornecedor",
      cell: (s: Supplier) => (
        <div>
          <div className="font-medium">{s.tradeName || s.name}</div>
          {s.tradeName && <div className="text-xs text-muted-foreground">{s.name}</div>}
        </div>
      )
    },
    {
      header: "Contato",
      cell: (s: Supplier) => (
        <div className="flex flex-col text-sm">
          {s.phone ? maskPhone(s.phone) : "-"}
          <span className="text-xs text-muted-foreground">{s.email}</span>
        </div>
      )
    },
    {
      header: "CNPJ/CPF",
      cell: (s: Supplier) => <span className="text-sm">{s.document ? maskCPF_CNPJ(s.document) : "-"}</span>
    },
    {
      header: "Produtos Fornecidos",
      cell: (s: Supplier) => <span className="text-sm line-clamp-1">{s.productsSupplied || "-"}</span>
    },
    {
      header: "",
      className: "text-right",
      cell: (s: Supplier) => (
        <div className="flex items-center justify-end gap-2">
          <Button variant="ghost" size="icon" onClick={() => openEdit(s)}>
            <Edit className="h-4 w-4" />
          </Button>
          <ConfirmDialog
            title="Excluir Fornecedor"
            description={`Tem certeza que deseja excluir o fornecedor "${s.name}"?`}
            onConfirm={() => handleDelete(s.id)}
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
        <h1 className="text-3xl font-bold tracking-tight">Fornecedores</h1>
        <Button onClick={openCreate}>
          <Plus className="mr-2 h-4 w-4" /> Novo Fornecedor
        </Button>
      </div>

      <div className="relative w-full max-w-sm">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por nome, e-mail, CNPJ..."
          className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 pl-8 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
        />
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        isLoading={isLoading}
        emptyTitle="Nenhum fornecedor cadastrado"
        emptyDescription="Comece adicionando os fornecedores da sua loja."
        emptyActionLabel="Novo Fornecedor"
        onEmptyAction={openCreate}
      />

      <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
        <SheetContent className="sm:max-w-md overflow-y-auto">
          <SheetHeader>
            <SheetTitle>{editingSupplier ? "Editar Fornecedor" : "Novo Fornecedor"}</SheetTitle>
            <SheetDescription>
              Preencha os detalhes do fornecedor abaixo.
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
                      <FormLabel>Razão Social / Nome *</FormLabel>
                      <FormControl><Input {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="tradeName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nome Fantasia</FormLabel>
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
                      <FormLabel>CNPJ / CPF</FormLabel>
                      <FormControl>
                        <MaskedInput maskType="cpf_cnpj" placeholder="00.000.000/0000-00" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="phone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Telefone / WhatsApp</FormLabel>
                        <FormControl>
                          <MaskedInput maskType="phone" placeholder="(00) 00000-0000" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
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
                </div>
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
                  name="productsSupplied"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Produtos Fornecidos</FormLabel>
                      <FormControl><Textarea className="resize-none" placeholder="Ex: Camisetas, Bonés..." {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="pt-4 flex justify-end">
                  <Button type="submit" disabled={createSupplier.isPending || updateSupplier.isPending}>
                    {editingSupplier ? "Salvar Alterações" : "Criar Fornecedor"}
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
