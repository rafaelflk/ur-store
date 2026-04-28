import React, { useState } from "react";
import { AppShell } from "@/components/AppShell";
import { useAppContext } from "@/components/AppContext";
import { 
  useListProducts, 
  getListProductsQueryKey,
  useCreateProduct,
  useUpdateProduct,
  useDeleteProduct,
  useListSuppliers,
  getListSuppliersQueryKey,
  Product
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { DataTable } from "@/components/ui/data-table";
import { Button } from "@/components/ui/button";
import { Plus, Edit, Trash2, Package, Search } from "lucide-react";
import { formatCurrency } from "@/lib/formatters";
import { StatusBadge } from "@/components/ui/status-badge";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { useForm, useController } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ImageUpload } from "@/components/ui/image-upload";

const productSchema = z.object({
  name: z.string().min(1, "Nome é obrigatório"),
  sku: z.string().min(1, "SKU é obrigatório"),
  category: z.string().optional(),
  brand: z.string().optional(),
  supplierId: z.string().optional(),
  cost: z.coerce.number().min(0).optional(),
  price: z.coerce.number().min(0, "Preço deve ser maior ou igual a 0"),
  stock: z.coerce.number().min(0).optional(),
  minStock: z.coerce.number().min(0).optional(),
  imageUrl: z.string().optional().nullable(),
  description: z.string().optional(),
  active: z.boolean().default(true),
});

type ProductFormValues = z.infer<typeof productSchema>;

