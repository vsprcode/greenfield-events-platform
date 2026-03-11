import { requirePermission } from "@/modules/auth/server/session";
import { listObservabilitySignals } from "@/modules/platform/server/platform-growth-store";
import {
  createSupportCaseAction,
  updateSupportCaseStatusAction,
  updateSupportPlaybookAction,
} from "@/modules/platform/server/platform-operations-actions";
import {
  buildQuotaUsageSnapshot,
  listSupportCases,
  listSupportPlaybooks,
} from "@/modules/platform/server/platform-operations-store";
import { PageIntro } from "@/shared/components/page-intro";
import { Button } from "@/shared/components/ui/button";
import { Field, Input, Select, Textarea } from "@/shared/components/ui/input";
import { Panel } from "@/shared/components/ui/panel";

interface SuportePageProps {
  searchParams?: Promise<{
    feedback?: string;
  }>;
}

export default async function WorkspaceSuportePage({ searchParams }: SuportePageProps) {
  const session = await requirePermission("organization.manage");
  const params = searchParams ? await searchParams : undefined;
  const [playbooks, supportCases, signals, usage] = await Promise.all([
    listSupportPlaybooks(session.organization.id),
    listSupportCases(session.organization.id, 12),
    listObservabilitySignals(session.organization.id, 10),
    buildQuotaUsageSnapshot(session.organization.id),
  ]);

  return (
    <div className="space-y-6">
      <PageIntro
        eyebrow="Suporte"
        title="Playbooks, casos ativos e governança operacional"
        description="A Fase 12 prepara a plataforma para escalar com processos claros de suporte, observability, saturation signals e governança de operação."
      />

      {params?.feedback ? (
        <Panel className="p-4">
          <p className="text-sm text-[var(--foreground-soft)]">
            Feedback: <span className="font-semibold text-[var(--foreground)]">{params.feedback}</span>
          </p>
        </Panel>
      ) : null}

      <section className="grid gap-4 xl:grid-cols-4">
        <MetricCard
          label="Casos abertos"
          value={`${supportCases.filter((item) => item.status !== "closed").length}`}
          description="Fila de suporte ainda viva."
        />
        <MetricCard
          label="Playbooks ativos"
          value={`${playbooks.filter((item) => item.status === "active").length}`}
          description="Runbooks prontos para execução."
        />
        <MetricCard
          label="Signals"
          value={`${signals.length}`}
          description="Observability recente no tenant."
        />
        <MetricCard
          label="Storage"
          value={`${Math.round(usage.storageBytes / (1024 * 1024))} MB`}
          description="Uso estimado do footprint operacional."
        />
      </section>

      <section className="grid gap-5 xl:grid-cols-[0.95fr_1.05fr]">
        <Panel tone="strong" className="p-5">
          <p className="eyebrow text-[var(--accent)]">Abrir caso operacional</p>
          <form action={createSupportCaseAction} className="mt-4 grid gap-3">
            <Field label="Título">
              <Input name="title" placeholder="Ex.: Tenant em risco por atraso no go-live" />
            </Field>
            <div className="grid gap-3 md:grid-cols-2">
              <Field label="Canal">
                <Select name="channel" defaultValue="internal">
                  <option value="internal">internal</option>
                  <option value="email">email</option>
                  <option value="whatsapp">whatsapp</option>
                </Select>
              </Field>
              <Field label="Prioridade">
                <Select name="priority" defaultValue="p2">
                  <option value="p1">p1</option>
                  <option value="p2">p2</option>
                  <option value="p3">p3</option>
                </Select>
              </Field>
            </div>
            <Field label="Owner">
              <Input name="ownerName" defaultValue={session.user.name} />
            </Field>
            <Field label="Resumo">
              <Textarea name="summary" placeholder="Contexto, impacto e próximos passos." />
            </Field>
            <label className="flex items-center gap-3 text-sm text-[var(--foreground)]">
              <input type="checkbox" name="platformWide" />
              tornar platform-wide
            </label>
            <div className="flex justify-end">
              <Button type="submit">Abrir caso</Button>
            </div>
          </form>

          <div className="mt-5 space-y-3">
            {supportCases.map((supportCase) => (
              <div key={supportCase.id} className="surface-card-muted rounded-[1.3rem] px-4 py-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[var(--foreground)]">{supportCase.title}</p>
                    <p className="mt-1 text-sm text-[var(--foreground-soft)]">
                      {supportCase.channel} · {supportCase.priority} · {supportCase.ownerName}
                    </p>
                  </div>
                  <span className="status-pill bg-white/82 text-stone-700">{supportCase.status}</span>
                </div>
                <p className="mt-3 text-sm leading-7 text-[var(--foreground-soft)]">{supportCase.summary}</p>
                <form action={updateSupportCaseStatusAction} className="mt-3">
                  <input type="hidden" name="supportCaseId" value={supportCase.id} />
                  <input
                    type="hidden"
                    name="status"
                    value={
                      supportCase.status === "open"
                        ? "monitoring"
                        : supportCase.status === "monitoring"
                          ? "closed"
                          : "open"
                    }
                  />
                  <Button type="submit" variant="secondary" size="sm">
                    {supportCase.status === "open"
                      ? "Mover para monitoring"
                      : supportCase.status === "monitoring"
                        ? "Fechar caso"
                        : "Reabrir"}
                  </Button>
                </form>
              </div>
            ))}
          </div>
        </Panel>

        <Panel tone="strong" className="p-5">
          <p className="eyebrow text-[var(--accent)]">Playbooks de suporte</p>
          <div className="mt-4 space-y-3">
            {playbooks.map((playbook) => (
              <form key={playbook.id} action={updateSupportPlaybookAction} className="surface-card-muted rounded-[1.3rem] px-4 py-4">
                <input type="hidden" name="playbookId" value={playbook.id} />
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[var(--foreground)]">{playbook.title}</p>
                    <p className="mt-1 text-sm text-[var(--foreground-soft)]">
                      {playbook.areaKey} · {playbook.severity} · {playbook.ownerName}
                    </p>
                  </div>
                  <Select name="status" defaultValue={playbook.status} className="max-w-40">
                    <option value="draft">draft</option>
                    <option value="active">active</option>
                  </Select>
                </div>
                <Textarea name="checklistText" className="mt-3" defaultValue={playbook.checklistText} />
                <div className="mt-3 flex justify-end">
                  <Button type="submit" variant="secondary" size="sm">Salvar playbook</Button>
                </div>
              </form>
            ))}
          </div>
        </Panel>
      </section>

      <section className="grid gap-5 xl:grid-cols-[1fr_1fr]">
        <Panel tone="strong" className="p-5">
          <p className="eyebrow text-[var(--accent)]">Observability recente</p>
          <div className="mt-4 space-y-3">
            {signals.map((signal) => (
              <div key={signal.id} className="surface-card-muted rounded-[1.3rem] px-4 py-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-[var(--foreground)]">{signal.source}</p>
                  <span className="status-pill bg-white/82 text-stone-700">{signal.level}</span>
                </div>
                <p className="mt-2 text-sm leading-7 text-[var(--foreground-soft)]">{signal.summary}</p>
              </div>
            ))}
          </div>
        </Panel>

        <Panel tone="strong" className="p-5">
          <p className="eyebrow text-[var(--accent)]">Saturation quick read</p>
          <div className="mt-4 grid gap-3">
            <SaturationCard label="Membros" value={`${usage.members}`} />
            <SaturationCard label="Eventos no mês" value={`${usage.eventsThisMonth}`} />
            <SaturationCard label="API clients" value={`${usage.apiClients}`} />
            <SaturationCard label="Webhooks" value={`${usage.webhooks}`} />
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

function SaturationCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="surface-card-muted rounded-[1.3rem] px-4 py-4">
      <p className="text-sm font-semibold text-[var(--foreground)]">{label}</p>
      <p className="mt-2 text-sm text-[var(--foreground-soft)]">{value}</p>
    </div>
  );
}
