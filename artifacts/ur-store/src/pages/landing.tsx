import React from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { useAuth } from "@clerk/react";
import { 
  ArrowRight, 
  BarChart3, 
  Box, 
  CheckCircle2, 
  ChevronRight, 
  CreditCard, 
  LayoutDashboard, 
  ShieldCheck, 
  ShoppingCart,
  Store, 
  Users 
} from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";

export default function Landing() {
  const { isSignedIn } = useAuth();
  const isAuthenticated = !!isSignedIn;

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-16 items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
              <Store className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="text-xl font-bold tracking-tight">Ur Store</span>
          </div>
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            <a href="#features" className="transition-colors hover:text-primary">Recursos</a>
            <a href="#benefits" className="transition-colors hover:text-primary">Benefícios</a>
            <a href="#pricing" className="transition-colors hover:text-primary">Preços</a>
          </nav>
          <div className="flex items-center gap-4">
            <ThemeToggle />
            {isAuthenticated ? (
              <Link href="/dashboard">
                <Button>
                  Ir para Dashboard <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            ) : (
              <Link href="/sign-in">
                <Button>
                  Entrar <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden pt-24 pb-32 lg:pt-36 lg:pb-40">
          <div className="absolute inset-0 bg-grid-slate-900/[0.04] bg-[bottom_1px_center] dark:bg-grid-slate-400/[0.05] dark:bg-[bottom_1px_center] transition-all" />
          <div className="container relative z-10 mx-auto px-4 md:px-6">
            <div className="flex flex-col items-center text-center space-y-8">
              <div className="inline-flex items-center rounded-full border px-3 py-1 text-sm font-medium">
                <span className="flex h-2 w-2 rounded-full bg-primary mr-2"></span>
                A nova central de comando para lojistas
              </div>
              <h1 className="max-w-4xl text-5xl font-extrabold tracking-tight sm:text-6xl md:text-7xl lg:text-8xl">
                Gerencie sua loja com <span className="text-primary">confiança</span>
              </h1>
              <p className="max-w-2xl text-lg text-muted-foreground sm:text-xl leading-relaxed">
                Produtos, clientes, vendas, despesas e equipe — tudo em um só lugar. O Ur Store é o SaaS definitivo para lojistas brasileiros que buscam crescimento e organização.
              </p>
              <div className="flex flex-col sm:flex-row items-center gap-4 pt-4">
                <Link href="/sign-up">
                  <Button size="lg" className="h-14 px-8 text-base w-full sm:w-auto">
                    Começar agora <ArrowRight className="ml-2 h-5 w-5" />
                  </Button>
                </Link>
                <Button size="lg" variant="outline" className="h-14 px-8 text-base w-full sm:w-auto">
                  Falar com especialista
                </Button>
              </div>
            </div>
          </div>
          
          {/* Mockup */}
          <div className="container mx-auto px-4 md:px-6 mt-20 relative">
            <div className="rounded-xl overflow-hidden border bg-background shadow-2xl mx-auto max-w-5xl relative">
              <div className="absolute inset-0 bg-gradient-to-t from-background to-transparent z-10 h-32 bottom-0 top-auto"></div>
              <img 
                src="/images/hero-dashboard.png" 
                alt="Dashboard do Ur Store" 
                className="w-full h-auto object-cover"
              />
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section id="features" className="py-24 bg-muted/50">
          <div className="container px-4 md:px-6">
            <div className="flex flex-col items-center justify-center space-y-4 text-center mb-16">
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl md:text-5xl">Tudo que você precisa</h2>
              <p className="max-w-[800px] text-muted-foreground md:text-lg">
                Substitua planilhas e sistemas antigos por uma plataforma moderna, rápida e fácil de usar.
              </p>
            </div>
            
            <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
              {[
                { icon: LayoutDashboard, title: "Dashboard Inteligente", desc: "Acompanhe métricas em tempo real, lucro estimado, top produtos e tendências de vendas." },
                { icon: Box, title: "Gestão de Estoque", desc: "Controle de produtos, categorias, fornecedores e alertas automáticos de estoque baixo." },
                { icon: ShoppingCart, title: "Ponto de Venda", desc: "Registre vendas rapidamente, aplique descontos, controle parcelamentos e emita recibos." },
                { icon: Users, title: "CRM Integrado", desc: "Histórico de compras por cliente, dados de contato mascarados e gestão de relacionamento." },
                { icon: CreditCard, title: "Controle Financeiro", desc: "Gestão de despesas, contas a pagar, categorias financeiras e visão clara do seu lucro." },
                { icon: ShieldCheck, title: "Controle de Acesso", desc: "Convide sua equipe com níveis de permissão específicos (vendedor, gerente, estoque, etc)." }
              ].map((feature, i) => (
                <div key={i} className="flex flex-col items-start p-6 bg-background rounded-xl border shadow-sm transition-all hover:shadow-md">
                  <div className="rounded-lg bg-primary/10 p-3 mb-4">
                    <feature.icon className="h-6 w-6 text-primary" />
                  </div>
                  <h3 className="text-xl font-bold mb-2">{feature.title}</h3>
                  <p className="text-muted-foreground leading-relaxed">
                    {feature.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Bento Grid Visuals */}
        <section className="py-24 overflow-hidden">
          <div className="container px-4 md:px-6">
            <div className="grid md:grid-cols-2 gap-12 items-center">
              <div>
                <h2 className="text-3xl font-bold tracking-tight sm:text-4xl mb-6">Feito para o varejo moderno</h2>
                <p className="text-lg text-muted-foreground mb-8">
                  Acompanhe sua loja de qualquer lugar. Nosso design responsivo garante que você tenha todo o controle na palma da mão, com a mesma potência do desktop.
                </p>
                <ul className="space-y-4">
                  {[
                    "Design responsivo e Dark Mode",
                    "Aprovação de novos membros da equipe",
                    "Logs de auditoria de segurança",
                    "Múltiplas lojas na mesma conta"
                  ].map((item, i) => (
                    <li key={i} className="flex items-center gap-3">
                      <CheckCircle2 className="h-5 w-5 text-primary" />
                      <span className="text-base font-medium">{item}</span>
                    </li>
                  ))}
                </ul>
                <Link href="/sign-up">
                  <Button className="mt-8" size="lg">
                    Criar minha conta
                  </Button>
                </Link>
              </div>
              <div className="relative">
                <img 
                  src="/images/mobile-app.png" 
                  alt="App Mobile" 
                  className="rounded-2xl shadow-2xl mx-auto max-w-[300px] border rotate-[-2deg] transition-transform hover:rotate-0"
                />
              </div>
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="border-t py-24 bg-primary/5">
          <div className="container px-4 md:px-6 text-center">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl md:text-5xl mb-6">Pronto para transformar sua loja?</h2>
            <p className="max-w-[600px] mx-auto text-lg text-muted-foreground mb-8">
              Junte-se a milhares de lojistas que estão modernizando sua gestão com o Ur Store.
            </p>
            <Link href="/sign-up">
              <Button size="lg" className="h-14 px-8 text-lg">
                Começar gratuitamente
              </Button>
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t py-12 bg-background">
        <div className="container px-4 md:px-6 flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-2">
            <Store className="h-6 w-6 text-primary" />
            <span className="text-xl font-bold tracking-tight">Ur Store</span>
          </div>
          <p className="text-sm text-muted-foreground">
            &copy; {new Date().getFullYear()} Ur Store. Todos os direitos reservados.
          </p>
        </div>
      </footer>
    </div>
  );
}