export default function Products() {
  const { activeStore } = useAppContext();
  const storeId = activeStore?.id || "";
  const queryClient = useQueryClient();

  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [search, setSearch] = useState("");

  const { data: products, isLoading } = useListProducts({
    query: { enabled: !!storeId, queryKey: getListProductsQueryKey() }
  });

  const { data: suppliers } = useListSuppliers({ query: { enabled: !!storeId, queryKey: getListSuppliersQueryKey() } });

  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const deleteProduct = useDeleteProduct();

  const form = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: "", sku: "", category: "", brand: "", cost: 0, price: 0, stock: 0, minStock: 0, imageUrl: "", description: "", active: true
    }
  });

  const openCreate = () => {
    setEditingProduct(null);
    form.reset({ name: "", sku: "", category: "", brand: "", cost: 0, price: 0, stock: 0, minStock: 0, imageUrl: "", description: "", active: true });
    setIsSheetOpen(true);
  };

  const openEdit = (product: Product) => {
    setEditingProduct(product);
    form.reset({
      name: product.name,
      sku: product.sku,
      category: product.category || "",
      brand: product.brand || "",
      supplierId: product.supplierId || "",
      cost: product.cost || 0,
      price: product.price,
      stock: product.stock,
      minStock: product.minStock || 0,
      imageUrl: product.imageUrl || "",
      description: product.description || "",
      active: product.active,
    });
    setIsSheetOpen(true);
  };

  const onSubmit = async (data: ProductFormValues) => {
    try {
      if (editingProduct) {
        await updateProduct.mutateAsync({ productId: editingProduct.id, data: {
            ...data,
            supplierId: data.supplierId || undefined,
          }
        });
        toast.success("Produto atualizado com sucesso");
      } else {
        await createProduct.mutateAsync({ data: {
            ...data,
            supplierId: data.supplierId || undefined,
          }
        });
        toast.success("Produto criado com sucesso");
      }
      queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
      setIsSheetOpen(false);
    } catch (e) {
      toast.error("Erro ao salvar produto");
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteProduct.mutateAsync({ productId: id });
      toast.success("Produto excluído");
      queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
    } catch (e) {
      toast.error("Erro ao excluir produto");
    }
  };

  const filtered = (products || []).filter((p) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return p.name.toLowerCase().includes(q) || (p.sku || "").toLowerCase().includes(q) || (p.category || "").toLowerCase().includes(q);
  });

  const columns = [
    {
      header: "Produto",
      cell: (p: Product) => (
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-md bg-muted overflow-hidden flex-shrink-0">
            {p.imageUrl ? (
              <img src={p.imageUrl} alt={p.name} className="h-full w-full object-cover" />
            ) : (
              <div className="h-full w-full flex items-center justify-center">
                <Package className="h-5 w-5 text-muted-foreground" />
              </div>
            )}
          </div>
          <div>
            <p className="font-medium">{p.name}</p>
            <p className="text-xs text-muted-foreground">SKU: {p.sku}</p>
          </div>
        </div>
      )
    },
    {
      header: "Preço",
      cell: (p: Product) => formatCurrency(p.price)
    },
    {
      header: "Estoque",
      cell: (p: Product) => (
        <div className="flex flex-col">
          <span className="font-medium">{p.stock}</span>
          {p.minStock !== undefined && p.stock <= p.minStock && (
            <span className="text-xs text-destructive font-medium">Estoque Baixo</span>
          )}
        </div>
      )
    },
    {
      header: "Status",
      cell: (p: Product) => (
        <StatusBadge 
          status={p.active ? "active" : "inactive"} 
          label={p.active ? "Ativo" : "Inativo"} 
          variantMap={{ active: "success", inactive: "neutral" }} 
        />
      )
    },
    {
      header: "",
      className: "text-right",
      cell: (p: Product) => (
        <div className="flex items-center justify-end gap-2">
          <Button variant="ghost" size="icon" onClick={() => openEdit(p)}>
            <Edit className="h-4 w-4" />
          </Button>
          <ConfirmDialog
            title="Excluir Produto"
            description={`Tem certeza que deseja excluir o produto "${p.name}"? Esta ação não pode ser desfeita.`}
            onConfirm={() => handleDelete(p.id)}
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
        <h1 className="text-3xl font-bold tracking-tight">Produtos</h1>
        <Button onClick={openCreate}>
          <Plus className="mr-2 h-4 w-4" /> Novo Produto
        </Button>
      </div>

      <div className="relative w-full max-w-sm">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por nome, SKU, categoria..."
          className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 pl-8 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
        />
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        isLoading={isLoading}
        emptyTitle="Nenhum produto cadastrado"
        emptyDescription="Você ainda não possui produtos. Comece adicionando seu primeiro produto."
        emptyActionLabel="Novo Produto"
        onEmptyAction={openCreate}
      />

      <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
        <SheetContent className="sm:max-w-md overflow-y-auto">
          <SheetHeader>
            <SheetTitle>{editingProduct ? "Editar Produto" : "Novo Produto"}</SheetTitle>
            <SheetDescription>
              Preencha os detalhes do produto abaixo.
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
                      <FormLabel>Nome do Produto *</FormLabel>
                      <FormControl><Input {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="sku"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>SKU (Código) *</FormLabel>
                      <FormControl><Input {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="category"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Categoria</FormLabel>
                        <FormControl><Input {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="brand"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Marca</FormLabel>
                        <FormControl><Input {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={form.control}
                  name="supplierId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Fornecedor</FormLabel>
                      <FormControl>
                        <select
                          {...field}
                          className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                        >
                          <option value="">Nenhum</option>
                          {(suppliers || []).map((s) => (
                            <option key={s.id} value={s.id}>{s.name}</option>
                          ))}
                        </select>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="cost"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Custo (R$)</FormLabel>
                        <FormControl><Input type="number" step="0.01" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="price"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Preço de Venda (R$) *</FormLabel>
                        <FormControl><Input type="number" step="0.01" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="stock"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Estoque Atual</FormLabel>
                        <FormControl><Input type="number" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="minStock"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Estoque Mínimo</FormLabel>
                        <FormControl><Input type="number" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={form.control}
                  name="imageUrl"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Foto do Produto</FormLabel>
                      <FormControl>
                        <ImageUpload
                          value={field.value ?? null}
                          onChange={field.onChange}
                          label="Foto do Produto"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Descrição</FormLabel>
                      <FormControl><Textarea className="resize-none" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="active"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">Produto Ativo</FormLabel>
                        <div className="text-sm text-muted-foreground">
                          Produtos inativos não aparecem no PDV.
                        </div>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <div className="pt-4 flex justify-end">
                  <Button type="submit" disabled={createProduct.isPending || updateProduct.isPending}>
                    {editingProduct ? "Salvar Alterações" : "Criar Produto"}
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
