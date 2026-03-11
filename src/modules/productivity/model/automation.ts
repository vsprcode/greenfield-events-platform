import type { ProductivityModuleKey } from "./productivity";

export type AutomationActionKey =
  | "events_reminders"
  | "events_digest"
  | "members_followup"
  | "members_export";

export interface AutomationPreset {
  id: string;
  moduleKey: ProductivityModuleKey;
  actionKey: AutomationActionKey;
  label: string;
  href: string;
  active: boolean;
  lastRunAt?: string;
  createdAt: string;
  updatedAt: string;
}

export const automationActionMeta: Record<
  AutomationActionKey,
  {
    moduleKey: ProductivityModuleKey;
    label: string;
    shortLabel: string;
    description: string;
  }
> = {
  events_reminders: {
    moduleKey: "events",
    label: "Lembretes de confirmação",
    shortLabel: "Lembretes",
    description: "Enfileira lembretes para eventos com respostas pendentes no recorte salvo.",
  },
  events_digest: {
    moduleKey: "events",
    label: "Digest operacional",
    shortLabel: "Digest",
    description: "Enfileira digest da coordenação para eventos críticos do recorte salvo.",
  },
  members_followup: {
    moduleKey: "members",
    label: "Follow-up de roster",
    shortLabel: "Follow-up",
    description: "Enfileira acompanhamento para perfis críticos ou de resposta baixa no recorte salvo.",
  },
  members_export: {
    moduleKey: "members",
    label: "Export do roster",
    shortLabel: "Export",
    description: "Solicita export do roster filtrado para repasse ou revisão fora do app.",
  },
};
