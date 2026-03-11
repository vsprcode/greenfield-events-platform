import Link from "next/link";
import {
  completePasswordResetAction,
  requestPasswordResetFromLoginAction,
} from "@/modules/auth/server/identity-actions";
import { getPasswordResetContextByToken } from "@/modules/auth/server/identity-store";
import { Button } from "@/shared/components/ui/button";
import { Field, Input } from "@/shared/components/ui/input";
import { Panel } from "@/shared/components/ui/panel";

interface ResetPasswordPageProps {
  searchParams?: Promise<{
    token?: string;
    feedback?: string;
  }>;
}

export default async function ResetPasswordPage({ searchParams }: ResetPasswordPageProps) {
  const params = searchParams ? await searchParams : undefined;
  const token = params?.token ?? "";
  const reset = token ? await getPasswordResetContextByToken(token) : null;

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-3xl items-center px-4 py-10">
      <Panel variant="elevated" className="w-full p-6 sm:p-7">
        <p className="eyebrow text-[var(--accent)]">Reset</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-[-0.05em] text-[var(--foreground)]">
          Recuperar acesso
        </h1>
        <p className="mt-3 text-sm leading-7 text-[var(--foreground-soft)]">
          Gere um link de reset pelo e-mail da conta ou finalize a nova senha se você já tem um token válido.
        </p>

        {params?.feedback ? (
          <div className="surface-card-muted mt-5 rounded-[1.3rem] px-4 py-4 text-sm text-[var(--foreground-soft)]">
            {params.feedback}
          </div>
        ) : null}

        <div className="mt-5 grid gap-5 lg:grid-cols-[0.95fr_1.05fr]">
          <div className="surface-card-muted rounded-[1.3rem] px-4 py-4">
            <p className="text-sm font-semibold text-[var(--foreground)]">Solicitar link</p>
            <form action={requestPasswordResetFromLoginAction} className="mt-4 grid gap-3">
              <Field label="Email">
                <Input name="email" type="email" autoComplete="email" />
              </Field>
              <div className="flex justify-end">
                <Button type="submit" variant="secondary">Gerar link</Button>
              </div>
            </form>
          </div>

          <div className="surface-card-muted rounded-[1.3rem] px-4 py-4">
            <p className="text-sm font-semibold text-[var(--foreground)]">Concluir reset</p>
            {!reset || reset.status !== "pending" || reset.expired ? (
              <p className="mt-4 text-sm leading-7 text-[var(--foreground-soft)]">
                Informe o e-mail ao lado para gerar um novo link, ou abra esta tela com um token válido.
              </p>
            ) : (
              <>
                <p className="mt-3 text-sm leading-7 text-[var(--foreground-soft)]">
                  {reset.name} · {reset.email} · {reset.appName}
                </p>
                <form action={completePasswordResetAction} className="mt-4 grid gap-3">
                  <input type="hidden" name="token" value={token} />
                  <Field label="Nova senha">
                    <Input name="password" type="password" autoComplete="new-password" />
                  </Field>
                  <Field label="Confirmar senha">
                    <Input name="confirmPassword" type="password" autoComplete="new-password" />
                  </Field>
                  <div className="flex items-center justify-between gap-3">
                    <Link href="/login" className="text-sm text-[var(--foreground-soft)]">
                      Voltar ao login
                    </Link>
                    <Button type="submit">Atualizar senha</Button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      </Panel>
    </main>
  );
}
