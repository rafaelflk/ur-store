# Ur Store

SaaS multi-loja em português (pt-BR) para lojistas brasileiros: PDV, produtos, clientes, fornecedores, vendas, despesas, equipe com permissões, dashboard, auditoria e landing page.

## Estrutura

Monorepo pnpm com artefatos:

- `artifacts/ur-store` — Frontend React + Vite (rota `/`). Wouter, TanStack Query, hooks Orval do `@workspace/api-client-react`, shadcn/ui, framer-motion, recharts, sonner, react-hook-form + zod. Tema claro/escuro, paleta indigo/slate.
- `artifacts/api-server` — Express API. Replit Auth (OIDC + PKCE), middleware de sessão, contexto de loja ativa via `userPreferences`, RBAC por rota (`requireStore("admin", ...)`), trilha de auditoria.
- `artifacts/mockup-sandbox` — Sandbox de prototipação (não usado em produção).

Bibliotecas compartilhadas:

- `lib/api-spec` — OpenAPI (`openapi.yaml`) → gera tipos via Orval.
- `lib/api-client-react` — Hooks React Query gerados.
- `lib/api-zod` — Schemas Zod gerados.
- `lib/db` — Drizzle ORM. Schemas em `src/schema/auth.ts` (usersTable, sessionsTable) e `src/schema/store.ts` (stores, storeMembers, storeJoinRequests, userPreferences, suppliers, products, customers, sales, saleItems, expenses, auditLogs).
- `lib/replit-auth-web` — Hook `useAuth` (login/logout via OIDC).

## Banco de dados

PostgreSQL (variável `DATABASE_URL`). Tabelas aplicadas via `pnpm --filter @workspace/db run push`.

## Modelo de papéis

`admin`, `manager`, `seller`, `finance`, `stock`. Loja ativa por usuário em `userPreferences.activeStoreId`. Convites via código curto da loja (`stores.code`) ou e-mail do dono.

## Convenções

- Frontend importa hooks/tipos exclusivamente de `@workspace/api-client-react`.
- Mutations: `useUpdateX().mutateAsync({ <entity>Id, data })`. Queries não recebem `storeId` (loja vem do contexto de sessão).
- Toda mutação invalida `getListXQueryKey()` correspondente.
- Formatação BRL via `Intl.NumberFormat('pt-BR', ...)`.

## Scripts

- `pnpm --filter @workspace/api-spec run codegen` — regenera tipos (Orval) e roda typecheck das libs.
- `pnpm --filter @workspace/db run push` — aplica schema no banco.
- `pnpm -w run typecheck` — typecheck completo.
