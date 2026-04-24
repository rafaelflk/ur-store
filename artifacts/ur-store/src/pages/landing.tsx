import React, { useState } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { useAuth } from "@clerk/react";
import {
  ArrowRight,
  BarChart3,
  Box,
  CheckCircle2,
  CreditCard,
  LayoutDashboard,
  Menu,
  ShieldCheck,
  ShoppingCart,
  Store,
  TrendingUp,
  Users,
  X,
} from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";

export default function Landing() {
  const { isSignedIn } = useAuth();
  const isAuthenticated = !!isSignedIn;
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col bg-background">

      {/* ── Header ── */}
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto flex h-16 items-center justify-between px-4 md:px-6">
          {/* Logo */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
              <Store className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="text-xl font-bold tracking-tight">Ur Store</span>
          </div>

          {/* Desktop nav */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            <a href="#features" className="transition-colors hover:text-primary">Recursos</a>
            <a href="#benefits" className="transition-colors hover:text-primary">Benefícios</a>
            <a href="#pricing" className="transition-colors hover:text-primary">Preços</a>
          </nav>

          {/* Desktop actions */}
          <div className="hidden md:flex items-center gap-3">
            <ThemeToggle />
            {isAuthenticated ? (
              <Link href="/dashboard">
                <Button size="sm">Ir para Dashboard <ArrowRight className="ml-2 h-4 w-4" /></Button>
              </Link>
            ) : (
              <Link href="/sign-in">
                <Button size="sm">Entrar <ArrowRight className="ml-2 h-4 w-4" /></Button>
              </Link>
            )}
          </div>

          {/* Mobile: theme + hamburger */}
          <div className="flex md:hidden items-center gap-2">
            <ThemeToggle />
            <Button variant="ghost" size="icon" onClick={() => setMobileMenuOpen(!mobileMenuOpen)} aria-label="Menu">
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
          </div>
        </div>

        {/* Mobile drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t bg-background px-4 pb-4">
            <nav className="flex flex-col gap-1 pt-3">
              <a href="#features" onClick={() => setMobileMenuOpen(false)}
                className="rounded-md px-3 py-2 text-sm font-medium hover:bg-muted transition-colors">Recursos</a>
              <a href="#benefits" onClick={() => setMobileMenuOpen(false)}
                className="rounded-md px-3 py-2 text-sm font-medium hover:bg-muted transition-colors">Benefícios</a>
              <a href="#pricing" onClick={() => setMobileMenuOpen(false)}
                className="rounded-md px-3 py-2 text-sm font-medium hover:bg-muted transition-colors">Preços</a>
            </nav>
            <div className="mt-3 pt-3 border-t">
              {isAuthenticated ? (
                <Link href="/dashboard">
                  <Button className="w-full">Ir para Dashboard <ArrowRight className="ml-2 h-4 w-4" /></Button>
                </Link>
              ) : (
                <Link href="/sign-in">
                  <Button className="w-full">Entrar <ArrowRight className="ml-2 h-4 w-4" /></Button>
                </Link>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">

        {/* ── Hero ── */}
        <section className="relative overflow-hidden py-20 md:py-28 lg:py-36">
          <div className="absolute inset-0 -z-10 bg-gradient-to-br from-indigo-50/60 via-background to-purple-50/40 dark:from-indigo-950/20 dark:via-background dark:to-purple-950/10" />

          <div className="container mx-auto px-4 md:px-6">
            <div className="flex flex-col items-center text-center gap-6 md:gap-8">
              {/* Badge */}
              <div className="inline-flex items-center rounded-full border bg-background/80 px-4 py-1.5 text-sm font-medium shadow-sm">
                <span className="mr-2 h-2 w-2 rounded-full bg-primary" />
                A nova central de comando para lojistas
              </div>

              {/* Headline */}
              <h1 className="max-w-3xl text-4xl font-extrabold tracking-tight sm:text-5xl md:text-6xl lg:text-7xl leading-[1.1]">
                Gerencie sua loja com{" "}
                <span className="text-primary">confiança</span>
              </h1>

              {/* Subheadline */}
              <p className="max-w-xl text-base text-muted-foreground sm:text-lg leading-relaxed">
                Produtos, clientes, vendas, despesas e equipe — tudo em um só lugar. O SaaS definitivo para lojistas brasileiros.
              </p>

              {/* CTA buttons */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full max-w-sm sm:max-w-none sm:w-auto">
                <Link href="/sign-up" className="contents">
                  <Button size="lg" className="h-12 px-8 text-base w-full sm:w-auto">
                    Começar agora <ArrowRight className="ml-2 h-5 w-5" />
                  </Button>
                </Link>
                <Button size="lg" variant="outline" className="h-12 px-8 text-base w-full sm:w-auto">
                  Falar com especialista
                </Button>
              </div>

              {/* Social proof */}
              <p className="text-xs text-muted-foreground">
                Gratuito para começar · Sem cartão de crédito
              </p>
            </div>

            {/* Dashboard preview card */}
            <div className="mt-16 md:mt-20 mx-auto max-w-4xl">
              <div className="rounded-2xl border bg-card shadow-2xl overflow-hidden">
                {/* Fake browser bar */}
                <div className="flex items-center gap-1.5 border-b bg-muted/60 px-4 py-3">
                  <span className="h-3 w-3 rounded-full bg-red-400" />
                  <span className="h-3 w-3 rounded-full bg-yellow-400" />
                  <span className="h-3 w-3 rounded-full bg-green-400" />
                  <div className="ml-3 flex-1 rounded-md bg-background/70 border px-3 py-1 text-xs text-muted-foreground">
                    app.urstore.com/dashboard
                  </div>
                </div>
                {/* Fake dashboard UI */}
                <div className="bg-background p-4 md:p-6 grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
                  {[
                    { label: "Receita do Mês", value: "R$ 48.290", icon: TrendingUp, color: "text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40" },
                    { label: "Pedidos", value: "1.247", icon: ShoppingCart, color: "text-blue-600 bg-blue-50 dark:bg-blue-950/40" },
                    { label: "Clientes", value: "392", icon: Users, color: "text-violet-600 bg-violet-50 dark:bg-violet-950/40" },
                    { label: "Produtos", value: "84", icon: Box, color: "text-orange-600 bg-orange-50 dark:bg-orange-950/40" },
                  ].map((stat, i) => (
                    <div key={i} className="rounded-xl border bg-card p-3 md:p-4 flex flex-col gap-2">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${stat.color}`}>
                        <stat.icon className="h-4 w-4" />
                      </div>
                      <div className="text-lg md:text-2xl font-bold tabular-nums leading-none">{stat.value}</div>
                      <div className="text-xs text-muted-foreground">{stat.label}</div>
                    </div>
                  ))}
                </div>
                <div className="border-t bg-background px-4 md:px-6 py-4 grid grid-cols-3 gap-3">
                  {["Vendas do dia", "Estoque baixo", "Pendências"].map((label, i) => (
                    <div key={i} className="rounded-lg border bg-muted/30 p-3">
                      <div className="h-2 w-16 rounded bg-muted mb-2" />
                      <div className="h-5 w-10 rounded bg-primary/20" />
                      <div className="text-xs text-muted-foreground mt-1">{label}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── Features ── */}
        <section id="features" className="py-20 md:py-24 bg-muted/40">
          <div className="container mx-auto px-4 md:px-6">
            <div className="flex flex-col items-center text-center gap-4 mb-12 md:mb-16">
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Tudo que você precisa</h2>
              <p className="max-w-2xl text-muted-foreground md:text-lg">
                Substitua planilhas e sistemas antigos por uma plataforma moderna, rápida e fácil de usar.
              </p>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[
                { icon: LayoutDashboard, title: "Dashboard Inteligente", desc: "Métricas em tempo real, lucro estimado, top produtos e tendências de vendas." },
                { icon: Box, title: "Gestão de Estoque", desc: "Controle de produtos, categorias, fornecedores e alertas de estoque baixo." },
                { icon: ShoppingCart, title: "Ponto de Venda", desc: "Registre vendas rapidamente, aplique descontos e controle parcelamentos." },
                { icon: Users, title: "CRM Integrado", desc: "Histórico de compras por cliente, dados de contato e gestão de relacionamento." },
                { icon: CreditCard, title: "Controle Financeiro", desc: "Gestão de despesas, contas a pagar e visão clara do seu lucro." },
                { icon: ShieldCheck, title: "Controle de Acesso", desc: "Convide sua equipe com níveis de permissão específicos por função." },
              ].map((feature, i) => (
                <div key={i} className="flex flex-col p-6 bg-background rounded-xl border shadow-sm transition-shadow hover:shadow-md">
                  <div className="rounded-lg bg-primary/10 p-3 w-fit mb-4">
                    <feature.icon className="h-6 w-6 text-primary" />
                  </div>
                  <h3 className="text-lg font-bold mb-2">{feature.title}</h3>
                  <p className="text-muted-foreground text-sm leading-relaxed">{feature.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Benefits ── */}
        <section id="benefits" className="py-20 md:py-24">
          <div className="container mx-auto px-4 md:px-6">
            <div className="grid md:grid-cols-2 gap-10 md:gap-16 items-center">
              {/* Text side */}
              <div className="flex flex-col gap-6">
                <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
                  Feito para o varejo moderno
                </h2>
                <p className="text-muted-foreground text-base md:text-lg leading-relaxed">
                  Acompanhe sua loja de qualquer lugar. Design responsivo, dados em tempo real e controle total na palma da mão.
                </p>
                <ul className="flex flex-col gap-3">
                  {[
                    "Design responsivo e Dark Mode",
                    "Aprovação de membros da equipe",
                    "Logs de auditoria de segurança",
                    "Múltiplas lojas na mesma conta",
                  ].map((item, i) => (
                    <li key={i} className="flex items-center gap-3">
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-primary" />
                      <span className="text-sm md:text-base font-medium">{item}</span>
                    </li>
                  ))}
                </ul>
                <div>
                  <Link href="/sign-up">
                    <Button size="lg" className="h-12 px-8 w-full sm:w-auto">
                      Criar minha conta <ArrowRight className="ml-2 h-5 w-5" />
                    </Button>
                  </Link>
                </div>
              </div>

              {/* Visual side — mini mobile mockup */}
              <div className="flex justify-center">
                <div className="relative w-[220px] sm:w-[260px]">
                  {/* Phone frame */}
                  <div className="rounded-[2rem] border-4 border-slate-800 dark:border-slate-600 bg-slate-800 dark:bg-slate-700 shadow-2xl overflow-hidden">
                    {/* Status bar */}
                    <div className="bg-slate-900 dark:bg-slate-800 h-6 flex items-center justify-center">
                      <div className="w-16 h-3 rounded-full bg-slate-700" />
                    </div>
                    {/* Screen */}
                    <div className="bg-background p-3 space-y-2.5 min-h-[380px]">
                      {/* Header */}
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[11px] font-bold">Ur Store</span>
                        <div className="h-5 w-5 rounded-full bg-primary/20" />
                      </div>
                      {/* Stat cards */}
                      <div className="grid grid-cols-2 gap-1.5">
                        {[
                          { l: "Receita", v: "R$\u00a048k", c: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700" },
                          { l: "Vendas", v: "1.2k", c: "bg-blue-50 dark:bg-blue-950/40 text-blue-700" },
                        ].map((s, i) => (
                          <div key={i} className={`rounded-lg p-2 ${s.c}`}>
                            <div className="text-[10px] opacity-70">{s.l}</div>
                            <div className="text-sm font-bold">{s.v}</div>
                          </div>
                        ))}
                      </div>
                      {/* Chart placeholder */}
                      <div className="rounded-lg border bg-muted/30 p-2">
                        <div className="text-[10px] text-muted-foreground mb-2">Vendas da semana</div>
                        <div className="flex items-end gap-1 h-12">
                          {[3, 5, 4, 7, 6, 8, 9].map((h, i) => (
                            <div key={i} className="flex-1 rounded-sm bg-primary/60"
                              style={{ height: `${(h / 9) * 100}%` }} />
                          ))}
                        </div>
                      </div>
                      {/* List items */}
                      {["Camiseta Polo Azul", "Calça Jeans 42", "Tênis Branco"].map((item, i) => (
                        <div key={i} className="flex items-center justify-between rounded-lg border bg-card px-2.5 py-1.5">
                          <div className="flex items-center gap-1.5">
                            <div className="h-4 w-4 rounded bg-primary/20" />
                            <span className="text-[10px] font-medium truncate max-w-[90px]">{item}</span>
                          </div>
                          <span className="text-[10px] text-emerald-600 font-semibold shrink-0">+ R$89</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  {/* Decorative glow */}
                  <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 w-32 h-8 bg-primary/20 blur-xl rounded-full -z-10" />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── Pricing teaser ── */}
        <section id="pricing" className="py-20 md:py-24 bg-muted/40">
          <div className="container mx-auto px-4 md:px-6">
            <div className="flex flex-col items-center text-center gap-4 mb-12">
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Planos simples e transparentes</h2>
              <p className="max-w-xl text-muted-foreground md:text-lg">
                Comece grátis e escale conforme sua loja cresce.
              </p>
            </div>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 max-w-4xl mx-auto">
              {[
                { name: "Grátis", price: "R$\u00a00", period: "/mês", desc: "Ideal para começar", features: ["1 loja", "Até 3 usuários", "Produtos ilimitados", "Vendas ilimitadas"], cta: "Começar grátis", highlight: false },
                { name: "Pro", price: "R$\u00a097", period: "/mês", desc: "Para lojas em crescimento", features: ["Lojas ilimitadas", "Usuários ilimitados", "Relatórios avançados", "Suporte prioritário"], cta: "Começar agora", highlight: true },
                { name: "Enterprise", price: "Sob consulta", period: "", desc: "Para redes de lojas", features: ["Tudo do Pro", "API personalizada", "SLA garantido", "Gerente dedicado"], cta: "Falar com vendas", highlight: false },
              ].map((plan, i) => (
                <div key={i} className={`relative flex flex-col rounded-2xl border p-6 shadow-sm ${plan.highlight ? "border-primary bg-primary/5 shadow-primary/10 shadow-lg" : "bg-background"}`}>
                  {plan.highlight && (
                    <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-primary px-3 py-0.5 text-xs font-semibold text-white">Mais popular</span>
                  )}
                  <div className="mb-4">
                    <h3 className="text-lg font-bold">{plan.name}</h3>
                    <p className="text-sm text-muted-foreground mt-0.5">{plan.desc}</p>
                    <div className="mt-3 flex items-end gap-1">
                      <span className="text-3xl font-extrabold">{plan.price}</span>
                      <span className="text-muted-foreground text-sm mb-1">{plan.period}</span>
                    </div>
                  </div>
                  <ul className="flex flex-col gap-2 mb-6 flex-1">
                    {plan.features.map((f, j) => (
                      <li key={j} className="flex items-center gap-2 text-sm">
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />
                        {f}
                      </li>
                    ))}
                  </ul>
                  <Link href="/sign-up">
                    <Button variant={plan.highlight ? "default" : "outline"} className="w-full">
                      {plan.cta}
                    </Button>
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── CTA ── */}
        <section className="py-20 md:py-24 bg-primary text-primary-foreground">
          <div className="container mx-auto px-4 md:px-6 flex flex-col items-center text-center gap-6">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl max-w-xl">
              Pronto para transformar sua loja?
            </h2>
            <p className="max-w-md text-primary-foreground/80 text-base md:text-lg">
              Junte-se a milhares de lojistas que modernizaram sua gestão com o Ur Store.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 w-full max-w-sm sm:max-w-none sm:w-auto">
              <Link href="/sign-up" className="contents">
                <Button size="lg" variant="secondary" className="h-12 px-8 w-full sm:w-auto font-semibold">
                  Começar gratuitamente <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* ── Footer ── */}
      <footer className="border-t py-10 bg-background">
        <div className="container mx-auto px-4 md:px-6 flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary">
              <Store className="h-4 w-4 text-primary-foreground" />
            </div>
            <span className="text-lg font-bold tracking-tight">Ur Store</span>
          </div>
          <p className="text-sm text-muted-foreground text-center md:text-left">
            &copy; {new Date().getFullYear()} Ur Store. Todos os direitos reservados.
          </p>
          <nav className="flex gap-4 text-sm text-muted-foreground">
            <a href="#" className="hover:text-primary transition-colors">Termos</a>
            <a href="#" className="hover:text-primary transition-colors">Privacidade</a>
            <a href="#" className="hover:text-primary transition-colors">Suporte</a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
