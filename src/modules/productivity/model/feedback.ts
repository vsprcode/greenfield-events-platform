export type ProductivityFeedbackCode =
  | "automation-created"
  | "automation-ran"
  | "automation-toggled"
  | "automation-deleted"
  | "automation-empty";

export const productivityFeedbackMessages: Record<
  ProductivityFeedbackCode,
  { title: string; description: string; tone: "success" | "error" }
> = {
  "automation-created": {
    title: "Playbook salvo",
    description: "A automação foi persistida e já pode ser executada a partir do dashboard.",
    tone: "success",
  },
  "automation-ran": {
    title: "Playbook executado",
    description: "A ação foi aplicada sobre o recorte salvo e a fila operacional foi atualizada.",
    tone: "success",
  },
  "automation-toggled": {
    title: "Playbook atualizado",
    description: "O estado ativo da automação foi ajustado.",
    tone: "success",
  },
  "automation-deleted": {
    title: "Playbook removido",
    description: "A automação saiu do deck de execução do usuário.",
    tone: "success",
  },
  "automation-empty": {
    title: "Nenhum alvo encontrado",
    description: "O recorte salvo não retornou itens suficientes para esta execução.",
    tone: "error",
  },
};

export function isProductivityFeedbackCode(value?: string): value is ProductivityFeedbackCode {
  if (!value) {
    return false;
  }

  return value in productivityFeedbackMessages;
}
