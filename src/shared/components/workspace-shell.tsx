"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowUpRight,
  CircleDot,
  ChevronsLeft,
  ChevronsRight,
  LogOut,
  Menu,
  MoreHorizontal,
  RefreshCcw,
  Settings2,
  Shield,
  X,
} from "lucide-react";
import { signOutAction, switchOrganizationAction } from "@/modules/auth/server/actions";
import type { AuthSession } from "@/modules/auth/model/auth-session";
import type { ThemeMode } from "@/modules/preferences/model/user-experience";
import { hasPermission } from "@/modules/auth/model/permissions";
import { buildWorkspaceNavigation } from "@/shared/config/workspace-navigation";
import { cn } from "@/shared/lib/cn";
import { resolveBrandAssetByTheme } from "@/shared/lib/organization-branding";
import { OrganizationLogoMark } from "./organization-logo-mark";
import { ThemeModeToggle } from "./theme-mode-toggle";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";

const fallbackOrganization = {
  id: "fallback",
  slug: "fallback",
  name: "Workspace",
  segment: "events",
  regionLabel: "Brasil",
  defaultTimezone: "America/Sao_Paulo",
  branding: {
    appName: "Workspace",
    shortName: "APP",
    logoMark: "APP",
    logoMarkDark: "",
    logoHorizontalMark: "",
    logoHorizontalMarkDark: "",
    faviconMark: "",
    coverImage: "",
    heroTitle: "Operação de eventos",
    heroSubtitle: "Agenda, escala e confirmação em um só lugar.",
    welcomeMessage: "Agenda, escala e confirmacao em um so lugar.",
    publicBlurb: "Base white label para equipes de eventos e midia.",
    metadataTitle: "Workspace",
    metadataDescription: "Base white label para equipes de eventos e midia.",
    announcementFooter: "Equipe Workspace · suporte@local",
    exportPrefix: "workspace",
    presetKey: "custom",
    accentColor: "#e8623a",
    accentStrongColor: "#cf4f2a",
    backgroundColor: "#fafaf8",
    backgroundSoftColor: "#f5f5f2",
    surfaceColor: "rgba(255,255,255,0.82)",
    surfaceStrongColor: "#ffffff",
    foregroundColor: "#1a1a1a",
    foregroundSoftColor: "#585850",
  },
  settings: {
    teamLabel: "Equipe",
    teamLabelPlural: "Equipes",
    memberLabel: "Membro",
    memberLabelPlural: "Membros",
    eventLabel: "Evento",
    eventLabelPlural: "Eventos",
    scheduleLabel: "Escala",
    serviceLabel: "Evento",
    primaryUseCase: "Operação",
    supportEmail: "suporte@local",
    defaultVenue: "Sede",
    primaryDomain: "",
    domainAliases: "",
    starterPack: "church-media",
    enableAutomation: true,
    enableNotifications: true,
    enableTrainingTracks: true,
    enableExports: true,
  },
};

const SIDEBAR_PREFERENCE_KEY = "greenfield:workspace-sidebar-collapsed";

function getRoleLabel(session: AuthSession) {
  if (session.user.platformRole === "platform_admin") {
    return "platform admin";
  }

  return session.user.role;
}

function isActivePath(pathname: string, href: string) {
  return pathname === href || (href !== "/workspace" && pathname.startsWith(href));
}

function getSafeOrganization(session: AuthSession) {
  return session.organization?.settings ? session.organization : fallbackOrganization;
}

