export type EventFeedbackCode =
  | "event-created"
  | "event-updated"
  | "event-deleted"
  | "requirement-created"
  | "requirement-updated"
  | "requirement-deleted"
  | "assignment-created"
  | "assignment-updated"
  | "assignment-deleted"
  | "confirmation-confirmed"
  | "confirmation-declined"
  | "bulk-reminders-queued"
  | "bulk-digests-queued"
  | "view-saved"
  | "view-default-saved"
  | "view-deleted"
  | "asset-created"
  | "asset-deleted"
  | "checklist-created"
  | "checklist-updated"
  | "checklist-deleted"
  | "invalid-form"
  | "duplicate-record"
  | "assignment-unavailable"
  | "forbidden";

export const eventFeedbackMessages: Record<
  EventFeedbackCode,
  { title: string; description: string; tone: "success" | "error" }
> = {
  "event-created": {
    title: "Evento criado",
    description: "O evento já entrou no calendário operacional.",
    tone: "success",
  },
  "event-updated": {
    title: "Evento atualizado",
    description: "Contexto, status e janela operacional foram sincronizados.",
    tone: "success",
  },
  "event-deleted": {
    title: "Evento removido",
    description: "Evento, requisitos e pacote operacional foram excluídos da base oficial.",
    tone: "success",
  },
  "requirement-created": {
    title: "Requisito criado",
    description: "A necessidade da equipe já impacta a cobertura do evento.",
    tone: "success",
  },
  "requirement-updated": {
    title: "Requisito atualizado",
    description: "Cobertura e gaps foram recalculados para este evento.",
    tone: "success",
  },
  "requirement-deleted": {
    title: "Requisito removido",
    description: "A demanda da equipe saiu do plano do evento.",
    tone: "success",
  },
  "assignment-created": {
    title: "Alocação criada",
    description: "A pessoa entrou na escala e a confirmação ficou pendente.",
    tone: "success",
  },
  "assignment-updated": {
    title: "Alocação atualizada",
    description: "A escala do evento foi ajustada e a confirmação foi reavaliada.",
    tone: "success",
  },
  "assignment-deleted": {
    title: "Alocação removida",
    description: "A escala foi enxugada e a cobertura do evento foi recalculada.",
    tone: "success",
  },
  "confirmation-confirmed": {
    title: "Presença confirmada",
    description: "A resposta do membro já aparece no radar operacional.",
    tone: "success",
  },
  "confirmation-declined": {
    title: "Presença recusada",
    description: "A coordenação já consegue tratar o gap aberto na escala.",
    tone: "success",
  },
  "bulk-reminders-queued": {
    title: "Lembretes em lote enfileirados",
    description: "Os eventos filtrados já entraram na fila de comunicação.",
    tone: "success",
  },
  "bulk-digests-queued": {
    title: "Digests em lote enfileirados",
    description: "A coordenação já pode acompanhar o pacote de eventos filtrados.",
    tone: "success",
  },
  "view-saved": {
    title: "Atalho salvo",
    description: "A visão atual de eventos foi persistida para reuso rápido.",
    tone: "success",
  },
  "view-default-saved": {
    title: "Visão padrão salva",
    description: "Ao abrir Eventos sem filtros, este recorte será retomado.",
    tone: "success",
  },
  "view-deleted": {
    title: "Atalho removido",
    description: "A lista de recortes salvos de Eventos foi atualizada.",
    tone: "success",
  },
  "asset-created": {
    title: "Material adicionado",
    description: "O pacote operacional recebeu um novo ativo.",
    tone: "success",
  },
  "asset-deleted": {
    title: "Material removido",
    description: "O hub operacional foi atualizado.",
    tone: "success",
  },
  "checklist-created": {
    title: "Checklist criado",
    description: "A execução do evento ganhou um novo item operacional.",
    tone: "success",
  },
  "checklist-updated": {
    title: "Checklist atualizado",
    description: "O status operacional do item foi sincronizado.",
    tone: "success",
  },
  "checklist-deleted": {
    title: "Checklist removido",
    description: "O item saiu do plano de execução do evento.",
    tone: "success",
  },
  "invalid-form": {
    title: "Formulário inválido",
    description: "Revise os campos obrigatórios antes de salvar.",
    tone: "error",
  },
  "duplicate-record": {
    title: "Registro duplicado",
    description: "Já existe um vínculo equivalente na fonte oficial.",
    tone: "error",
  },
  "assignment-unavailable": {
    title: "Pessoa não apta para esta alocação",
    description: "A pessoa precisa pertencer à equipe e estar ativa para entrar na escala.",
    tone: "error",
  },
  forbidden: {
    title: "Ação não permitida",
    description: "Seu papel não pode executar esta mutação.",
    tone: "error",
  },
};

export function isEventFeedbackCode(value?: string): value is EventFeedbackCode {
  if (!value) {
    return false;
  }

  return value in eventFeedbackMessages;
}
