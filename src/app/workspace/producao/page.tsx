import { requirePermission } from "@/modules/auth/server/session";
import {
  createDeploymentRunAction,
  upsertExternalServiceProfileAction,
} from "@/modules/platform/server/platform-operations-actions";
import { getProductionOperationsSnapshot } from "@/modules/platform/server/platform-operations-store";
import { PageIntro } from "@/shared/components/page-intro";
import { Button } from "@/shared/components/ui/button";
import { Field, Input, Select, Textarea } from "@/shared/components/ui/input";
import { Panel } from "@/shared/components/ui/panel";
import {
  getInfrastructureSnapshot,
  listBackupSnapshots,
} from "@/shared/server/infrastructure";

interface ProducaoPageProps {
  searchParams?: Promise<{
    feedback?: string;
  }>;
}

export default async function WorkspaceProducaoPage({ searchParams }: ProducaoPageProps) {
  const session = await requirePermission("organization.manage");
  const params = searchParams ? await searchParams : undefined;
  const [snapshot, infrastructure] = await Promise.all([
    getProductionOperationsSnapshot(session.organization.id),
    getInfrastructureSnapshot(),
  ]);
  const backups = listBackupSnapshots(6);

  return (
    <div className="space-y-6">
      <PageIntro
        eyebrow="Produção"
        title="Infra externa, deploy e runtime operacional"
        description="A Fase 7 fecha a transição de runtime local-first para uma operação pronta para ambientes externos: serviços, deploys, backup e health."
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
          label="Serviços live"
          value={`${snapshot.liveServices}`}
          description="Profiles externos realmente marcados como live."
        />
        <MetricCard
          label="Serviços ready"
          value={`${snapshot.readyServices}`}
          description="Itens preparados para cutover."
        />
        <MetricCard
          label="Deploys"
          value={`${snapshot.deployments.length}`}
          description="Timeline recente de staging e produção."
        />
        <MetricCard
          label="Incidentes"
          value={`${snapshot.openIncidents}`}
          description="Itens ainda abertos que afetam produção."
        />
      </section>

      <section className="grid gap-5 xl:grid-cols-[1.05fr_0.95fr]">
        <Panel tone="strong" className="p-5">
          <p className="eyebrow text-[var(--accent)]">Runtime e storage</p>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            <InfoCard label="Environment" value={infrastructure.appEnv} />
            <InfoCard label="App URL" value={infrastructure.appUrl} />
            <InfoCard
              label="Database"
              value={`${infrastructure.database.fileName} · ${formatBytes(infrastructure.database.sizeBytes)}`}
            />
            <InfoCard
              label="Backups"
              value={backups[0] ? `${backups.length} snapshot(s)` : "nenhum snapshot ainda"}
            />
          </div>
          <div className="mt-5 space-y-3">
            {backups.map((backup) => (
              <div key={backup.id} className="surface-card-muted rounded-[1.3rem] px-4 py-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-[var(--foreground)]">{backup.fileName}</p>
                  <span className="status-pill bg-white/82 text-stone-700">{backup.environment}</span>
                </div>
                <p className="mt-2 text-sm text-[var(--foreground-soft)]">
                  {formatBytes(backup.sizeBytes)} · {new Date(backup.createdAt).toLocaleString("pt-BR")}
                </p>
              </div>
            ))}
          </div>
        </Panel>

        <Panel tone="strong" className="p-5">
          <p className="eyebrow text-[var(--accent)]">Registrar deployment</p>
          <form action={createDeploymentRunAction} className="mt-4 grid gap-3">
            <Field label="Environment">
              <Select name="environmentKey" defaultValue="production">
                <option value="staging">staging</option>
                <option value="production">production</option>
              </Select>
            </Field>
            <Field label="Target">
              <Input name="targetLabel" defaultValue="Customer rollout" />
            </Field>
            <Field label="Versão">
              <Input name="versionLabel" placeholder="2026.04-prod" />
            </Field>
            <Field label="Status">
              <Select name="status" defaultValue="planned">
                <option value="planned">planned</option>
                <option value="running">running</option>
                <option value="succeeded">succeeded</option>
                <option value="rollback">rollback</option>
              </Select>
            </Field>
            <Field label="Notas">
              <Textarea name="notes" defaultValue="Checklist de deploy pronto para execução." />
            </Field>
            <div className="flex justify-end">
              <Button type="submit">Registrar deploy</Button>
            </div>
          </form>

          <div className="mt-5 space-y-3">
            {snapshot.deployments.map((deployment) => (
              <div key={deployment.id} className="surface-card-muted rounded-[1.3rem] px-4 py-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[var(--foreground)]">{deployment.versionLabel}</p>
                    <p className="mt-1 text-sm text-[var(--foreground-soft)]">
                      {deployment.environmentKey} · {deployment.targetLabel}
                    </p>
                  </div>
                  <span className="status-pill bg-white/82 text-stone-700">{deployment.status}</span>
                </div>
                <p className="mt-3 text-sm leading-7 text-[var(--foreground-soft)]">{deployment.notes}</p>
              </div>
            ))}
          </div>
        </Panel>
      </section>

      <section className="grid gap-5">
        <Panel tone="strong" className="p-5">
          <p className="eyebrow text-[var(--accent)]">Profiles externos</p>
          <div className="mt-4 grid gap-4 xl:grid-cols-2">
            {snapshot.services.map((service) => (
              <form key={service.id} action={upsertExternalServiceProfileAction} className="surface-card-muted rounded-[1.4rem] px-4 py-4">
                <input type="hidden" name="serviceType" value={service.serviceType} />
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[var(--foreground)]">{service.label}</p>
                    <p className="mt-1 text-xs uppercase tracking-[0.14em] text-[var(--foreground-soft)]">
                      {service.serviceType}
                    </p>
                  </div>
                  <span className="status-pill bg-white/82 text-stone-700">{service.status}</span>
                </div>
                <div className="mt-4 grid gap-3 md:grid-cols-2">
                  <Field label="Provider">
                    <Input name="providerKey" defaultValue={service.providerKey} />
                  </Field>
                  <Field label="Label">
                    <Input name="label" defaultValue={service.label} />
                  </Field>
                  <Field label="Mode">
                    <Select name="mode" defaultValue={service.mode}>
                      <option value="local">local</option>
                      <option value="managed">managed</option>
                      <option value="hybrid">hybrid</option>
                    </Select>
                  </Field>
                  <Field label="Status">
                    <Select name="status" defaultValue={service.status}>
                      <option value="draft">draft</option>
                      <option value="ready">ready</option>
                      <option value="live">live</option>
                      <option value="error">error</option>
                    </Select>
                  </Field>
                  <Field label="Endpoint" className="md:col-span-2">
                    <Input name="endpoint" defaultValue={service.endpoint} />
                  </Field>
                  <Field label="Configuration JSON" className="md:col-span-2">
                    <Textarea name="configurationJson" defaultValue={service.configurationJson} />
                  </Field>
                  <div className="md:col-span-2 flex justify-end">
                    <Button type="submit" variant="secondary">Salvar profile</Button>
                  </div>
                </div>
              </form>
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

function InfoCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="surface-card-muted rounded-[1.3rem] px-4 py-4">
      <p className="text-sm font-semibold text-[var(--foreground)]">{label}</p>
      <p className="mt-2 break-all text-sm text-[var(--foreground-soft)]">{value}</p>
    </div>
  );
}

function formatBytes(bytes: number) {
  if (bytes < 1024) {
    return `${bytes} B`;
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
