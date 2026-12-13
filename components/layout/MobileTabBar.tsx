"use client";

import Link from "next/link";
import { Suspense, useId, useRef, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { AccountMenuItems, initialsOf, useMenuState, UserIcon } from "@/components/layout/AccountMenu";
import { privateLinks, publicLinks } from "@/components/layout/Navbar";
import { useUser } from "@/components/providers/UserProvider";
import { MapPinIcon } from "@/components/ui/Icons";

const ICONS: Record<string, ReactNode> = {
  "/": <HomeIcon />,
  "/comparar": <CompareIcon />,
  "/listas": <ListIcon />,
  "/mapa": <MapPinIcon size={22} />,
};

/**
 * Navegación de mobile: barra fija abajo con íconos (Inicio, Comparar, Mis listas, Mapa y
 * Perfil o Ingresar). En desktop no se muestra: ahí está la barra de arriba (Navbar).
 * El panel admin tiene su propia barra (AdminMobileBar) armada con las mismas piezas.
 */
export function MobileTabBar() {
  const pathname = usePathname();
  if (pathname === "/login" || pathname === "/register" || pathname.startsWith("/admin")) return null;

  return (
    <Suspense fallback={<BottomBarSpacer />}>
      <TabBar pathname={pathname} />
    </Suspense>
  );
}

function TabBar({ pathname }: { pathname: string }) {
  const user = useUser();
  const links = user ? privateLinks : publicLinks;
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`));

  return (
    <BottomBar label="Navegación principal">
      {links.map((link) => (
        <TabLink key={link.href} href={link.href} label={link.label} icon={ICONS[link.href]} active={isActive(link.href)} />
      ))}
      {user ? (
        <SheetTab pathname={pathname} label="Perfil" menuLabel="Cuenta" buttonLabel={`Menú de ${user.name}`}
          active={pathname === "/mi-cuenta" || pathname === "/mis-reportes"}
          icon={(active) => <AvatarIcon initials={initialsOf(user)} active={active} />}>
          <AccountMenuItems user={user} pathname={pathname} />
        </SheetTab>
      ) : (
        <TabLink href="/login" label="Ingresar" icon={<UserIcon size={22} />} active={false} />
      )}
    </BottomBar>
  );
}

// ---------- Piezas compartidas con la barra del panel admin ----------

/** Reserva el alto de la barra para que no tape el final de la página. */
export function BottomBarSpacer() {
  return <div aria-hidden="true" className="h-[calc(4rem+env(safe-area-inset-bottom))] shrink-0 md:hidden" />;
}

/** Barra fija abajo, solo en mobile. Cada hijo es una pestaña (TabLink o SheetTab). */
export function BottomBar({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <BottomBarSpacer />
      <nav aria-label={label}
        className="fixed inset-x-0 bottom-0 z-40 border-t border-borde dark:border-noche-borde bg-white dark:bg-superficie pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_rgba(0,0,0,0.06)] md:hidden">
        <ul className="flex">{children}</ul>
      </nav>
    </>
  );
}

const tabClass = (active: boolean) =>
  `relative flex h-16 w-full flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors ${
    active ? "text-verde dark:text-menta" : "text-texto-suave dark:text-noche-suave hover:text-texto dark:hover:text-noche-texto"}`;

function ActiveMark({ active }: { active: boolean }) {
  return active ? <span aria-hidden="true" className="absolute inset-x-4 top-0 h-0.5 rounded-full bg-verde dark:bg-menta" /> : null;
}

/** Globo con un número sobre el ícono (por ejemplo, reportes pendientes). */
function Badge({ count }: { count?: number }) {
  if (!count) return null;
  return (
    <span className="absolute left-1/2 top-1.5 ml-1.5 min-w-[18px] rounded-full bg-naranja px-1 text-center text-[10px] font-bold leading-[18px] text-[#1F1208]">
      {count > 99 ? "99+" : count}
    </span>
  );
}

export function TabLink({ href, label, icon, active, badge, badgeLabel }: {
  href: string; label: string; icon: ReactNode; active: boolean; badge?: number; badgeLabel?: string;
}) {
  return (
    <li className="min-w-0 flex-1">
      <Link href={href} aria-current={active ? "page" : undefined} className={tabClass(active)}>
        <ActiveMark active={active} />
        {icon}
        <Badge count={badge} />
        <span className="max-w-full truncate px-1">{label}</span>
        {badge ? <span className="sr-only">, {badge} {badgeLabel ?? "pendientes"}</span> : null}
      </Link>
    </li>
  );
}

/** Pestaña que abre un menú sobre la barra (Perfil, Más). Se cierra al tocar afuera, con Escape o al navegar. */
export function SheetTab({ pathname, label, buttonLabel, menuLabel, icon, active: activeRoute, children }: {
  pathname: string;
  label: string;
  buttonLabel?: string;
  menuLabel: string;
  icon: (active: boolean) => ReactNode;
  active: boolean;
  children: ReactNode;
}) {
  const menuId = useId();
  const containerRef = useRef<HTMLLIElement>(null);
  const { open, toggle } = useMenuState(pathname, containerRef);
  const active = open || activeRoute;

  return (
    <li ref={containerRef} className="min-w-0 flex-1">
      <button type="button" aria-haspopup="menu" aria-expanded={open} aria-controls={menuId}
        aria-label={buttonLabel} onClick={toggle} className={tabClass(active)}>
        <ActiveMark active={active} />
        {icon(active)}
        <span className="max-w-full truncate px-1">{label}</span>
      </button>

      {open && (
        <>
          {/* Fondo oscuro: tocarlo cierra el menú (queda fuera de containerRef) */}
          <div aria-hidden="true" className="fixed inset-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] -z-10 bg-black/30" />
          <div id={menuId} role="menu" aria-label={menuLabel}
            className="appear fixed inset-x-3 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] max-h-[calc(100dvh-7rem)] overflow-y-auto rounded-2xl border border-borde dark:border-noche-borde bg-white dark:bg-superficie p-1.5 shadow-xl">
            {children}
          </div>
        </>
      )}
    </li>
  );
}

export function AvatarIcon({ initials, active }: { initials: string; active: boolean }) {
  return (
    <span aria-hidden="true"
      className={`grid size-[22px] place-items-center rounded-full text-[9px] font-extrabold ${
        active ? "bg-verde dark:bg-menta text-white dark:text-verde-oscuro" : "bg-mostaza text-verde"}`}>
      {initials}
    </span>
  );
}

function HomeIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />
    </svg>
  );
}

function CompareIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 20V11M12 20V4M18 20v-6M3 20h18" />
    </svg>
  );
}

function ListIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 6h11M9 12h11M9 18h11" />
      <circle cx="4.5" cy="6" r="1" />
      <circle cx="4.5" cy="12" r="1" />
      <circle cx="4.5" cy="18" r="1" />
    </svg>
  );
}
