import { requirePermission } from "@/modules/auth/server/session";
import { getOnboardingSnapshot } from "@/modules/platform/server/platform-growth-store";
import { updateCommercialLifecycleAction } from "@/modules/platform/server/platform-operations-actions";
import { getCommercialOverview } from "@/modules/platform/server/platform-operations-store";
import { PageIntro } from "@/shared/components/page-intro";
import { Button } from "@/shared/components/ui/button";
import { Field, Input, Select } from "@/shared/components/ui/input";
import { Panel } from "@/shared/components/ui/panel";

interface ComercialPageProps {
  searchParams?: Promise<{
    feedback?: string;
  }>;
}

export default async function WorkspaceComercialPage({ searchParams }: ComercialPageProps) {
  const session = await requirePermission("organization.manage");
  const params = searchParams ? await searchParams : undefined;
  const [overview, onboarding] = await Promise.all([
    getCommercialOverview(session.organization.id),
    getOnboardingSnapshot(session.organization.id),
  ]);

  return (
    <div className="space-y-6">
      <PageIntro
        eyebrow="Comercial"
        title="Go-live, trial, billing e saúde da conta"
        description="A Fase 10 fecha a operação comercial do tenant: ativação, plano, contrato, saúde e pressão de capacidade para expansão."
      />

      {params?.feedback ? (
        <Panel className="p-4">
          <p className="text-sm text-[var(--foreground-soft)]">
            Feedback: <span className="font-semibold text-[var(--foreground)]">{params.feedback}</span>
          </p>
        </Panel>
      ) : null}

      <section className="grid gap-4 xl:grid-cols-5">
        <MetricCard label="Stage" value={overview.lifecycle.lifecycleStage} description="Momento comercial atual do tenant." />
        <MetricCard label="Plano" value={overview.billing.planKey} description={overview.billing.priceLabel} />
        <MetricCard label="Health" value={`${overview.lifecycle.healthScore}`} description="Saúde consolidada da conta para expansão." />
        <MetricCard label="Pressão" value={`${overview.pressurePercent}%`} description="Maior eixo de uso contra quota do plano." />
        <MetricCard
          label="Onboarding"
          value={`${onboarding.run?.completionPercent ?? 0}%`}
          description="Percentual do go-live guiado já concluído."
        />
      </section>

      <section className="grid gap-5 xl:grid-cols-[1.05fr_0.95fr]">
        <Panel tone="strong" className="p-5">
          <p className="eyebrow text-[var(--accent)]">Lifecycle comercial</p>
          <form action={updateCommercialLifecycleAction} className="mt-4 grid gap-3 md:grid-cols-2">
            <Field label="Lifecycle stage">
              <Select name="lifecycleStage" defaultValue={overview.lifecycle.lifecycleStage}>
                <option value="lead">lead</option>
                <option value="trial">trial</option>
                <option value="implementation">implementation</option>
                <option value="live">live</option>
                <option value="expansion">expansion</option>
                <option value="risk">risk</option>
              </Select>
            </Field>
            <Field label="CSM owner">
              <Input name="csmOwnerName" defaultValue={overview.lifecycle.csmOwnerName} />
            </Field>
            <Field label="Billing status">
              <Select name="billingStatus" defaultValue={overview.lifecycle.billingStatus}>
                <option value="trial">trial</option>
                <option value="active">active</option>
                <option value="past_due">past_due</option>
              </Select>
            </Field>
            <Field label="Plan tier">
              <Input name="planTier" defaultValue={overview.lifecycle.planTier} />
            </Field>
            <Field label="Contract status">
              <Select name="contractStatus" defaultValue={overview.lifecycle.contractStatus}>
                <option value="draft">draft</option>
                <option value="signed">signed</option>
                <option value="renewal_due">renewal_due</option>
              </Select>
            </Field>
            <Field label="Health score">
              <Input name="healthScore" type="number" defaultValue={overview.lifecycle.healthScore} />
            </Field>
            <Field label="Trial ends at">
              <Input name="trialEndsAt" defaultValue={overview.lifecycle.trialEndsAt ?? ""} />
            </Field>
            <Field label="Go-live target">
              <Input name="goLiveTargetAt" defaultValue={overview.lifecycle.goLiveTargetAt ?? ""} />
            </Field>
            <Field label="Go-live at" className="md:col-span-2">
              <Input name="goLiveAt" defaultValue={overview.lifecycle.goLiveAt ?? ""} />
            </Field>
            <div className="md:col-span-2 flex justify-end">
              <Button type="submit">Salvar lifecycle</Button>
            </div>
          </form>
        </Panel>

        <Panel tone="strong" className="p-5">
          <p className="eyebrow text-[var(--accent)]">Go-live e capacidade</p>
          <div className="mt-4 grid gap-3">
            <UsageCard
              label="Membros"
              value={`${overview.usage.members}/${overview.quota.maxMembers}`}
            />
            <UsageCard
              label="Eventos no mês"
              value={`${overview.usage.eventsThisMonth}/${overview.quota.maxEventsPerMonth}`}
            />
            <UsageCard
              label="API clients"
              value={`${overview.usage.apiClients}/${overview.quota.maxApiClients}`}
            />
            <UsageCard
              label="Webhooks"
              value={`${overview.usage.webhooks}/${overview.quota.maxWebhooks}`}
            />
          </div>

          <div className="mt-5 space-y-3">
            {overview.domains.map((domain) => (
              <div key={domain.id} className="surface-card-muted rounded-[1.3rem] px-4 py-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-[var(--foreground)]">{domain.host}</p>
                  <span className="status-pill bg-white/82 text-stone-700">{domain.status}</span>
                </div>
                <p className="mt-2 text-sm text-[var(--foreground-soft)]">
                  {domain.role} · SSL {domain.sslStatus}
                </p>
              </div>
            ))}
          </div>
        </Panel>
      </section>

      <section className="grid gap-5 xl:grid-cols-[0.95fr_1.05fr]">
        <Panel tone="strong" className="p-5">
          <p className="eyebrow text-[var(--accent)]">Resumo de onboarding</p>
          <div className="mt-4 space-y-3">
            {onboarding.steps.map((step) => (
              <div key={step.id} className="surface-card-muted rounded-[1.3rem] px-4 py-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-[var(--foreground)]">{step.label}</p>
                  <span className="status-pill bg-white/82 text-stone-700">{step.status}</span>
                </div>
                <p className="mt-2 text-sm text-[var(--foreground-soft)]">
                  {step.stepKey} · {step.ownerLabel}
                </p>
              </div>
            ))}
          </div>
        </Panel>

        <Panel tone="strong" className="p-5">
          <p className="eyebrow text-[var(--accent)]">Billing atual</p>
          <div className="mt-4 grid gap-3">
            <UsageCard label="Status" value={overview.billing.status} />
            <UsageCard label="Seats" value={`${overview.billing.seatsIncluded}`} />
            <UsageCard label="Trial ends" value={overview.billing.trialEndsAt ?? "n/a"} />
            <UsageCard label="Renewal" value={overview.billing.renewalAt ?? "n/a"} />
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

function UsageCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="surface-card-muted rounded-[1.3rem] px-4 py-4">
      <p className="text-sm font-semibold text-[var(--foreground)]">{label}</p>
      <p className="mt-2 break-all text-sm text-[var(--foreground-soft)]">{value}</p>
    </div>
  );
}
