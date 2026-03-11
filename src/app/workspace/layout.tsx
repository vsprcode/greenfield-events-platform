import { requireSession } from "@/modules/auth/server/session";
import { getUserExperiencePreferences } from "@/modules/preferences/server/user-experience-store";
import { WorkspaceShell } from "@/shared/components/workspace-shell";

export default async function WorkspaceLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await requireSession();
  const preferences = await getUserExperiencePreferences(session.user.id, session.organization.id);

  return (
    <WorkspaceShell session={session} themeMode={preferences.themeMode}>
      {children}
    </WorkspaceShell>
  );
}
