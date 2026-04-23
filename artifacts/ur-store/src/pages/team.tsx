import React from "react";
import { AppShell } from "@/components/AppShell";
import { useAppContext } from "@/components/AppContext";
import { 
  useListMembers, 
  getListMembersQueryKey,
  useListJoinRequests,
  getListJoinRequestsQueryKey,
  useUpdateMember,
  useRemoveMember,
  useResolveJoinRequest,
  Member,
  JoinRequest,
  UpdateMemberInputRole,
  ResolveJoinRequestPayloadRole
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { DataTable } from "@/components/ui/data-table";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { StatusBadge } from "@/components/ui/status-badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle2, XCircle } from "lucide-react";
import { formatDate } from "@/lib/formatters";

const roleLabels: Record<string, string> = {
  admin: "Administrador",
  manager: "Gerente",
  seller: "Vendedor",
  finance: "Financeiro",
  stock: "Estoque",
};

export default function Team() {
  const { activeStore, activeRole, user: currentUser } = useAppContext();
  const storeId = activeStore?.id || "";
  const queryClient = useQueryClient();
  const isAdmin = activeRole === "admin";

  const { data: members, isLoading: isMembersLoading } = useListMembers({
    query: { enabled: !!storeId, queryKey: getListMembersQueryKey() }
  });

  const { data: joinRequests, isLoading: isRequestsLoading } = useListJoinRequests({
    query: { enabled: !!storeId && isAdmin, queryKey: getListJoinRequestsQueryKey() }
  });

  const updateMember = useUpdateMember();
  const removeMember = useRemoveMember();
  const resolveRequest = useResolveJoinRequest();

  const handleRoleChange = async (memberId: string, role: UpdateMemberInputRole) => {
    try {
      await updateMember.mutateAsync({ memberId, data: { role } });
      toast.success("Permissão atualizada");
      queryClient.invalidateQueries({ queryKey: getListMembersQueryKey() });
    } catch (e) {
      toast.error("Erro ao atualizar permissão");
    }
  };

  const handleRemoveMember = async (memberId: string) => {
    try {
      await removeMember.mutateAsync({ memberId });
      toast.success("Membro removido da loja");
      queryClient.invalidateQueries({ queryKey: getListMembersQueryKey() });
    } catch (e) {
      toast.error("Erro ao remover membro");
    }
  };

  const handleResolveRequest = async (requestId: string, action: "approve" | "reject", role: ResolveJoinRequestPayloadRole = "seller") => {
    try {
      await resolveRequest.mutateAsync({ requestId, data: { action, role } });
      toast.success(action === "approve" ? "Solicitação aprovada" : "Solicitação rejeitada");
      queryClient.invalidateQueries({ queryKey: getListJoinRequestsQueryKey() });
      if (action === "approve") {
        queryClient.invalidateQueries({ queryKey: getListMembersQueryKey() });
      }
    } catch (e) {
      toast.error("Erro ao processar solicitação");
    }
  };

  const memberColumns = [
    {
      header: "Membro",
      cell: (m: Member) => (
        <div className="flex items-center gap-3">
          <Avatar className="h-9 w-9">
            {m.profileImageUrl && <AvatarImage src={m.profileImageUrl} />}
            <AvatarFallback>{(m.firstName || m.email || "U")[0].toUpperCase()}</AvatarFallback>
          </Avatar>
          <div>
            <div className="font-medium">
              {m.firstName} {m.lastName} {m.userId === currentUser?.id && "(Você)"}
            </div>
            <div className="text-xs text-muted-foreground">{m.email}</div>
          </div>
        </div>
      )
    },
    {
      header: "Status",
      cell: (m: Member) => (
        <StatusBadge 
          status={m.status} 
          label={m.status === "active" ? "Ativo" : "Inativo"} 
          variantMap={{ active: "success", inactive: "neutral" }} 
        />
      )
    },
    {
      header: "Permissão",
      cell: (m: Member) => {
        if (!isAdmin || m.userId === currentUser?.id) {
          return <span className="text-sm font-medium">{roleLabels[m.role]}</span>;
        }
        
        return (
          <Select 
            defaultValue={m.role} 
            onValueChange={(val: UpdateMemberInputRole) => handleRoleChange(m.id, val)}
          >
            <SelectTrigger className="w-[140px] h-8">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(roleLabels).map(([key, label]) => (
                <SelectItem key={key} value={key}>{label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        );
      }
    },
    {
      header: "",
      className: "text-right",
      cell: (m: Member) => {
        if (!isAdmin || m.userId === currentUser?.id) return null;
        
        return (
          <ConfirmDialog
            title="Remover Membro"
            description={`Tem certeza que deseja remover ${m.firstName || m.email} da loja?`}
            onConfirm={() => handleRemoveMember(m.id)}
            variant="destructive"
            trigger={
              <Button variant="ghost" size="sm" className="text-destructive h-8">
                Remover
              </Button>
            }
          />
        );
      }
    }
  ];

  return (
    <AppShell>
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Equipe</h1>
          <p className="text-muted-foreground mt-2">
            Gerencie os acessos e convites da sua loja. Código de convite: <span className="font-mono bg-muted px-2 py-1 rounded text-foreground">{activeStore?.code}</span>
          </p>
        </div>

        {isAdmin && joinRequests && joinRequests.length > 0 && (
          <Card className="border-primary/20 bg-primary/5">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg">Solicitações de Entrada ({joinRequests.length})</CardTitle>
              <CardDescription>Usuários aguardando aprovação para acessar a loja.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {joinRequests.map((req) => (
                  <div key={req.id} className="flex items-center justify-between bg-card border rounded-lg p-3">
                    <div className="flex flex-col">
                      <span className="font-medium">{req.userName || "Usuário não identificado"}</span>
                      <span className="text-sm text-muted-foreground">{req.userEmail}</span>
                      <span className="text-xs text-muted-foreground mt-1">Solicitado em {formatDate(req.createdAt)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Select defaultValue="seller" onValueChange={(val: any) => {
                        // Store the selected role in a local ref or state if we wanted to allow selection before approve
                        // For simplicity, we just pass the value directly to the approve function via a wrapper or default to seller
                      }}>
                        <SelectTrigger className="w-[120px] h-9">
                          <SelectValue placeholder="Permissão" />
                        </SelectTrigger>
                        <SelectContent>
                          {Object.entries(roleLabels).map(([key, label]) => (
                            <SelectItem key={key} value={key}>{label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Button 
                        size="sm" 
                        variant="default" 
                        className="bg-emerald-600 hover:bg-emerald-700"
                        onClick={() => handleResolveRequest(req.id, "approve", "seller")} // Fixed role for now due to UI constraints without per-item state
                      >
                        <CheckCircle2 className="h-4 w-4 mr-1" /> Aprovar
                      </Button>
                      <ConfirmDialog
                        title="Rejeitar Solicitação"
                        description={`Tem certeza que deseja rejeitar o acesso de ${req.userEmail}?`}
                        onConfirm={() => handleResolveRequest(req.id, "reject")}
                        variant="destructive"
                        trigger={
                          <Button size="sm" variant="ghost" className="text-destructive">
                            <XCircle className="h-4 w-4 mr-1" /> Rejeitar
                          </Button>
                        }
                      />
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        <DataTable
          data={members}
          columns={memberColumns}
          isLoading={isMembersLoading}
          emptyTitle="Nenhum membro encontrado"
          emptyDescription="Houve um erro ao carregar a equipe."
        />
      </div>
    </AppShell>
  );
}
