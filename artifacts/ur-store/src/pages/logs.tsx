import React from "react";
import { AppShell } from "@/components/AppShell";
import { useAppContext } from "@/components/AppContext";
import { 
  useListAuditLogs, 
  getListAuditLogsQueryKey,
  AuditLog
} from "@workspace/api-client-react";
import { DataTable } from "@/components/ui/data-table";
import { formatDateTime } from "@/lib/formatters";
import { ShieldAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";

const entityLabels: Record<string, string> = {
  store: "Loja",
  product: "Produto",
  customer: "Cliente",
  supplier: "Fornecedor",
  sale: "Venda",
  expense: "Despesa",
  member: "Membro",
  join_request: "Solicitação de Acesso",
};

const actionLabels: Record<string, string> = {
  create: "Criação",
  update: "Atualização",
  delete: "Exclusão",
  status_change: "Mudança de Status",
  approve: "Aprovação",
  reject: "Rejeição",
  login: "Login",
};

export default function Logs() {
  const { activeStore, activeRole } = useAppContext();
  const storeId = activeStore?.id || "";
  const isAdmin = activeRole === "admin";

  const { data: logs, isLoading } = useListAuditLogs({
    query: { enabled: !!storeId && isAdmin, queryKey: getListAuditLogsQueryKey() }
  });

  if (!isAdmin) {
    return (
      <AppShell>
        <div className="flex flex-col items-center justify-center h-[60vh]">
          <ShieldAlert className="h-12 w-12 text-muted-foreground mb-4" />
          <h2 className="text-2xl font-bold">Acesso Restrito</h2>
          <p className="text-muted-foreground">Apenas administradores podem visualizar os logs de auditoria.</p>
        </div>
      </AppShell>
    );
  }

  const columns = [
    {
      header: "Data/Hora",
      cell: (l: AuditLog) => <span className="text-sm whitespace-nowrap">{formatDateTime(l.createdAt)}</span>
    },
    {
      header: "Usuário",
      cell: (l: AuditLog) => (
        <div className="font-medium text-sm">
          {l.userName || "Sistema"}
        </div>
      )
    },
    {
      header: "Ação",
      cell: (l: AuditLog) => (
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="whitespace-nowrap">
            {actionLabels[l.action] || l.action}
          </Badge>
          <span className="text-sm text-muted-foreground">
            em {entityLabels[l.entity] || l.entity}
          </span>
        </div>
      )
    },
    {
      header: "Detalhes",
      cell: (l: AuditLog) => <span className="text-sm line-clamp-1 max-w-[300px] text-muted-foreground">{l.details || "-"}</span>
    },
    {
      header: "IP",
      cell: (l: AuditLog) => <span className="text-xs font-mono bg-muted px-1.5 py-0.5 rounded">{l.ip || "-"}</span>
    }
  ];

  return (
    <AppShell>
      <div className="flex items-center justify-between mb-2">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Logs de Auditoria</h1>
          <p className="text-muted-foreground mt-1">Registro de todas as atividades sensíveis realizadas na loja.</p>
        </div>
      </div>

      <DataTable
        data={logs}
        columns={columns}
        isLoading={isLoading}
        emptyTitle="Nenhum log encontrado"
        emptyDescription="Nenhuma atividade foi registrada recentemente."
      />
    </AppShell>
  );
}
