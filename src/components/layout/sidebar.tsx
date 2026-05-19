"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/hooks/use-auth";
import {
  LayoutDashboard,
  Package,
  FolderTree,
  Users,
  ShoppingCart,
  FileText,
  CreditCard,
  BarChart3,
  UserCog,
  Settings,
  Warehouse,
  X,
} from "lucide-react";

const navItems = [
  { label: "Dashboard", href: "/", icon: LayoutDashboard, adminOnly: false },
  { label: "Products", href: "/products", icon: Package, adminOnly: false },
  { label: "Categories", href: "/categories", icon: FolderTree, adminOnly: false },
  { label: "Inventory", href: "/inventory", icon: Warehouse, adminOnly: false },
  { label: "Customers", href: "/customers", icon: Users, adminOnly: false },
  { label: "Orders", href: "/orders", icon: ShoppingCart, adminOnly: false },
  { label: "Invoices", href: "/invoices", icon: FileText, adminOnly: false },
  { label: "Payments", href: "/payments", icon: CreditCard, adminOnly: false },
  { label: "Reports", href: "/reports", icon: BarChart3, adminOnly: false },
  { label: "Users", href: "/users", icon: UserCog, adminOnly: true },
  { label: "Settings", href: "/settings", icon: Settings, adminOnly: true },
]

interface SidebarProps {
  onLinkClick?: () => void
}

export function Sidebar({ onLinkClick }: SidebarProps) {
  const pathname = usePathname();
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";

  const visibleItems = navItems.filter((item) => !item.adminOnly || isAdmin);

  return (
    <aside className="flex h-full w-full flex-col bg-sidebar text-sidebar-foreground">
      {/* Brand / Logo area */}
      <div className="flex h-14 items-center justify-between border-b border-sidebar-border px-4">
        <Link href="/" className="flex items-center gap-2 text-lg font-bold tracking-tight text-white">
          <Package className="size-5 text-sidebar-primary" />
          StockGrid
        </Link>
        {/* Close button — only rendered when inside mobile sheet */}
        {onLinkClick && (
          <button
            onClick={onLinkClick}
            className="rounded-lg p-1.5 text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-white"
          >
            <X className="size-5" />
          </button>
        )}
      </div>

      <nav className="flex-1 space-y-1 p-3">
        {visibleItems.map((item) => {
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onLinkClick} 
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "bg-sidebar-primary text-sidebar-primary-foreground"
                  : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
              )}
            >
              <item.icon className="size-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* Bottom section */}
      <div className="border-t border-sidebar-border p-3">
        <div className="flex items-center gap-3 rounded-lg px-3 py-2">
          <div className="flex size-8 items-center justify-center rounded-full bg-sidebar-primary text-xs font-bold text-white">
            {user?.name?.slice(0, 2).toUpperCase() ?? "??"}
          </div>
          <div className="flex-1 text-sm">
            <p className="font-medium text-sidebar-foreground">{user?.name ?? "User"}</p>
            <p className="text-xs text-sidebar-foreground/50">{user?.email}</p>
          </div>
        </div>
      </div>
    </aside>
  );
}
