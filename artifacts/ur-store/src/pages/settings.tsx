import React from "react";
import { AppShell } from "@/components/AppShell";
import { useAppContext } from "@/components/AppContext";
import { 
  useUpdateCurrentStore, 
  getGetActiveStoreQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { MaskedInput } from "@/components/ui/masked-input";
import { Copy, Store as StoreIcon } from "lucide-react";

const storeSettingsSchema = z.object({
  name: z.string().min(1, "Nome da loja é obrigatório"),
  logoUrl: z.string().url("URL inválida").optional().or(z.literal("")),
  address: z.string().optional(),
  phone: z.string().optional(),
  whatsapp: z.string().optional(),
  instagram: z.string().optional(),
  hours: z.string().optional(),
  primaryColor: z.string().optional(),
});

type StoreSettingsFormValues = z.infer<typeof storeSettingsSchema>;

export default function Settings() {
  const { activeStore, activeRole } = useAppContext();
  const storeId = activeStore?.id || "";
  const queryClient = useQueryClient();
  const isAdmin = activeRole === "admin";

  const updateStore = useUpdateCurrentStore();

  const form = useForm<StoreSettingsFormValues>({
    resolver: zodResolver(storeSettingsSchema),
    defaultValues: {
      name: activeStore?.name || "",
      logoUrl: activeStore?.logoUrl || "",
      address: activeStore?.address || "",
      phone: activeStore?.phone || "",
      whatsapp: activeStore?.whatsapp || "",
      instagram: activeStore?.instagram || "",
      hours: activeStore?.hours || "",
      primaryColor: activeStore?.primaryColor || "#6366f1",
    }
  });

  const onSubmit = async (data: StoreSettingsFormValues) => {
    try {
      await updateStore.mutateAsync({ data });
      toast.success("Configurações atualizadas com sucesso");
      queryClient.invalidateQueries({ queryKey: getGetActiveStoreQueryKey() });
      queryClient.invalidateQueries({ queryKey: ["/api/stores"] }); // Update topbar list
    } catch (e) {
      toast.error("Erro ao salvar configurações");
    }
  };

  const copyCode = () => {
    if (activeStore?.code) {
      navigator.clipboard.writeText(activeStore.code);
      toast.success("Código copiado para a área de transferência");
    }
  };

  if (!isAdmin) {
    return (
      <AppShell>
        <div className="flex flex-col items-center justify-center h-[60vh]">
          <StoreIcon className="h-12 w-12 text-muted-foreground mb-4" />
          <h2 className="text-2xl font-bold">Acesso Restrito</h2>
          <p className="text-muted-foreground">Apenas administradores podem acessar as configurações da loja.</p>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="flex flex-col gap-6 max-w-4xl mx-auto w-full">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Configurações da Loja</h1>
          <p className="text-muted-foreground mt-2">
            Gerencie as informações públicas e identidade visual da sua loja.
          </p>
        </div>

        <Card className="border-primary/20 shadow-md bg-gradient-to-r from-primary/5 to-transparent">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <StoreIcon className="h-5 w-5 text-primary" /> Compartilhe sua Loja
            </CardTitle>
            <CardDescription>
              Envie este código para sua equipe solicitar acesso à loja.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-4">
              <div className="bg-background border rounded-md px-4 py-3 font-mono text-xl tracking-widest flex-1 text-center font-bold">
                {activeStore?.code}
              </div>
              <Button onClick={copyCode} size="lg" className="shrink-0 gap-2">
                <Copy className="h-4 w-4" /> Copiar Código
              </Button>
            </div>
          </CardContent>
        </Card>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Informações Gerais</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Nome da Loja *</FormLabel>
                        <FormControl><Input {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="logoUrl"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>URL do Logotipo</FormLabel>
                        <FormControl><Input placeholder="https://..." {...field} /></FormControl>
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
                      <FormLabel>Endereço</FormLabel>
                      <FormControl><Input placeholder="Rua, Número, Bairro, Cidade - UF" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Contato e Redes Sociais</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                  <FormField
                    control={form.control}
                    name="instagram"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Instagram</FormLabel>
                        <FormControl><Input placeholder="@sua_loja" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="hours"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Horário de Funcionamento</FormLabel>
                        <FormControl><Input placeholder="Ex: Seg-Sex 09:00 as 18:00" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </CardContent>
              <CardFooter className="flex justify-end border-t pt-6">
                <Button type="submit" disabled={updateStore.isPending} size="lg">
                  {updateStore.isPending ? "Salvando..." : "Salvar Configurações"}
                </Button>
              </CardFooter>
            </Card>
          </form>
        </Form>
      </div>
    </AppShell>
  );
}
