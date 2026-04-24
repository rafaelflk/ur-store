import * as React from "react";
import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { useAppContext } from "./AppContext";
import { ThemeToggle } from "./ThemeToggle";
import { Button } from "./ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import {
  LayoutDashboard,
  Package,
  Users,
  Truck,
  ShoppingCart,
  Receipt,
  Settings,
  LogOut,
  Menu,
  Shield,
  Store,
  FileSpreadsheet,
  UserCircle,
} from "lucide-react";
import { Sheet, SheetContent, SheetTrigger } from "./ui/sheet";
import { useSetActiveStore } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { GlobalSearch } from "./GlobalSearch";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, roles: ["admin", "manager", "seller", "finance", "stock"] },
  { href: "/sales", label: "Vendas", icon: ShoppingCart, roles: ["admin", "manager", "seller"] },
  { href: "/products", label: "Produtos", icon: Package, roles: ["admin", "manager", "seller", "stock"] },
  { href: "/customers", label: "Clientes", icon: Users, roles: ["admin", "manager", "seller"] },
  { href: "/suppliers", label: "Fornecedores", icon: Truck, roles: ["admin", "manager", "stock"] },
  { href: "/expenses", label: "Despesas", icon: Receipt, roles: ["admin", "manager", "finance"] },
  { href: "/reports", label: "Relatórios Contábeis", icon: FileSpreadsheet, roles: ["admin", "manager", "finance"] },
  { href: "/team", label: "Equipe", icon: Shield, roles: ["admin", "manager"] },
  { href: "/settings", label: "Configurações", icon: Settings, roles: ["admin", "manager"] },
  { href: "/logs", label: "Logs de Auditoria", icon: Store, roles: ["admin"] }, // Using store as a placeholder, can use FileText
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, activeStore, activeRole, logout, myStores } = useAppContext();
  const [location, setLocation] = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const setActiveStoreMutation = useSetActiveStore();
  const queryClient = useQueryClient();

  // Redirect to onboarding if authenticated but no stores
  React.useEffect(() => {
    if (myStores && myStores.length === 0 && location !== "/onboarding") {
      setLocation("/onboarding");
    }
  }, [myStores, location, setLocation]);

  if (!user || !activeStore) {
    return null; // or loading spinner, handled by parent router usually
  }

  const handleStoreSwitch = async (storeId: string) => {
    if (storeId === activeStore.id) return;
    try {
      await setActiveStoreMutation.mutateAsync({ data: { storeId } });
      queryClient.invalidateQueries({ queryKey: ["/api/stores/active"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stores"] });
    } catch (e) {
      console.error(e);
    }
  };

  const NavLinks = ({ className, onClick }: { className?: string; onClick?: () => void }) => (
    <nav className={cn("grid items-start gap-2 px-4 text-sm font-medium", className)}>
      {navItems.map((item) => {
        // Simple RBAC check
        if (activeRole && !item.roles.includes(activeRole)) return null;

        const isActive = location.startsWith(item.href);
        return (
          <Link key={item.href} href={item.href}>
            <span
              onClick={onClick}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-primary cursor-pointer",
                isActive ? "bg-muted text-primary" : ""
              )}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </span>
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="grid min-h-screen w-full md:grid-cols-[220px_1fr] lg:grid-cols-[280px_1fr]">
      <div className="hidden border-r bg-muted/40 md:block">
        <div className="flex h-full max-h-screen flex-col gap-2">
          <div className="flex h-14 items-center border-b px-4 lg:h-[60px] lg:px-6">
            <Link href="/dashboard">
              <span className="flex items-center gap-2 font-semibold cursor-pointer">
                {activeStore.logoUrl ? (
                  <img src={activeStore.logoUrl} alt="Logo" className="h-6 w-6 rounded-md object-cover" />
                ) : (
                  <Package className="h-6 w-6 text-primary" />
                )}
                <span className="truncate max-w-[140px]">{activeStore.name}</span>
              </span>
            </Link>
          </div>
          <div className="flex-1 overflow-auto py-2">
            <NavLinks />
          </div>
        </div>
      </div>
      <div className="flex flex-col">
        <header className="flex h-14 items-center gap-4 border-b bg-muted/40 px-4 lg:h-[60px] lg:px-6">
          <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon" className="shrink-0 md:hidden">
                <Menu className="h-5 w-5" />
                <span className="sr-only">Toggle navigation menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="flex flex-col">
              <div className="flex h-14 items-center border-b px-4 font-semibold">
                 {activeStore.name}
              </div>
              <NavLinks className="mt-4" onClick={() => setMobileMenuOpen(false)} />
            </SheetContent>
          </Sheet>
          <div className="w-full flex-1 flex items-center gap-3">
            <GlobalSearch />
            {/* Store Switcher */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="h-8 gap-1">
                  <Store className="h-4 w-4" />
                  <span className="hidden sm:inline-block">Alternar Loja</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                <DropdownMenuLabel>Minhas Lojas</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {myStores.map((ms) => (
                  <DropdownMenuItem
                    key={ms.store.id}
                    onClick={() => handleStoreSwitch(ms.store.id)}
                    className={ms.store.id === activeStore.id ? "bg-muted" : ""}
                  >
                    {ms.store.name}
                  </DropdownMenuItem>
                ))}
                <DropdownMenuSeparator />
                <Link href="/onboarding">
                  <DropdownMenuItem className="cursor-pointer">
                    Criar ou entrar em outra
                  </DropdownMenuItem>
                </Link>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          <ThemeToggle />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="rounded-full">
                <Avatar className="h-8 w-8">
                  {user.imageUrl && <AvatarImage src={user.imageUrl} />}
                  <AvatarFallback>{user.firstName?.charAt(0) ?? "U"}</AvatarFallback>
                </Avatar>
                <span className="sr-only">Toggle user menu</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Minha Conta</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <Link href="/profile">
                <DropdownMenuItem className="cursor-pointer">
                  <UserCircle className="mr-2 h-4 w-4" /> Meu Perfil
                </DropdownMenuItem>
              </Link>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={logout}>
                <LogOut className="mr-2 h-4 w-4" /> Sair
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </header>
        <main className="flex flex-1 flex-col gap-4 p-4 lg:gap-6 lg:p-6 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
