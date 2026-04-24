import React, { useState } from "react";
import { AppShell } from "@/components/AppShell";
import { useAppContext } from "@/components/AppContext";
import { 
  useListExpenses, 
  getListExpensesQueryKey,
  useCreateExpense,
  useUpdateExpense,
  useDeleteExpense,
  Expense,
  CreateExpenseInputCategory,
  CreateExpenseInputStatus
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { DataTable } from "@/components/ui/data-table";
import { Button } from "@/components/ui/button";
import { Plus, Edit, Trash2, Search } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/formatters";
import { StatusBadge } from "@/components/ui/status-badge";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

const expenseSchema = z.object({
  description: z.string().min(1, "Descrição é obrigatória"),
  category: z.nativeEnum(CreateExpenseInputCategory),
  amount: z.coerce.number().min(0.01, "Valor deve ser maior que 0"),
  dueDate: z.string().min(1, "Data de vencimento é obrigatória"),
  status: z.nativeEnum(CreateExpenseInputStatus).default(CreateExpenseInputStatus.pending),
  notes: z.string().optional(),
});

type ExpenseFormValues = z.infer<typeof expenseSchema>;

const categoryLabels: Record<string, string> = {
  rent: "Aluguel",
  energy: "Energia",
  water: "Água",
  payroll: "Funcionários",
  purchases: "Compras",
  other: "Outras",
};

export default function Expenses() {
  const { activeStore } = useAppContext();
  const storeId = activeStore?.id || "";
  const queryClient = useQueryClient();

  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [search, setSearch] = useState("");

  const { data: expenses, isLoading } = useListExpenses({
    query: { enabled: !!storeId, queryKey: getListExpensesQueryKey() }
  });

  const createExpense = useCreateExpense();
  const updateExpense = useUpdateExpense();
  const deleteExpense = useDeleteExpense();

  const form = useForm<ExpenseFormValues>({
    resolver: zodResolver(expenseSchema),
    defaultValues: {
      description: "", category: "other", amount: 0, dueDate: new Date().toISOString().split('T')[0], status: "pending", notes: ""
    }
  });

  const openCreate = () => {
    setEditingExpense(null);
    form.reset({ description: "", category: "other", amount: 0, dueDate: new Date().toISOString().split('T')[0], status: "pending", notes: "" });
    setIsSheetOpen(true);
  };

  const openEdit = (expense: Expense) => {
    setEditingExpense(expense);
    form.reset({
      description: expense.description,
      category: expense.category,
      amount: expense.amount,
      dueDate: expense.dueDate.split('T')[0],
      status: expense.status,
      notes: expense.notes || "",
    });
    setIsSheetOpen(true);
  };

  const onSubmit = async (data: ExpenseFormValues) => {
    try {
      // Ensure date format is YYYY-MM-DD
      const formattedData = {
        ...data,
        dueDate: new Date(data.dueDate).toISOString()
      };

      if (editingExpense) {
        await updateExpense.mutateAsync({ expenseId: editingExpense.id, data: formattedData
        });
        toast.success("Despesa atualizada com sucesso");
      } else {
        await createExpense.mutateAsync({ data: formattedData
        });
        toast.success("Despesa registrada com sucesso");
      }
      queryClient.invalidateQueries({ queryKey: getListExpensesQueryKey() });
      setIsSheetOpen(false);
    } catch (e) {
      toast.error("Erro ao salvar despesa");
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteExpense.mutateAsync({ expenseId: id });
      toast.success("Despesa excluída");
      queryClient.invalidateQueries({ queryKey: getListExpensesQueryKey() });
    } catch (e) {
      toast.error("Erro ao excluir despesa");
    }
  };

  const filtered = (expenses || []).filter((e) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      e.description.toLowerCase().includes(q) ||
      (e.category || "").toLowerCase().includes(q)
    );
  });

  const columns = [
    {
      header: "Descrição",
      cell: (e: Expense) => (
        <div>
          <div className="font-medium">{e.description}</div>
          <div className="text-xs text-muted-foreground">{categoryLabels[e.category] || e.category}</div>
        </div>
      )
    },
    {
      header: "Valor",
      cell: (e: Expense) => <span className="font-medium">{formatCurrency(e.amount)}</span>
    },
    {
      header: "Vencimento",
      cell: (e: Expense) => <span className="text-sm">{formatDate(e.dueDate)}</span>
    },
    {
      header: "Status",
      cell: (e: Expense) => (
        <StatusBadge 
          status={e.status} 
          label={e.status === "paid" ? "Pago" : "Pendente"} 
          variantMap={{ paid: "success", pending: "warning" }} 
        />
      )
    },
    {
      header: "",
      className: "text-right",
      cell: (e: Expense) => (
        <div className="flex items-center justify-end gap-2">
          <Button variant="ghost" size="icon" onClick={() => openEdit(e)}>
            <Edit className="h-4 w-4" />
          </Button>
          <ConfirmDialog
            title="Excluir Despesa"
            description={`Tem certeza que deseja excluir a despesa "${e.description}"?`}
            onConfirm={() => handleDelete(e.id)}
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
        <h1 className="text-3xl font-bold tracking-tight">Despesas</h1>
        <Button onClick={openCreate}>
          <Plus className="mr-2 h-4 w-4" /> Nova Despesa
        </Button>
      </div>

      <div className="relative w-full max-w-sm">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por descrição ou categoria..."
          className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 pl-8 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
        />
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        isLoading={isLoading}
        emptyTitle="Nenhuma despesa cadastrada"
        emptyDescription="Mantenha o controle financeiro da sua loja registrando suas despesas."
        emptyActionLabel="Nova Despesa"
        onEmptyAction={openCreate}
      />

      <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
        <SheetContent className="sm:max-w-md overflow-y-auto">
          <SheetHeader>
            <SheetTitle>{editingExpense ? "Editar Despesa" : "Nova Despesa"}</SheetTitle>
            <SheetDescription>
              Preencha os detalhes da despesa abaixo.
            </SheetDescription>
          </SheetHeader>
          <div className="mt-6">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Descrição *</FormLabel>
                      <FormControl><Input placeholder="Ex: Conta de Luz" {...field} /></FormControl>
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
                        <FormLabel>Categoria *</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Selecione" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {Object.entries(categoryLabels).map(([key, label]) => (
                              <SelectItem key={key} value={key}>{label}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="amount"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Valor (R$) *</FormLabel>
                        <FormControl><Input type="number" step="0.01" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="dueDate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Vencimento *</FormLabel>
                        <FormControl><Input type="date" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="status"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Status *</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Selecione" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="pending">Pendente</SelectItem>
                            <SelectItem value="paid">Pago</SelectItem>
                          </SelectContent>
                        </Select>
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
                <div className="pt-4 flex justify-end">
                  <Button type="submit" disabled={createExpense.isPending || updateExpense.isPending}>
                    {editingExpense ? "Salvar Alterações" : "Criar Despesa"}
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
