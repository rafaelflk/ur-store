import React, { useState, useRef, useEffect } from "react";
import { useLocation } from "wouter";
import { Search, Package, Users, Truck, X } from "lucide-react";
import { Input } from "./ui/input";
import { useListProducts, useListCustomers, useListSuppliers } from "@workspace/api-client-react";
import { useAppContext } from "./AppContext";
import { cn } from "@/lib/utils";

interface SearchResult {
  id: string;
  label: string;
  sub?: string;
  href: string;
  icon: React.ReactNode;
}

export function GlobalSearch() {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [, setLocation] = useLocation();
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const { activeStore } = useAppContext();

  const { data: products } = useListProducts({ query: { enabled: !!activeStore?.id } });
  const { data: customers } = useListCustomers({ query: { enabled: !!activeStore?.id } });
  const { data: suppliers } = useListSuppliers({ query: { enabled: !!activeStore?.id } });

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
      if (e.key === "Escape") {
        setOpen(false);
        setQuery("");
        inputRef.current?.blur();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const q = query.toLowerCase().trim();
  const results: SearchResult[] = [];

  if (q.length >= 2) {
    (products || [])
      .filter((p) => p.name.toLowerCase().includes(q) || p.sku?.toLowerCase().includes(q))
      .slice(0, 4)
      .forEach((p) =>
        results.push({
          id: p.id,
          label: p.name,
          sub: `SKU: ${p.sku}`,
          href: "/products",
          icon: <Package className="h-4 w-4 text-blue-500" />,
        }),
      );

    (customers || [])
      .filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.email?.toLowerCase().includes(q) ||
          c.phone?.includes(q),
      )
      .slice(0, 4)
      .forEach((c) =>
        results.push({
          id: c.id,
          label: c.name,
          sub: c.email || c.phone || undefined,
          href: `/customers/${c.id}`,
          icon: <Users className="h-4 w-4 text-emerald-500" />,
        }),
      );

    (suppliers || [])
      .filter((s) => s.name.toLowerCase().includes(q))
      .slice(0, 3)
      .forEach((s) =>
        results.push({
          id: s.id,
          label: s.name,
          sub: s.contact || undefined,
          href: "/suppliers",
          icon: <Truck className="h-4 w-4 text-orange-500" />,
        }),
      );
  }

  const handleSelect = (href: string) => {
    setLocation(href);
    setOpen(false);
    setQuery("");
  };

  return (
    <div ref={containerRef} className="relative w-full max-w-sm">
      <div className="relative">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground pointer-events-none" />
        <Input
          ref={inputRef}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          placeholder="Buscar... (Ctrl+K)"
          className="pl-8 pr-8 h-9 text-sm bg-background"
        />
        {query && (
          <button
            className="absolute right-2.5 top-2.5 text-muted-foreground hover:text-foreground"
            onClick={() => {
              setQuery("");
              setOpen(false);
            }}
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {open && q.length >= 2 && (
        <div className="absolute top-full mt-1 left-0 w-[340px] bg-popover border rounded-lg shadow-lg z-50 overflow-hidden">
          {results.length === 0 ? (
            <div className="px-4 py-6 text-center text-sm text-muted-foreground">
              Nenhum resultado encontrado para "{query}"
            </div>
          ) : (
            <ul className="max-h-80 overflow-y-auto py-1">
              {results.map((r) => (
                <li key={`${r.href}-${r.id}`}>
                  <button
                    className={cn(
                      "flex items-center gap-3 w-full px-3 py-2 text-left text-sm",
                      "hover:bg-muted transition-colors",
                    )}
                    onClick={() => handleSelect(r.href)}
                  >
                    <span className="shrink-0">{r.icon}</span>
                    <span className="flex flex-col min-w-0">
                      <span className="font-medium truncate">{r.label}</span>
                      {r.sub && (
                        <span className="text-xs text-muted-foreground truncate">{r.sub}</span>
                      )}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
