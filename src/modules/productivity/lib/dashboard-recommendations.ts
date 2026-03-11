import type { DashboardWorkflowSnapshot } from "@/modules/events/lib/event-insights";
import type { MemberSnapshot } from "@/modules/members/lib/member-insights";
import type { AuthSession } from "@/modules/auth/model/auth-session";
import { hasPermission } from "@/modules/auth/model/permissions";
import type { AutomationActionKey } from "../model/automation";

export interface DashboardRecommendation {
  id: string;
  tone: "accent" | "warning" | "critical" | "neutral";
  title: string;
  description: string;
  ctaLabel: string;
  href: string;
  actionKey?: AutomationActionKey;
}

export function buildDashboardRecommendations(options: {
  session: AuthSession;
  workflowSnapshot: DashboardWorkflowSnapshot;
  peopleSnapshot: MemberSnapshot & { attentionTeams?: MemberSnapshot["teamDirectory"] };
}) {
  const { session, workflowSnapshot, peopleSnapshot } = options;
  const canOperate = hasPermission(
    session.user.role,
    "operations.manage",
    session.user.platformRole,
  );
  const canManagePeople = hasPermission(
    session.user.role,
    "members.manage",
    session.user.platformRole,
  );

  const recommendations: DashboardRecommendation[] = [];

  if (canOperate && workflowSnapshot.pendingConfirmations > 0) {
    recommendations.push({
      id: "pending-confirmations",
      tone: "warning",
      title: `${workflowSnapshot.pendingConfirmations} confirmação(ões) em aberto`,
      description:
        "Dispare lembretes sobre o recorte de resposta pendente antes que a escala perca previsibilidade.",
      ctaLabel: "Disparar lembretes",
      href: "/workspace/eventos?view=radar",
      actionKey: "events_reminders",
    });
  }

  if (canOperate && workflowSnapshot.uncoveredEvents.length > 0) {
    recommendations.push({
      id: "critical-events",
      tone: "critical",
      title: `${workflowSnapshot.uncoveredEvents.length} evento(s) fora da zona saudável`,
      description:
        "Gere o digest do radar crítico para consolidar gaps, recusas e pendências num só pacote.",
      ctaLabel: "Gerar digest",
      href: "/workspace/eventos?view=radar&quick=attention",
      actionKey: "events_digest",
    });
  }

  if (canManagePeople && (peopleSnapshot.attentionTeams?.length ?? 0) > 0) {
    recommendations.push({
      id: "people-followup",
      tone: "warning",
      title: `${peopleSnapshot.attentionTeams?.length ?? 0} equipe(s) em atenção`,
      description:
        "Enfileire follow-up para os perfis críticos do roster antes de escalar novos eventos.",
      ctaLabel: "Enfileirar follow-up",
      href: "/workspace/membros?view=roster&quick=attention",
      actionKey: "members_followup",
    });
  }

  if (!canOperate && workflowSnapshot.ownUpcomingAssignments.length > 0) {
    const pendingAssignment = workflowSnapshot.ownUpcomingAssignments.find(
      (assignment) => assignment.confirmation.status === "pending",
    );

    if (pendingAssignment) {
      recommendations.push({
        id: "member-confirm",
        tone: "accent",
        title: "Você ainda tem confirmação pendente",
        description:
          "Abra o próximo evento para confirmar sua presença antes de perder o timing da coordenação.",
        ctaLabel: "Abrir evento",
        href: `/workspace/operacao?event=${workflowSnapshot.ownNextEvent?.slug ?? workflowSnapshot.nextEvent?.slug ?? ""}`,
      });
    } else if (workflowSnapshot.ownNextEvent) {
      recommendations.push({
        id: "member-next-event",
        tone: "neutral",
        title: `Seu próximo evento é ${workflowSnapshot.ownNextEvent.title}`,
        description:
          "Abra materiais, horário e contexto do evento sem passar por módulos gerenciais.",
        ctaLabel: "Ver meu evento",
        href: `/workspace/operacao?event=${workflowSnapshot.ownNextEvent.slug}`,
      });
    }
  }

  if (!canManagePeople && peopleSnapshot.ownProfile?.availability !== "available") {
    recommendations.push({
      id: "member-availability",
      tone: "warning",
      title: "Sua disponibilidade pede revisão",
      description:
        "Confira seu perfil e a próxima janela disponível para evitar conflito na escala.",
      ctaLabel: "Revisar perfil",
      href: "/workspace/membros?view=roster&quick=mine",
    });
  }

  if (!recommendations.length) {
    recommendations.push({
      id: "no-urgent-action",
      tone: "neutral",
      title: "Sem urgência crítica no momento",
      description:
        "A operação está estável neste recorte. Use a agenda curta para antecipar a próxima rodada.",
      ctaLabel: "Abrir agenda",
      href: "/workspace/eventos",
    });
  }

  return recommendations.slice(0, 3);
}
