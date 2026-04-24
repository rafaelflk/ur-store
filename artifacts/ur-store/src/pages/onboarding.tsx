import React, { useState } from "react";
import { useLocation } from "wouter";
import { useUser, useClerk } from "@clerk/react";
import {
  useCreateStore,
  useRequestJoinStore,
  useListMyStores,
  useSetActiveStore,
  getListMyStoresQueryKey,
  getGetActiveStoreQueryKey,
  StoreMembership,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Store, LogOut, CheckCircle2, ChevronDown, Plus, Users, ArrowRight } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";

const roleLabel: Record<string, string> = {
  admin: "Admin",
  manager: "Gerente",
  seller: "Vendedor",
};

export default function Onboarding() {
  const { user } = useUser();
  const { signOut } = useClerk();
  const logout = () => signOut();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();

  const createStoreMutation = useCreateStore();
  const joinStoreMutation = useRequestJoinStore();
  const setActiveStoreMutation = useSetActiveStore();

  const { data: myStores, isLoading: isLoadingStores } = useListMyStores({
    query: { queryKey: getListMyStoresQueryKey() }
  });

  const hasStores = !isLoadingStores && myStores && myStores.length > 0;

  // Create Store State
  const [storeName, setStoreName] = useState("");
  const [createOpen, setCreateOpen] = useState(false);

  // Join Store State
  const [joinCode, setJoinCode] = useState("");
  const [joinEmail, setJoinEmail] = useState("");
  const [joinSuccess, setJoinSuccess] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);

  // In no-store mode, auto-open the create section once data is ready
  React.useEffect(() => {
    if (!isLoadingStores && myStores && myStores.length === 0) {
      setCreateOpen(true);
    }
  }, [isLoadingStores, myStores]);

  // Selecting a store (loading indicator)
  const [selectingStoreId, setSelectingStoreId] = useState<string | null>(null);

  const handleSelectStore = async (membership: StoreMembership) => {
    setSelectingStoreId(membership.store.id);
    try {
      await setActiveStoreMutation.mutateAsync({ data: { storeId: membership.store.id } });
      await Promise.all([
        queryClient.refetchQueries({ queryKey: getListMyStoresQueryKey() }),
        queryClient.refetchQueries({ queryKey: getGetActiveStoreQueryKey() }),
      ]);
      setLocation("/dashboard");
    } catch (e) {
      toast.error("Erro ao selecionar loja.");
    } finally {
      setSelectingStoreId(null);
    }
  };

  const handleCreateStore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!storeName) return;
    try {
      await createStoreMutation.mutateAsync({ data: { name: storeName } });
      toast.success("Loja criada com sucesso!");
      await Promise.all([
        queryClient.refetchQueries({ queryKey: getListMyStoresQueryKey() }),
        queryClient.refetchQueries({ queryKey: getGetActiveStoreQueryKey() }),
      ]);
      setLocation("/dashboard");
    } catch (error) {
      toast.error("Erro ao criar loja.");
    }
  };

  const handleJoinStore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinCode && !joinEmail) {
      toast.error("Informe o código da loja ou email do dono.");
      return;
    }
    try {
      await joinStoreMutation.mutateAsync({
        data: {
          code: joinCode || undefined,
          ownerEmail: joinEmail || undefined,
        },
      });
      setJoinSuccess(true);
      toast.success("Solicitação enviada com sucesso!");
    } catch (error: any) {
      toast.error(error?.response?.data?.error || "Erro ao solicitar entrada na loja.");
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-muted/30">
      <header className="flex h-16 items-center justify-between border-b px-6 bg-background">
        <div className="flex items-center gap-2">
          <Store className="h-6 w-6 text-primary" />
          <span className="text-xl font-bold tracking-tight">Ur Store</span>
        </div>
        <div className="flex items-center gap-4">
          <ThemeToggle />
          <Button variant="ghost" size="sm" onClick={logout} className="gap-2">
            <LogOut className="h-4 w-4" /> Sair
          </Button>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-6">
        {hasStores ? (
          /* ── STORE PICKER MODE ── */
          <div className="w-full max-w-lg space-y-6">
            <div className="text-center space-y-1">
              <h1 className="text-3xl font-bold">Suas Lojas</h1>
              <p className="text-muted-foreground">
                Olá, {user?.firstName || "Lojista"}! Selecione a loja que deseja acessar.
              </p>
            </div>

            <div className="space-y-3">
              {myStores!.map((ms) => (
                <button
                  key={ms.store.id}
                  onClick={() => handleSelectStore(ms)}
                  disabled={selectingStoreId === ms.store.id}
                  className="w-full text-left rounded-xl border bg-card p-4 hover:border-primary hover:shadow-sm transition-all flex items-center justify-between gap-4 disabled:opacity-60 disabled:cursor-wait"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                      <Store className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <div className="font-semibold">{ms.store.name}</div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span>Código: {ms.store.code}</span>
                        <Badge variant="secondary" className="text-xs">
                          {roleLabel[ms.role] ?? ms.role}
                        </Badge>
                      </div>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0" />
                </button>
              ))}
            </div>

            {/* Secondary: Create or join another store */}
            <div className="space-y-2 pt-2">
              <Collapsible open={createOpen} onOpenChange={setCreateOpen}>
                <CollapsibleTrigger asChild>
                  <Button variant="outline" className="w-full justify-between">
                    <span className="flex items-center gap-2">
                      <Plus className="h-4 w-4" /> Criar nova loja
                    </span>
                    <ChevronDown className={`h-4 w-4 transition-transform ${createOpen ? "rotate-180" : ""}`} />
                  </Button>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <Card className="mt-2">
                    <form onSubmit={handleCreateStore}>
                      <CardHeader className="pb-3">
                        <CardTitle className="text-base">Nova Loja</CardTitle>
                        <CardDescription>Crie mais um espaço no Ur Store.</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-2">
                          <Label htmlFor="new-store-name">Nome da Loja</Label>
                          <Input
                            id="new-store-name"
                            placeholder="Ex: Minha Loja 2"
                            value={storeName}
                            onChange={(e) => setStoreName(e.target.value)}
                            required
                          />
                        </div>
                      </CardContent>
                      <CardFooter>
                        <Button type="submit" className="w-full" disabled={!storeName || createStoreMutation.isPending}>
                          {createStoreMutation.isPending ? "Criando..." : "Criar Loja"}
                        </Button>
                      </CardFooter>
                    </form>
                  </Card>
                </CollapsibleContent>
              </Collapsible>

              <Collapsible open={joinOpen} onOpenChange={setJoinOpen}>
                <CollapsibleTrigger asChild>
                  <Button variant="outline" className="w-full justify-between">
                    <span className="flex items-center gap-2">
                      <Users className="h-4 w-4" /> Entrar em outra loja
                    </span>
                    <ChevronDown className={`h-4 w-4 transition-transform ${joinOpen ? "rotate-180" : ""}`} />
                  </Button>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <Card className="mt-2">
                    {joinSuccess ? (
                      <CardContent className="pt-6 pb-6 text-center space-y-4">
                        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900">
                          <CheckCircle2 className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
                        </div>
                        <h3 className="text-lg font-semibold">Solicitação enviada</h3>
                        <p className="text-sm text-muted-foreground">
                          Aguarde o dono ou gerente aprovar seu acesso.
                        </p>
                        <Button variant="outline" className="w-full" onClick={() => setJoinSuccess(false)}>
                          Fazer outra solicitação
                        </Button>
                      </CardContent>
                    ) : (
                      <form onSubmit={handleJoinStore}>
                        <CardHeader className="pb-3">
                          <CardTitle className="text-base">Juntar-se à Equipe</CardTitle>
                          <CardDescription>Peça acesso usando o código da loja ou email do dono.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <div className="space-y-2">
                            <Label htmlFor="join-code">Código da Loja</Label>
                            <Input
                              id="join-code"
                              placeholder="Ex: STORE-1234"
                              value={joinCode}
                              onChange={(e) => setJoinCode(e.target.value)}
                            />
                          </div>
                          <div className="relative">
                            <div className="absolute inset-0 flex items-center">
                              <span className="w-full border-t" />
                            </div>
                            <div className="relative flex justify-center text-xs uppercase">
                              <span className="bg-card px-2 text-muted-foreground">ou</span>
                            </div>
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="join-email">Email do Dono</Label>
                            <Input
                              id="join-email"
                              type="email"
                              placeholder="dono@loja.com"
                              value={joinEmail}
                              onChange={(e) => setJoinEmail(e.target.value)}
                            />
                          </div>
                        </CardContent>
                        <CardFooter>
                          <Button
                            type="submit"
                            className="w-full"
                            disabled={(!joinCode && !joinEmail) || joinStoreMutation.isPending}
                          >
                            {joinStoreMutation.isPending ? "Enviando..." : "Solicitar Acesso"}
                          </Button>
                        </CardFooter>
                      </form>
                    )}
                  </Card>
                </CollapsibleContent>
              </Collapsible>
            </div>
          </div>
        ) : (
          /* ── CREATE / JOIN MODE (no stores yet) ── */
          <div className="w-full max-w-md space-y-6">
            <div className="text-center space-y-2">
              <h1 className="text-3xl font-bold">Bem-vindo(a), {user?.firstName || "Lojista"}!</h1>
              <p className="text-muted-foreground">Para começar, crie sua loja ou entre em uma existente.</p>
            </div>

            <div className="space-y-3">
              <Collapsible open={createOpen} onOpenChange={setCreateOpen} defaultOpen>
                <CollapsibleTrigger asChild>
                  <Button variant={createOpen ? "default" : "outline"} className="w-full justify-between">
                    <span className="flex items-center gap-2">
                      <Plus className="h-4 w-4" /> Criar Loja
                    </span>
                    <ChevronDown className={`h-4 w-4 transition-transform ${createOpen ? "rotate-180" : ""}`} />
                  </Button>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <Card className="mt-2">
                    <form onSubmit={handleCreateStore}>
                      <CardHeader>
                        <CardTitle>Nova Loja</CardTitle>
                        <CardDescription>Crie o espaço da sua loja no Ur Store.</CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="space-y-2">
                          <Label htmlFor="name">Nome da Loja</Label>
                          <Input
                            id="name"
                            placeholder="Ex: Minha Loja Inc."
                            value={storeName}
                            onChange={(e) => setStoreName(e.target.value)}
                            required
                          />
                        </div>
                      </CardContent>
                      <CardFooter>
                        <Button type="submit" className="w-full" disabled={!storeName || createStoreMutation.isPending}>
                          {createStoreMutation.isPending ? "Criando..." : "Criar Loja"}
                        </Button>
                      </CardFooter>
                    </form>
                  </Card>
                </CollapsibleContent>
              </Collapsible>

              <Collapsible open={joinOpen} onOpenChange={setJoinOpen}>
                <CollapsibleTrigger asChild>
                  <Button variant={joinOpen ? "default" : "outline"} className="w-full justify-between">
                    <span className="flex items-center gap-2">
                      <Users className="h-4 w-4" /> Entrar em Loja Existente
                    </span>
                    <ChevronDown className={`h-4 w-4 transition-transform ${joinOpen ? "rotate-180" : ""}`} />
                  </Button>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <Card className="mt-2">
                    {joinSuccess ? (
                      <CardContent className="pt-6 pb-6 text-center space-y-4">
                        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900">
                          <CheckCircle2 className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
                        </div>
                        <h3 className="text-lg font-semibold">Solicitação enviada</h3>
                        <p className="text-sm text-muted-foreground">
                          Aguarde o dono ou gerente da loja aprovar seu acesso. Quando aprovado, a loja aparecerá no seu painel.
                        </p>
                        <Button variant="outline" className="w-full mt-4" onClick={() => setJoinSuccess(false)}>
                          Fazer outra solicitação
                        </Button>
                      </CardContent>
                    ) : (
                      <form onSubmit={handleJoinStore}>
                        <CardHeader>
                          <CardTitle>Juntar-se à Equipe</CardTitle>
                          <CardDescription>Peça acesso usando o código da loja ou email do dono.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <div className="space-y-2">
                            <Label htmlFor="code">Código da Loja</Label>
                            <Input
                              id="code"
                              placeholder="Ex: STORE-1234"
                              value={joinCode}
                              onChange={(e) => setJoinCode(e.target.value)}
                            />
                          </div>
                          <div className="relative">
                            <div className="absolute inset-0 flex items-center">
                              <span className="w-full border-t" />
                            </div>
                            <div className="relative flex justify-center text-xs uppercase">
                              <span className="bg-card px-2 text-muted-foreground">ou</span>
                            </div>
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="email">Email do Dono</Label>
                            <Input
                              id="email"
                              type="email"
                              placeholder="dono@loja.com"
                              value={joinEmail}
                              onChange={(e) => setJoinEmail(e.target.value)}
                            />
                          </div>
                        </CardContent>
                        <CardFooter>
                          <Button
                            type="submit"
                            className="w-full"
                            disabled={(!joinCode && !joinEmail) || joinStoreMutation.isPending}
                          >
                            {joinStoreMutation.isPending ? "Enviando..." : "Solicitar Acesso"}
                          </Button>
                        </CardFooter>
                      </form>
                    )}
                  </Card>
                </CollapsibleContent>
              </Collapsible>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
