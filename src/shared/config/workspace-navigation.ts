import {
  BarChart3,
  Building2,
  CalendarRange,
  ClipboardList,
  Inbox,
  KeyRound,
  LayoutDashboard,
  LifeBuoy,
  PlugZap,
  Rocket,
  Settings2,
  Shield,
  Sparkles,
  Users,
} from "lucide-react";
import type { PermissionKey } from "@/modules/auth/model/permissions";
import type { OrganizationSettings } from "@/modules/platform/model/organization";

export interface WorkspaceNavigationItem {
  href: string;
  label: string;
  mobileLabel: string;
  description: string;
  icon: typeof LayoutDashboard;
  permission: PermissionKey | null;
  group: "primary" | "secondary";
}

export function buildWorkspaceNavigation(
  settings: OrganizationSettings,
): WorkspaceNavigationItem[] {
  return [
    {
      href: "/workspace",
      label: "Início",
      mobileLabel: "Hoje",
      description: "Leitura rápida da operação, agenda e prioridades.",
      icon: LayoutDashboard,
      permission: null,
      group: "primary",
    },
    {
      href: "/workspace/inbox",
      label: "Inbox",
      mobileLabel: "Inbox",
      description: "Busca global, prioridades do dia e entrada leve para mobile.",
      icon: Inbox,
      permission: null,
      group: "primary",
    },
    {
      href: "/workspace/eventos",
      label: settings.eventLabelPlural,
      mobileLabel: "Agenda",
      description: "Calendário, requisitos, templates e escala.",
      icon: CalendarRange,
      permission: "events.view" as PermissionKey,
      group: "primary",
    },
    {
      href: "/workspace/membros",
      label: settings.memberLabelPlural,
      mobileLabel: settings.teamLabelPlural.length > 8 ? "Equipe" : settings.teamLabelPlural,
      description: `${settings.memberLabelPlural}, ${settings.teamLabelPlural.toLowerCase()} e competencias.`,
      icon: Users,
      permission: "members.view" as PermissionKey,
      group: "primary",
    },
    {
      href: "/workspace/operacao",
      label: "Operacao",
      mobileLabel: "Evento",
      description: "Hub operacional por evento e confirmações.",
      icon: ClipboardList,
      permission: "operations.view" as PermissionKey,
      group: "primary",
    },
    {
      href: "/workspace/producao",
      label: "Produção",
      mobileLabel: "Prod",
      description: "Runtime externo, deploys, backups e readiness de infraestrutura.",
      icon: Rocket,
      permission: "organization.manage" as PermissionKey,
      group: "secondary",
    },
    {
      href: "/workspace/acesso",
      label: "Acesso",
      mobileLabel: "Acesso",
      description: "Providers, convites, reset e política de sessão.",
      icon: KeyRound,
      permission: "organization.manage" as PermissionKey,
      group: "secondary",
    },
    {
      href: "/workspace/rollout",
      label: "Rollout",
      mobileLabel: "Deploy",
      description: "Domínios, canais, observabilidade e readiness de produção.",
      icon: Rocket,
      permission: "organization.manage" as PermissionKey,
      group: "secondary",
    },
    {
      href: "/workspace/comercial",
      label: "Comercial",
      mobileLabel: "Go-live",
      description: "Trial, billing, lifecycle e pressão de capacidade da conta.",
      icon: Building2,
      permission: "organization.manage" as PermissionKey,
      group: "secondary",
    },
    {
      href: "/workspace/onboarding",
      label: "Onboarding",
      mobileLabel: "Onboard",
      description: "Ativação guiada, starter pack e importação inicial.",
      icon: Sparkles,
      permission: "organization.manage" as PermissionKey,
      group: "secondary",
    },
    {
      href: "/workspace/integracoes",
      label: "Integrações",
      mobileLabel: "API",
      description: "API pública, webhooks, calendário e BI.",
      icon: PlugZap,
      permission: "organization.manage" as PermissionKey,
      group: "secondary",
    },
    {
      href: "/workspace/suporte",
      label: "Suporte",
      mobileLabel: "Suporte",
      description: "Playbooks, casos ativos e governança operacional.",
      icon: LifeBuoy,
      permission: "organization.manage" as PermissionKey,
      group: "secondary",
    },
    {
      href: "/workspace/opcoes",
      label: "Opções",
      mobileLabel: "Opções",
      description: "Perfil, aparência e preferências pessoais.",
      icon: Settings2,
      permission: null,
      group: "secondary",
    },
    {
      href: "/workspace/organizacao",
      label: "Organizacao",
      mobileLabel: "Org",
      description: "Branding, configuracao, recorrencia e trilhas.",
      icon: Building2,
      permission: "organization.manage" as PermissionKey,
      group: "secondary",
    },
    {
      href: "/workspace/insights",
      label: "Insights",
      mobileLabel: "Insights",
      description: "Cobertura, presenca, jobs e indicadores.",
      icon: BarChart3,
      permission: "reports.view" as PermissionKey,
      group: "secondary",
    },
    {
      href: "/workspace/admin",
      label: "Admin",
      mobileLabel: "Admin",
      description: "Governanca, tenancy, auditoria e readiness comercial.",
      icon: Shield,
      permission: "admin.manage" as PermissionKey,
      group: "secondary",
    },
  ];
}