function WorkspaceNavigationList({
  items,
  pathname,
  compact = false,
  collapsed = false,
  onNavigate,
}: {
  items: ReturnType<typeof buildWorkspaceNavigation>;
  pathname: string;
  compact?: boolean;
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  return (
    <nav className={compact ? "space-y-1.5" : "space-y-2"}>
      {items.map((item) => {
        const Icon = item.icon;
        const isActive = isActivePath(pathname, item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            title={collapsed ? `${item.label} · ${item.description}` : undefined}
            aria-label={collapsed ? item.label : undefined}
            className={cn(
              "block rounded-[1.3rem] border transition-all",
              collapsed
                ? "px-0 py-3"
                : compact
                  ? "px-3 py-3"
                  : "px-4 py-3",
              isActive
                ? "border-[var(--tone-accent-border)] bg-[var(--tone-accent-bg)] shadow-[var(--shadow-sm)]"
                : "border-transparent bg-[var(--surface)] hover:border-[var(--line)] hover:bg-[var(--surface-strong)]",
            )}
          >
            <div
              className={cn(
                "flex gap-3",
                collapsed ? "items-center justify-center" : "items-start",
              )}
            >
              <div
                className={cn(
                  "rounded-full p-2",
                  collapsed ? "mt-0" : "mt-0.5",
                  isActive ? "bg-[var(--surface-strong)]" : "bg-[var(--surface-muted)]",
                )}
              >
                <Icon
                  size={16}
                  className={isActive ? "text-[var(--accent)]" : "text-[var(--foreground-soft)]"}
                />
              </div>
              {collapsed ? (
                <span className="sr-only">{item.label}</span>
              ) : (
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-stone-900">{item.label}</span>
                    {isActive ? <CircleDot size={12} className="text-[var(--accent)]" /> : null}
                  </div>
                  <p className="mt-1 text-sm leading-6 text-stone-600">{item.description}</p>
                </div>
              )}
            </div>
          </Link>
        );
      })}
    </nav>
  );
}

function OrganizationSwitcher({
  memberships,
  activeOrganizationId,
  pathname,
  onSwitch,
}: {
  memberships: AuthSession["memberships"];
  activeOrganizationId: string;
  pathname: string;
  onSwitch?: () => void;
}) {
  if (memberships.length <= 1) {
    return null;
  }

  return (
    <div className="surface-card-muted rounded-[1.35rem] p-4">
      <div className="flex items-center gap-2">
        <RefreshCcw size={14} className="text-[var(--accent)]" />
        <p className="eyebrow text-[var(--accent)]">Troca de organização</p>
      </div>
      <div className="mt-4 space-y-2">
        {memberships.map((membership) => {
          const isActive = membership.organizationId === activeOrganizationId;

          return (
            <form key={membership.id} action={switchOrganizationAction}>
              <input type="hidden" name="organizationId" value={membership.organizationId} />
              <input type="hidden" name="redirectTo" value={pathname} />
              <button
                type="submit"
                onClick={onSwitch}
                className={cn(
                  "w-full rounded-[1.1rem] border px-3 py-3 text-left text-sm transition-colors",
                  isActive
                    ? "border-[var(--tone-accent-border)] bg-[var(--tone-accent-bg)] text-[var(--foreground)]"
                    : "border-[var(--line)] bg-[var(--surface)] text-[var(--foreground-soft)] hover:bg-[var(--surface-strong)]",
                )}
              >
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold">{membership.appName}</p>
                    <p className="mt-1 text-xs uppercase tracking-[0.14em]">{membership.role}</p>
                  </div>
                  {isActive ? <CircleDot size={14} className="text-[var(--accent)]" /> : null}
                </div>
              </button>
            </form>
          );
        })}
      </div>
    </div>
  );
}

export function WorkspaceShell({
  children,
  session,
  themeMode,
}: {
  children: React.ReactNode;
  session: AuthSession;
  themeMode: ThemeMode;
}) {
  const pathname = usePathname();
  const [isMenuOpen, setMenuOpen] = useState(false);
  const [isSidebarCollapsed, setSidebarCollapsed] = useState(false);
  const organization = getSafeOrganization(session);
  const navigation = buildWorkspaceNavigation(organization.settings);
  const resolvedLogoMark = resolveBrandAssetByTheme({
    defaultAsset: organization.branding.logoMark,
    darkAsset: organization.branding.logoMarkDark,
    themeMode,
  });
  const resolvedHorizontalLogoMark = resolveBrandAssetByTheme({
    defaultAsset:
      organization.branding.logoHorizontalMark || organization.branding.logoMark || organization.branding.appName,
    darkAsset:
      organization.branding.logoHorizontalMarkDark || organization.branding.logoMarkDark,
    themeMode,
  });
  const allowedItems = navigation.filter(
    (item) =>
      !item.permission ||
      hasPermission(session.user.role, item.permission, session.user.platformRole),
  );
  const primaryItems = allowedItems.filter((item) => item.group === "primary").slice(0, 4);
  const secondaryItems = allowedItems.filter((item) => item.group === "secondary");
  const activeItem = allowedItems.find((item) => isActivePath(pathname, item.href)) ?? allowedItems[0];

  useEffect(() => {
    const storedValue = window.localStorage.getItem(SIDEBAR_PREFERENCE_KEY);
    const animationFrame = window.requestAnimationFrame(() => {
      setSidebarCollapsed(storedValue === "true");
    });

    return () => window.cancelAnimationFrame(animationFrame);
  }, []);

  function toggleSidebar() {
    setSidebarCollapsed((currentValue) => {
      const nextValue = !currentValue;
      window.localStorage.setItem(SIDEBAR_PREFERENCE_KEY, String(nextValue));
      return nextValue;
    });
  }

  return (
    <div className="project-shell min-h-screen pb-24 lg:pb-0">
      <div className="mx-auto max-w-7xl px-3 py-3 sm:px-6 lg:px-8">
        <header className="sticky top-3 z-30 mb-3 lg:hidden">
          <div className="glass-card-strong flex items-center justify-between gap-3 rounded-[1.55rem] px-4 py-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <OrganizationLogoMark
                  logoMark={resolvedLogoMark}
                  shortName={organization.branding.shortName}
                  alt={`Logo de ${organization.branding.appName}`}
                  className="h-8 w-8 shrink-0"
                  imageClassName="p-1.5"
                  fallbackClassName="text-[11px]"
                />
                <Badge tone="neutral">{getRoleLabel(session)}</Badge>
              </div>
              <p className="mt-2 text-xs uppercase tracking-[0.16em] text-[var(--muted-foreground)]">
                {activeItem?.label ?? "Início"}
              </p>
              <h1 className="truncate text-lg font-semibold tracking-[-0.04em] text-stone-900">
                {organization.branding.appName}
              </h1>
            </div>

            <div className="flex items-center gap-2">
              <ThemeModeToggle currentTheme={themeMode} compact />
              <Button asChild variant="secondary" size="icon" className="shrink-0" href="/workspace/opcoes">
                <Settings2 size={18} />
                <span className="sr-only">Opções</span>
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="icon"
                className="shrink-0"
                aria-label="Abrir navegação"
                onClick={() => setMenuOpen(true)}
              >
                <Menu size={18} />
              </Button>
            </div>
          </div>
        </header>

        {isMenuOpen ? (
          <div className="fixed inset-0 z-40 lg:hidden">
            <button
              type="button"
              aria-label="Fechar navegação"
              className="absolute inset-0 bg-[rgba(16,16,12,0.42)]"
              onClick={() => setMenuOpen(false)}
            />
            <div className="absolute inset-y-0 right-0 flex w-full max-w-[22rem] flex-col gap-4 overflow-y-auto bg-[var(--background)] px-4 py-4 shadow-[var(--shadow-lg)]">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="eyebrow text-[var(--accent)]">Navegação</p>
                  <h2 className="mt-1 text-xl font-semibold tracking-[-0.04em] text-stone-900">
                    {organization.branding.appName}
                  </h2>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  size="icon"
                  aria-label="Fechar menu"
                  onClick={() => setMenuOpen(false)}
                >
                  <X size={18} />
                </Button>
              </div>

              <div className="surface-callout px-4 py-4">
                <OrganizationLogoMark
                  logoMark={resolvedHorizontalLogoMark}
                  shortName={organization.branding.appName}
                  alt={`Logo de ${organization.branding.appName}`}
                  className="h-14 w-full justify-center"
                  imageClassName="p-2"
                  fallbackClassName="px-4 text-base"
                  fallbackUppercase={false}
                />
                <p className="mt-3 text-sm leading-7 text-[var(--foreground-soft)]">
                  {organization.branding.heroSubtitle}
                </p>
              </div>

              <div className="rounded-[1.45rem] border border-[var(--line)] bg-[var(--surface)] px-4 py-4">
                <p className="eyebrow text-[var(--muted-foreground)]">Sessão ativa</p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-semibold tracking-[-0.04em] text-stone-900">
                    {session.user.name}
                  </h2>
                  <Badge tone="sage">{getRoleLabel(session)}</Badge>
                </div>
                <p className="mt-2 text-sm text-[var(--foreground-soft)]">{session.user.email}</p>
              </div>

              <WorkspaceNavigationList
                items={allowedItems}
                pathname={pathname}
                compact
                onNavigate={() => setMenuOpen(false)}
              />

              <OrganizationSwitcher
                memberships={session.memberships}
                activeOrganizationId={organization.id}
                pathname={pathname}
                onSwitch={() => setMenuOpen(false)}
              />

              <div className="surface-card-muted rounded-[1.35rem] p-4">
                <div className="flex items-center gap-2">
                  <Shield size={14} className="text-[var(--accent)]" />
                  <p className="eyebrow text-[var(--muted-foreground)]">Plataforma</p>
                </div>
                <p className="mt-2 text-sm leading-7 text-[var(--foreground-soft)]">
                  Base white label multi-organização com leitura adaptada para web e mobile.
                </p>
                <Link
                  href="/"
                  onClick={() => setMenuOpen(false)}
                  className="action-link mt-4 inline-flex items-center gap-2 text-sm"
                >
                  Voltar ao atlas
                  <ArrowUpRight size={14} />
                </Link>
              </div>

              <form action={signOutAction}>
                <Button variant="outline" type="submit" className="w-full justify-center">
                  <LogOut size={16} />
                  Encerrar sessão
                </Button>
              </form>
            </div>
          </div>
        ) : null}

        <div
          className={cn(
            "lg:grid lg:min-h-[calc(100vh-1.5rem)] lg:gap-4",
            isSidebarCollapsed ? "lg:grid-cols-[92px_1fr]" : "lg:grid-cols-[300px_1fr]",
          )}
        >
          <aside className="hidden lg:block">
            <div
              className={cn(
                "surface-card-strong h-full",
                isSidebarCollapsed ? "p-3" : "p-5",
              )}
            >
              <div
                className={cn(
                  "flex items-center gap-3",
                  isSidebarCollapsed ? "justify-center" : "justify-between",
                )}
              >
                {isSidebarCollapsed ? (
                  <OrganizationLogoMark
                    logoMark={resolvedLogoMark}
                    shortName={organization.branding.shortName}
                    alt={`Logo de ${organization.branding.appName}`}
                    className="h-11 w-11 shrink-0"
                    imageClassName="p-1.5"
                    fallbackClassName="text-xs"
                  />
                ) : (
                  <div className="min-w-0">
                    <p className="eyebrow text-[var(--muted-foreground)]">Workspace</p>
                    <h1 className="mt-2 truncate text-xl font-semibold tracking-[-0.04em] text-stone-900">
                      {organization.branding.appName}
                    </h1>
                  </div>
                )}
                <Button
                  type="button"
                  variant="secondary"
                  size="icon"
                  aria-label={isSidebarCollapsed ? "Expandir barra lateral" : "Recolher barra lateral"}
                  title={isSidebarCollapsed ? "Expandir barra lateral" : "Recolher barra lateral"}
                  onClick={toggleSidebar}
                >
                  {isSidebarCollapsed ? <ChevronsRight size={18} /> : <ChevronsLeft size={18} />}
                </Button>
              </div>

              {isSidebarCollapsed ? (
                <div className="mt-4 flex h-[calc(100%-4.5rem)] flex-col">
                  <div className="space-y-3">
                    <WorkspaceNavigationList
                      items={primaryItems}
                      pathname={pathname}
                      compact
                      collapsed
                    />
                    {secondaryItems.length ? (
                      <div className="border-t border-[var(--line)] pt-3">
                        <WorkspaceNavigationList
                          items={secondaryItems}
                          pathname={pathname}
                          compact
                          collapsed
                        />
                      </div>
                    ) : null}
                  </div>

                  <div className="mt-auto space-y-3 border-t border-[var(--line)] pt-3">
                    <Button
                      asChild
                      variant="secondary"
                      size="icon"
                      className="w-full"
                      href="/workspace/opcoes"
                      title="Opções"
                    >
                      <Settings2 size={16} />
                      <span className="sr-only">Opções</span>
                    </Button>
                    <Link
                      href="/"
                      className="flex h-11 items-center justify-center rounded-[1.1rem] border border-[var(--line)] bg-[var(--surface)] text-[var(--foreground-soft)] transition-colors hover:bg-[var(--surface-strong)]"
                      title="Voltar ao atlas"
                      aria-label="Voltar ao atlas"
                    >
                      <ArrowUpRight size={16} />
                    </Link>
                    <form action={signOutAction}>
                      <Button
                        variant="outline"
                        type="submit"
                        size="icon"
                        className="w-full"
                        title="Encerrar sessão"
                      >
                        <LogOut size={16} />
                        <span className="sr-only">Encerrar sessão</span>
                      </Button>
                    </form>
                  </div>
                </div>
              ) : (
                <>
                  <div className="surface-callout mt-5 px-4 py-4">
                    <OrganizationLogoMark
                      logoMark={resolvedHorizontalLogoMark}
                      shortName={organization.branding.appName}
                      alt={`Logo de ${organization.branding.appName}`}
                      className="h-16 w-full justify-center"
                      imageClassName="p-2"
                      fallbackClassName="px-4 text-lg"
                      fallbackUppercase={false}
                    />
                    <h1 className="mt-4 text-3xl font-semibold tracking-[-0.05em] text-stone-900">
                      {organization.branding.appName}
                    </h1>
                    <p className="mt-3 text-sm leading-7 text-[var(--foreground-soft)]">
                      {organization.branding.heroSubtitle}
                    </p>
                  </div>

                  <div className="mt-5 rounded-[1.45rem] border border-[var(--line)] bg-[var(--surface)] px-4 py-4">
                    <p className="eyebrow text-[var(--muted-foreground)]">Sessão ativa</p>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <h2 className="text-xl font-semibold tracking-[-0.04em] text-stone-900">
                        {session.user.name}
                      </h2>
                      <Badge tone="sage">{getRoleLabel(session)}</Badge>
                    </div>
                    <p className="mt-2 text-sm text-[var(--foreground-soft)]">{session.user.email}</p>
                    <p className="mt-3 text-xs uppercase tracking-[0.18em] text-[var(--muted-foreground)]">
                      {organization.name} · {organization.regionLabel}
                    </p>
                  </div>

                  <div className="mt-5">
                    <p className="eyebrow px-1 text-[var(--muted-foreground)]">Navegação principal</p>
                    <div className="mt-3">
                      <WorkspaceNavigationList items={primaryItems} pathname={pathname} />
                    </div>
                  </div>

                  {secondaryItems.length ? (
                    <div className="mt-5">
                      <p className="eyebrow px-1 text-[var(--muted-foreground)]">Gestão e apoio</p>
                      <div className="mt-3">
                        <WorkspaceNavigationList items={secondaryItems} pathname={pathname} />
                      </div>
                    </div>
                  ) : null}

                  <div className="mt-5 space-y-5">
                    <OrganizationSwitcher
                      memberships={session.memberships}
                      activeOrganizationId={organization.id}
                      pathname={pathname}
                    />

                    <div className="surface-card-muted rounded-[1.35rem] p-4">
                      <div className="flex items-center gap-2">
                        <Shield size={14} className="text-[var(--accent)]" />
                        <p className="eyebrow text-[var(--muted-foreground)]">Plataforma</p>
                      </div>
                      <p className="mt-2 text-sm leading-7 text-[var(--foreground-soft)]">
                        Use a home como ponto de decisão rápido; módulos mais profundos ficam no nível seguinte.
                      </p>
                      <Link href="/" className="action-link mt-4 inline-flex items-center gap-2 text-sm">
                        Voltar ao atlas
                        <ArrowUpRight size={14} />
                      </Link>
                    </div>

                    <form action={signOutAction}>
                      <Button variant="outline" type="submit" className="w-full justify-center">
                        <LogOut size={16} />
                        Encerrar sessão
                      </Button>
                    </form>
                  </div>
                </>
              )}
            </div>
          </aside>

          <main className="glass-card rounded-[1.75rem] p-4 sm:p-5 lg:p-6">
            <header className="mb-5 hidden border-b border-[var(--line)] pb-5 lg:block">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="eyebrow text-[var(--muted-foreground)]">
                    {activeItem?.label ?? "Início"}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-3">
                    <h2 className="text-xl font-semibold tracking-[-0.04em] text-stone-900">
                      {organization.branding.heroTitle}
                    </h2>
                    <Badge tone="neutral">{organization.settings.primaryUseCase}</Badge>
                  </div>
                  <p className="mt-2 text-sm text-stone-600">
                    Tenant ativo: {organization.branding.appName}. Suporte:{" "}
                    {organization.settings.supportEmail}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="icon"
                    aria-label={isSidebarCollapsed ? "Expandir barra lateral" : "Recolher barra lateral"}
                    title={isSidebarCollapsed ? "Expandir barra lateral" : "Recolher barra lateral"}
                    onClick={toggleSidebar}
                  >
                    {isSidebarCollapsed ? <ChevronsRight size={16} /> : <ChevronsLeft size={16} />}
                  </Button>
                  <ThemeModeToggle currentTheme={themeMode} compact />
                  <Button asChild variant="secondary" size="sm" href="/workspace/opcoes">
                    <Settings2 size={16} />
                    Opções
                  </Button>
                </div>
              </div>
            </header>

            {children}
          </main>
        </div>
      </div>

      <nav className="mobile-bottom-nav fixed inset-x-0 bottom-0 z-30 border-t border-[var(--line)] bg-[rgba(250,250,248,0.96)] px-2 pb-[calc(env(safe-area-inset-bottom)+0.6rem)] pt-2 backdrop-blur-[18px] lg:hidden">
        <div className="mx-auto grid max-w-xl grid-cols-5 gap-2">
          {primaryItems.map((item) => {
            const Icon = item.icon;
            const isActive = isActivePath(pathname, item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex min-h-16 flex-col items-center justify-center gap-1 rounded-[1.1rem] px-2 text-center transition-colors",
                  isActive
                    ? "bg-[var(--tone-accent-bg)] text-[var(--tone-accent-text)]"
                    : "text-[var(--foreground-soft)] hover:bg-[var(--surface-strong)]",
                )}
              >
                <Icon size={18} />
                <span className="text-[0.72rem] font-semibold tracking-[-0.02em]">
                  {item.mobileLabel}
                </span>
              </Link>
            );
          })}

          <button
            type="button"
            aria-label="Abrir mais opções"
            className="flex min-h-16 flex-col items-center justify-center gap-1 rounded-[1.1rem] px-2 text-center text-[var(--foreground-soft)] transition-colors hover:bg-[var(--surface-strong)]"
            onClick={() => setMenuOpen(true)}
          >
            <MoreHorizontal size={18} />
            <span className="text-[0.72rem] font-semibold tracking-[-0.02em]">Mais</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
