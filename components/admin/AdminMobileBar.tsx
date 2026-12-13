"use client";

import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { AccountMenuItems } from "@/components/layout/AccountMenu";
import { BottomBar, BottomBarSpacer, SheetTab, TabLink } from "@/components/layout/MobileTabBar";
import { useUser } from "@/components/providers/UserProvider";
import { StoreIcon } from "@/components/ui/Icons";

const isActive = (pathname: string, href: string) =>
  href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(`${href}/`);

// Lo más usado va en la barra; el resto, en "Más"
const MAIN_TABS = [
  { href: "/admin", label: "Panel", icon: <DashboardIcon /> },
  { href: "/admin/productos", label: "Productos", icon: <BoxIcon /> },
  { href: "/admin/precios", label: "Precios", icon: <TagIcon /> },
  { href: "/admin/reportes", label: "Reportes", icon: <FlagIcon />, badge: true },
];

const MORE_LINKS = [
  { href: "/admin/categorias", label: "Categorías", icon: <FolderIcon /> },
  { href: "/admin/supermercados", label: "Supermercados", icon: <StoreIcon size={18} /> },
  { href: "/admin/usuarios", label: "Usuarios", icon: <UsersIcon /> },
];

/**
 * Navegación del panel admin en mobile: la misma barra inferior que la app (MobileTabBar)
 * con Panel, Productos, Precios, Reportes (con pendientes) y Más (resto de secciones y cuenta).
 */
export function AdminMobileBar({ pendingReports }: { pendingReports: number }) {
  const pathname = usePathname();
  return (
    <Suspense fallback={<BottomBarSpacer />}>
      <Bar pathname={pathname} pendingReports={pendingReports} />
    </Suspense>
  );
}

function Bar({ pathname, pendingReports }: { pathname: string; pendingReports: number }) {
  const user = useUser();
  const itemClass = (active: boolean) =>
    `flex h-11 w-full items-center gap-2.5 rounded-lg px-3 text-left text-sm transition-colors ${
      active ? "bg-verde/10 dark:bg-menta/10 font-bold text-verde dark:text-menta" : "font-medium text-texto dark:text-noche-texto hover:bg-crema dark:hover:bg-elevado"}`;

  return (
    <BottomBar label="Administración">
      {MAIN_TABS.map((tab) => (
        <TabLink key={tab.href} href={tab.href} label={tab.label} icon={tab.icon} active={isActive(pathname, tab.href)}
          badge={tab.badge ? pendingReports : undefined} badgeLabel="reportes pendientes" />
      ))}
      <SheetTab pathname={pathname} label="Más" menuLabel="Más opciones del panel"
        active={MORE_LINKS.some((l) => isActive(pathname, l.href))}
        icon={() => <DotsIcon />}>
        <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wide text-texto-suave dark:text-noche-suave">Secciones</p>
        {MORE_LINKS.map((l) => {
          const active = isActive(pathname, l.href);
          return (
            <Link key={l.href} href={l.href} role="menuitem" aria-current={active ? "page" : undefined} className={itemClass(active)}>
              {l.icon}
              {l.label}
            </Link>
          );
        })}
        <Link href="/listas" role="menuitem" className={`${itemClass(false)} text-naranja-texto dark:text-naranja-claro`}>
          <BackIcon />
          Volver a la app
        </Link>
        {user && (
          <div className="mt-1.5 border-t border-borde dark:border-noche-borde pt-1.5">
            <AccountMenuItems user={user} pathname={pathname} showAdminLink={false} />
          </div>
        )}
      </SheetTab>
    </BottomBar>
  );
}

function Svg({ size = 22, children }: { size?: number; children: ReactNode }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}

function DashboardIcon() {
  return <Svg><rect x="3" y="3" width="7" height="9" rx="1.5" /><rect x="14" y="3" width="7" height="5" rx="1.5" /><rect x="14" y="12" width="7" height="9" rx="1.5" /><rect x="3" y="16" width="7" height="5" rx="1.5" /></Svg>;
}

function BoxIcon() {
  return <Svg><path d="M21 8 12 3 3 8v8l9 5 9-5z" /><path d="m3 8 9 5 9-5M12 13v8" /></Svg>;
}

function TagIcon() {
  return <Svg><path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z" /><circle cx="7.5" cy="7.5" r="1.5" /></Svg>;
}

function FlagIcon() {
  return <Svg><path d="M4 21V4" /><path d="M4 4h13l-2.5 4L17 12H4" /></Svg>;
}

function DotsIcon() {
  return <Svg><circle cx="5" cy="12" r="1.2" /><circle cx="12" cy="12" r="1.2" /><circle cx="19" cy="12" r="1.2" /></Svg>;
}

function FolderIcon() {
  return <Svg size={18}><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /></Svg>;
}

function UsersIcon() {
  return <Svg size={18}><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0" /><path d="M16 4.5a3.5 3.5 0 0 1 0 7M21.5 20a6.5 6.5 0 0 0-4-6" /></Svg>;
}

function BackIcon() {
  return <Svg size={18}><path d="M19 12H5M11 18l-6-6 6-6" /></Svg>;
}
