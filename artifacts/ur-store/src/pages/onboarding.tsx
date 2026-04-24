import React, { useState } from "react";
import { useLocation } from "wouter";
import { useUser, useClerk } from "@clerk/react";
import {
  useCreateStore,
  useRequestJoinStore,
  useListMyStores,
  getListMyStoresQueryKey,
  getGetActiveStoreQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { Store, LogOut, ArrowRight, CheckCircle2 } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";

export default function Onboarding() {
  const { user } = useUser();
  const { signOut } = useClerk();
  const logout = () => signOut();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const createStoreMutation = useCreateStore();
  const joinStoreMutation = useRequestJoinStore();
  
  // Create Store State
  const [storeName, setStoreName] = useState("");
  
  // Join Store State
  const [joinCode, setJoinCode] = useState("");
  const [joinEmail, setJoinEmail] = useState("");
  const [joinSuccess, setJoinSuccess] = useState(false);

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
      console.error(error);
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
          ownerEmail: joinEmail || undefined
        }
      });
      setJoinSuccess(true);
      toast.success("Solicitação enviada com sucesso!");
    } catch (error: any) {
      toast.error(error?.response?.data?.error || "Erro ao solicitar entrada na loja.");
      console.error(error);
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
        <div className="w-full max-w-md space-y-6">
          <div className="text-center space-y-2">
            <h1 className="text-3xl font-bold">Bem-vindo(a), {user?.firstName || 'Lojista'}!</h1>
            <p className="text-muted-foreground">Para começar, crie sua loja ou entre em uma existente.</p>
          </div>

          <Tabs defaultValue="create" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="create">Criar Loja</TabsTrigger>
              <TabsTrigger value="join">Entrar em Loja</TabsTrigger>
            </TabsList>
            
            <TabsContent value="create">
              <Card>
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
                    <Button 
                      type="submit" 
                      className="w-full" 
                      disabled={!storeName || createStoreMutation.isPending}
                    >
                      {createStoreMutation.isPending ? "Criando..." : "Criar Loja"}
                    </Button>
                  </CardFooter>
                </form>
              </Card>
            </TabsContent>
            
            <TabsContent value="join">
              <Card>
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
            </TabsContent>
          </Tabs>
        </div>
      </main>
    </div>
  );
}
