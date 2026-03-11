import Link from "next/link";
import { acceptInviteAction } from "@/modules/auth/server/identity-actions";
import { getInviteContextByToken } from "@/modules/auth/server/identity-store";
import { Button } from "@/shared/components/ui/button";
import { Field, Input } from "@/shared/components/ui/input";
import { Panel } from "@/shared/components/ui/panel";

interface AcceptInvitePageProps {
  searchParams?: Promise<{
    token?: string;
    feedback?: string;
  }>;
}

export default async function AcceptInvitePage({ searchParams }: AcceptInvitePageProps) {
  const params = searchParams ? await searchParams : undefined;
  const token = params?.token ?? "";
  const invite = token ? await getInviteContextByToken(token) : null;

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-3xl items-center px-4 py-10">
      <Panel variant="elevated" className="w-full p-6 sm:p-7">
        <p className="eyebrow text-[var(--accent)]">Convite</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-[-0.05em] text-[var(--foreground)]">
          Entrar no tenant
        </h1>
        <p className="mt-3 text-sm leading-7 text-[var(--foreground-soft)]">
          Complete sua senha para acessar o workspace com a organização e o papel já definidos.
        </p>

        {params?.feedback ? (
          <div className="surface-card-muted mt-5 rounded-[1.3rem] px-4 py-4 text-sm text-[var(--foreground-soft)]">
            {params.feedback}
          </div>
        ) : null}

        {!invite || invite.status !== "pending" || invite.expired ? (
          <div className="surface-card-muted mt-5 rounded-[1.3rem] px-4 py-4 text-sm text-[var(--foreground-soft)]">
            Convite inválido, expirado ou já consumido.
          </div>
        ) : (
          <>
            <div className="surface-card-muted mt-5 rounded-[1.3rem] px-4 py-4">
              <p className="text-sm font-semibold text-[var(--foreground)]">{invite.fullName}</p>
              <p className="mt-2 text-sm text-[var(--foreground-soft)]">{invite.email}</p>
              <p className="mt-2 text-sm text-[var(--foreground-soft)]">
                {invite.appName} · {invite.role}
              </p>
            </div>

            <form action={acceptInviteAction} className="mt-6 grid gap-3">
              <input type="hidden" name="token" value={token} />
              <Field label="Senha">
                <Input name="password" type="password" autoComplete="new-password" />
              </Field>
              <Field label="Confirmar senha">
                <Input name="confirmPassword" type="password" autoComplete="new-password" />
              </Field>
              <div className="flex items-center justify-between gap-3">
                <Link href="/login" className="text-sm text-[var(--foreground-soft)]">
                  Voltar ao login
                </Link>
                <Button type="submit">Aceitar convite</Button>
              </div>
            </form>
          </>
        )}
      </Panel>
    </main>
  );
}
