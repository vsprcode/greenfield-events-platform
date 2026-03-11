export type PeopleFeedbackCode =
  | "member-created"
  | "member-updated"
  | "member-deleted"
  | "team-created"
  | "team-updated"
  | "team-deleted"
  | "followups-queued"
  | "roster-export-requested"
  | "view-saved"
  | "view-default-saved"
  | "view-deleted"
  | "invalid-form"
  | "duplicate-record"
  | "team-linked"
  | "member-linked";

export const peopleFeedbackMessages: Record<
  PeopleFeedbackCode,
  { title: string; description: string; tone: "success" | "error" }
> = {
  "member-created": {
    title: "Membro criado",
    description: "O catálogo humano foi atualizado na fonte oficial.",
    tone: "success",
  },
  "member-updated": {
    title: "Membro atualizado",
    description: "As mudanças já estão refletidas no roster e na saúde das equipes.",
    tone: "success",
  },
  "member-deleted": {
    title: "Membro removido",
    description: "O cadastro saiu da base oficial e os indicadores foram recalculados.",
    tone: "success",
  },
  "team-created": {
    title: "Equipe criada",
    description: "A nova equipe já faz parte do catálogo e pode receber membros.",
    tone: "success",
  },
  "team-updated": {
    title: "Equipe atualizada",
    description: "Capacidade, foco e onboarding foram sincronizados com a base oficial.",
    tone: "success",
  },
  "team-deleted": {
    title: "Equipe removida",
    description: "A equipe foi excluída da base oficial com sucesso.",
    tone: "success",
  },
  "followups-queued": {
    title: "Follow-ups enfileirados",
    description: "Os perfis críticos já entraram na fila de acompanhamento da coordenação.",
    tone: "success",
  },
  "roster-export-requested": {
    title: "Export do roster solicitado",
    description: "O recorte atual foi enviado para a fila de exports operacionais.",
    tone: "success",
  },
  "view-saved": {
    title: "Atalho salvo",
    description: "A visão atual de Membros foi persistida para acesso rápido.",
    tone: "success",
  },
  "view-default-saved": {
    title: "Visão padrão salva",
    description: "Ao abrir Membros sem filtros, este recorte será retomado.",
    tone: "success",
  },
  "view-deleted": {
    title: "Atalho removido",
    description: "A lista de atalhos persistidos de Membros foi atualizada.",
    tone: "success",
  },
  "invalid-form": {
    title: "Formulário inválido",
    description: "Revise os campos obrigatórios e os formatos antes de salvar.",
    tone: "error",
  },
  "duplicate-record": {
    title: "Registro duplicado",
    description: "Email, vínculo de usuário ou slug já existem na base oficial.",
    tone: "error",
  },
  "team-linked": {
    title: "Equipe com vínculos ativos",
    description: "Remova membros ligados a esta equipe antes de excluí-la.",
    tone: "error",
  },
  "member-linked": {
    title: "Membro com histórico ativo",
    description: "Remova alocações ligadas a este membro antes de excluí-lo.",
    tone: "error",
  },
};

export function isPeopleFeedbackCode(value?: string): value is PeopleFeedbackCode {
  if (!value) {
    return false;
  }

  return value in peopleFeedbackMessages;
}
