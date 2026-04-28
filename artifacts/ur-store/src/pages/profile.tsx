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
            variables: {
              colorBackground: "#ffffff",
              colorInputBackground: "#f8fafc",
              colorInputForeground: "#0f172a",
              colorText: "#0f172a",
              colorTextSecondary: "#64748b",
              colorNeutral: "#cbd5e1",
              colorPrimary: "#6366f1",
              colorDanger: "#ef4444",
              fontFamily: "Inter, system-ui, sans-serif",
              borderRadius: "0.75rem",
            },
            elements: {
              rootBox: "w-full !max-w-full",
              cardBox: "!w-full !max-w-full",
              card: "!shadow-none !bg-white border border-slate-200 rounded-xl overflow-hidden !w-full !max-w-full",
              navbar: "!bg-slate-50 border-r border-slate-200",
              navbarButton: "!text-slate-700 hover:!bg-slate-100",
              navbarButtonIcon: "!text-slate-500",
              pageScrollBox: "!bg-white",
              headerTitle: "!text-slate-900",
              headerSubtitle: "!text-slate-500",
              formFieldLabel: "!text-slate-700",
              formFieldInput: "!border-slate-200 !bg-slate-50 !text-slate-900",
              formButtonPrimary: "!bg-indigo-600 hover:!bg-indigo-700 !text-white",
              badge: "!bg-indigo-100 !text-indigo-700",
              profileSectionTitleText: "!text-slate-900",
              accordionTriggerButton: "!text-slate-900 hover:!bg-slate-50",
              dividerLine: "!bg-slate-200",
              dividerText: "!text-slate-400",
              avatarBox: "!border-slate-200",
            },
          }}
        />
      </div>
    </AppShell>
  );
}
