import { requirePermission } from "@/modules/auth/server/session";
import { getOnboardingSnapshot } from "@/modules/platform/server/platform-growth-store";
import {
  importMembersFromCsvAction,
  updateOnboardingStepAction,
} from "@/modules/platform/server/platform-growth-actions";
import { PageIntro } from "@/shared/components/page-intro";
import { Button } from "@/shared/components/ui/button";
import { Field, Textarea } from "@/shared/components/ui/input";
import { Panel } from "@/shared/components/ui/panel";

interface OnboardingPageProps {
  searchParams?: Promise<{
    feedback?: string;
  }>;
}

export default async function WorkspaceOnboardingPage({ searchParams }: OnboardingPageProps) {
  const session = await requirePermission("organization.manage");
  const params = searchParams ? await searchParams : undefined;
  const onboarding = await getOnboardingSnapshot(session.organization.id);

  return (
    <div className="space-y-6">
      <PageIntro
        eyebrow="Onboarding"
        title="Ativação comercial do tenant"
        description="Wizard de setup, starter pack, importação inicial e checklist de go-live para sair do zero ao primeiro evento sem apoio manual intenso."
      />

      {params?.feedback ? (
        <Panel className="p-4">
          <p className="text-sm text-[var(--foreground-soft)]">
            Feedback: <span className="font-semibold text-[var(--foreground)]">{params.feedback}</span>
          </p>
        </Panel>
      ) : null}

      <section className="grid gap-4 xl:grid-cols-4">
        <MetricCard label="Status" value={onboarding.run?.status ?? "draft"} description="Estado atual da ativação do tenant." />
        <MetricCard label="Fase" value={onboarding.run?.currentPhase ?? "setup"} description="Onde o tenant está dentro do wizard." />
        <MetricCard label="Conclusão" value={`${onboarding.run?.completionPercent ?? 0}%`} description="Progresso consolidado do onboarding." />
        <MetricCard label="Starter pack" value={session.organization.settings.starterPack} description="Acelerador atual aplicado ao tenant." />
      </section>

      <section className="grid gap-5 xl:grid-cols-[0.95fr_1.05fr]">
        <Panel tone="strong" className="p-5">
          <p className="eyebrow text-[var(--accent)]">Checklist guiado</p>
          <div className="mt-4 space-y-3">
            {onboarding.steps.map((step) => (
              <div key={step.id} className="surface-card-muted rounded-[1.3rem] px-4 py-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[var(--foreground)]">{step.label}</p>
                    <p className="mt-1 text-xs uppercase tracking-[0.14em] text-[var(--foreground-soft)]">
                      {step.stepKey} · {step.ownerLabel}
                    </p>
                  </div>
                  <span className="status-pill bg-white/82 text-stone-700">{step.status}</span>
                </div>
                <form action={updateOnboardingStepAction} className="mt-3 flex gap-2">
                  <input type="hidden" name="stepId" value={step.id} />
                  <input type="hidden" name="status" value={step.status === "done" ? "doing" : "done"} />
                  <Button type="submit" variant="secondary" size="sm">
                    {step.status === "done" ? "Voltar para em andamento" : "Marcar como concluído"}
                  </Button>
                </form>
              </div>
            ))}
          </div>
        </Panel>

        <Panel tone="strong" className="p-5">
          <p className="eyebrow text-[var(--accent)]">Importação inicial</p>
          <p className="mt-3 text-sm leading-7 text-[var(--foreground-soft)]">
            Formato CSV simples por linha: <strong>nome,email,telefone,equipe,cargo</strong>.
          </p>
          <form action={importMembersFromCsvAction} className="mt-4 grid gap-3">
            <Field label="CSV de membros">
              <Textarea
                name="csvText"
                defaultValue={`Ana Souza,ana@tenant.local,+55 11 99999-0001,Áudio,Técnica de áudio\nBruno Lima,bruno@tenant.local,+55 11 99999-0002,Transmissão,Switcher`}
              />
            </Field>
            <div className="flex justify-end">
              <Button type="submit">Importar roster</Button>
            </div>
          </form>

          <div className="mt-5 grid gap-3">
            {onboarding.imports.map((batch) => (
              <div key={batch.id} className="surface-card-muted rounded-[1.3rem] px-4 py-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-[var(--foreground)]">{batch.sourceSummary}</p>
                  <span className="status-pill bg-white/82 text-stone-700">{batch.status}</span>
                </div>
                <p className="mt-2 text-sm text-[var(--foreground-soft)]">
                  {batch.importedRows}/{batch.totalRows} importadas · {batch.failedRows} falhas
                </p>
              </div>
            ))}
          </div>
        </Panel>
      </section>
    </div>
  );
}

function MetricCard({
  label,
  value,
  description,
}: {
  label: string;
  value: string;
  description: string;
}) {
  return (
    <Panel className="p-4">
      <p className="eyebrow text-[var(--accent)]">{label}</p>
      <h2 className="mt-3 text-2xl font-semibold tracking-[-0.04em] text-[var(--foreground)]">
        {value}
      </h2>
      <p className="mt-2 text-sm leading-7 text-[var(--foreground-soft)]">{description}</p>
    </Panel>
  );
}
