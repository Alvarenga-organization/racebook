"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Dumbbell, Flag, Images, LayoutDashboard, Package, UserRoundPen } from "lucide-react";
import { cn } from "@/lib/utils";

const links = [
  { href: "/painel", label: "Painel", icon: LayoutDashboard, exact: true },
  { href: "/painel/perfil", label: "Meu perfil", icon: UserRoundPen, exact: false },
  { href: "/painel/provas", label: "Provas", icon: Flag, exact: false },
  { href: "/painel/treinos", label: "Treinos", icon: Dumbbell, exact: false },
  { href: "/painel/equipamentos", label: "Equipamentos", icon: Package, exact: false },
  { href: "/painel/galeria", label: "Galeria", icon: Images, exact: false },
];

export function DashboardNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Navegação do painel"
      className="flex min-w-0 items-center gap-0.5 overflow-x-auto [scrollbar-width:none] sm:gap-1 [&::-webkit-scrollbar]:hidden"
    >
      {links.map(({ href, label, icon: Icon, exact }) => {
        const active = exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "inline-flex h-9 shrink-0 items-center gap-2 rounded-xl px-2.5 text-sm font-semibold transition-colors sm:px-3",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500",
              active ? "bg-navy-900 text-white" : "text-navy-600 hover:bg-navy-50 hover:text-navy-950",
            )}
          >
            <Icon className="size-4" aria-hidden="true" />
            <span className="hidden lg:inline">{label}</span>
            <span className="sr-only lg:hidden">{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
