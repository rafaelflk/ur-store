import React from "react";
import { AppShell } from "@/components/AppShell";
import { UserProfile } from "@clerk/react";
import { ptBR } from "@clerk/localizations";

export default function Profile() {
  return (
    <AppShell>
      <div className="flex flex-col gap-6 max-w-4xl mx-auto w-full">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Perfil do Usuário</h1>
          <p className="text-muted-foreground mt-2">
            Gerencie seu nome, foto, e-mail e segurança da conta.
          </p>
        </div>
        <UserProfile
          localization={ptBR}
          appearance={{
            elements: {
              card: "shadow-none border rounded-xl",
              rootBox: "w-full",
            },
          }}
        />
      </div>
    </AppShell>
  );
}
