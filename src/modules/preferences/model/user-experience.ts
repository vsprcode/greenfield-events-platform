export type ThemeMode = "light" | "dark";

export interface UserExperiencePreferences {
  themeMode: ThemeMode;
}

export const defaultUserExperiencePreferences: UserExperiencePreferences = {
  themeMode: "light",
};

export const userExperienceFeedbackMessages: Record<
  string,
  { title: string; description: string; tone: "success" | "error" }
> = {
  "appearance-updated": {
    title: "Aparência atualizada",
    description: "O modo visual foi salvo para este usuário no tenant ativo.",
    tone: "success",
  },
  "profile-updated": {
    title: "Perfil operacional atualizado",
    description: "Contato e disponibilidade foram sincronizados com o seu perfil vinculado.",
    tone: "success",
  },
  "preferences-error": {
    title: "Não foi possível salvar",
    description: "Revise os campos e tente novamente.",
    tone: "error",
  },
};
