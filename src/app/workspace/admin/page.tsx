import { requirePermission } from "@/modules/auth/server/session";
import { getAdminWorkspaceSnapshot } from "@/modules/admin/lib/admin-insights";
import {
  createIncidentRecordAction,
  toggleFeatureFlagAction,
  updateBillingProfileAction,
  updateIncidentStatusAction,
  updateReleaseControlAction,
  updateTenantQuotaAction,
} from "@/modules/platform/server/platform-growth-actions";
import { PageIntro } from "@/shared/components/page-intro";

interface AdminPageProps {
  searchParams?: Promise<{
    feedback?: string;
  }>;
}

export default async function WorkspaceAdminPage({ searchParams }: AdminPageProps) {
  const session = await requirePermission("admin.manage");
  const params = searchParams ? await searchParams : undefined;
  const snapshot = await getAdminWorkspaceSnapshot(session);

  return (
    <div className="space-y-6">
      <PageIntro
        eyebrow="Admin"
        title="Governanca do tenant e readiness de plataforma"
        description="A governanca agora cobre tenancy, jobs, exports, auditoria, rollout e visao cross-org para platform admin."
      />

      {params?.feedback ? (
        <article className="surface-card-muted rounded-[1.3rem] px-4 py-4 text-sm text-stone-700">
          Feedback: <span className="font-semibold text-stone-900">{params.feedback}</span>
        </article>
      ) : null}

      <section className="grid gap-4 xl:grid-cols-11">
        <MetricCard
          label="Eventos na base"
          value={`${snapshot.totals.events}`}
          description="Eventos persistidos no tenant ativo."
        />
        <MetricCard
          label="Templates"
          value={`${snapshot.totals.templates}`}
          description="Aceleradores configurados para novas operacoes."
        />
        <MetricCard
          label="Trilhas"
          value={`${snapshot.totals.volunteerTracks}`}
          description="Estruturas de formacao e shadowing em operacao."
        />
        <MetricCard
          label="Jobs pendentes"
          value={`${snapshot.totals.queuedJobs}`}
          description="Fila viva de notificacoes e exports."
        />
        <MetricCard
          label="Branding readiness"
          value={`${snapshot.totals.brandingPercent}%`}
          description={`${snapshot.totals.brandingCompleted}/${snapshot.totals.brandingTotal} checkpoints completos.`}
        />
        <MetricCard
          label="Rollout"
          value={`${snapshot.totals.rolloutPercent}%`}
          description={`${snapshot.totals.liveDomains} dominio(s) live e ${snapshot.totals.liveChannels} canal(is) live.`}
        />
        <MetricCard
          label="Delivery health"
          value={`${snapshot.totals.deliverySuccessRate}%`}
          description="Taxa de attempts sem falha nas ultimas execucoes."
        />
        <MetricCard
          label="Backups"
          value={`${snapshot.totals.backups}`}
          description="Snapshots de infraestrutura disponíveis no ambiente atual."
        />
        <MetricCard
          label="API clients"
          value={`${snapshot.totals.apiClients}`}
          description="Clientes ativos para API pública por tenant."
        />
        <MetricCard
          label="Webhooks"
          value={`${snapshot.totals.webhookSubscriptions}`}
          description="Subscriptions ativas para outbound events."
        />
        <MetricCard
          label="Incidentes"
          value={`${snapshot.totals.openIncidents}`}
          description="Itens ainda abertos ou mitigados no cockpit."
        />
      </section>

      <section className="grid gap-5 xl:grid-cols-[0.95fr_1.05fr]">
        <article className="surface-card-strong p-5">
          <p className="eyebrow text-[var(--accent)]">Matriz de permissoes</p>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {Object.entries(snapshot.permissionMatrix).map(([role, permissions]) => (
              <article
                key={role}
                className="surface-card-muted rounded-[1.3rem] px-4 py-4"
              >
                <h2 className="text-lg font-semibold capitalize tracking-[-0.03em]">
                  {role}
                </h2>
                <ul className="mt-3 space-y-2 text-sm leading-6 text-stone-700">
                  {permissions.map((permission) => (
                    <li key={permission}>{permission}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </article>

        <article className="surface-card-strong p-5">
          <p className="eyebrow text-[var(--accent)]">Tenant ativo</p>
          <h2 className="mt-3 text-2xl font-semibold tracking-[-0.03em]">
            {snapshot.currentOrganization.appName}
          </h2>
          <p className="mt-3 text-sm leading-7 text-stone-600">
            {snapshot.currentOrganization.primaryUseCase}
          </p>
          <div className="surface-card-muted mt-4 rounded-[1.3rem] px-4 py-4 text-sm text-stone-700">
            <p className="font-semibold text-stone-900">Suporte</p>
            <p className="mt-2">{snapshot.currentOrganization.supportEmail}</p>
          </div>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            <div className="surface-card-muted rounded-[1.3rem] px-4 py-4 text-sm text-stone-700">
              {snapshot.totals.linkedMembers}/{snapshot.totals.linkedMembers + snapshot.totals.unlinkedMembers}{" "}
              membros com vinculo auth.
            </div>
            <div className="surface-card-muted rounded-[1.3rem] px-4 py-4 text-sm text-stone-700">
              {snapshot.totals.recurringPatterns} padroes recorrentes ativos.
            </div>
            <div className="surface-card-muted rounded-[1.3rem] px-4 py-4 text-sm text-stone-700">
              Domínio: {snapshot.currentOrganization.primaryDomain || "ainda não configurado"}.
            </div>
            <div className="surface-card-muted rounded-[1.3rem] px-4 py-4 text-sm text-stone-700">
              Starter pack: {snapshot.currentOrganization.starterPack}.
            </div>
            <div className="surface-card-muted rounded-[1.3rem] px-4 py-4 text-sm text-stone-700">
              Ambiente: {snapshot.infrastructure.appEnv}.
            </div>
            <div className="surface-card-muted rounded-[1.3rem] px-4 py-4 text-sm text-stone-700">
              Backup root: {snapshot.infrastructure.storage.backupRoot}.
            </div>
          </div>
        </article>
      </section>

      <section className="grid gap-5 xl:grid-cols-[1fr_1fr]">
        <article className="surface-card-strong p-5">
          <p className="eyebrow text-[var(--accent)]">Quotas e billing</p>
          <form action={updateTenantQuotaAction} className="mt-4 grid gap-3 md:grid-cols-2">
            <label className="grid gap-2 text-sm text-stone-700">
              <span>Max members</span>
              <input className="input-shell min-h-12 px-4 py-3" name="maxMembers" type="number" defaultValue={snapshot.quota.maxMembers} />
            </label>
            <label className="grid gap-2 text-sm text-stone-700">
              <span>Max events/month</span>
              <input className="input-shell min-h-12 px-4 py-3" name="maxEventsPerMonth" type="number" defaultValue={snapshot.quota.maxEventsPerMonth} />
            </label>
            <label className="grid gap-2 text-sm text-stone-700">
              <span>Max API clients</span>
              <input className="input-shell min-h-12 px-4 py-3" name="maxApiClients" type="number" defaultValue={snapshot.quota.maxApiClients} />
            </label>
            <label className="grid gap-2 text-sm text-stone-700">
              <span>Max webhooks</span>
              <input className="input-shell min-h-12 px-4 py-3" name="maxWebhooks" type="number" defaultValue={snapshot.quota.maxWebhooks} />
            </label>
            <label className="grid gap-2 text-sm text-stone-700 md:col-span-2">
              <span>Max storage (MB)</span>
              <input className="input-shell min-h-12 px-4 py-3" name="maxStorageMb" type="number" defaultValue={snapshot.quota.maxStorageMb} />
            </label>
            <div className="md:col-span-2 flex justify-end">
              <button className="button-font min-h-11 rounded-[1rem] border border-[var(--line)] bg-[var(--surface)] px-4 py-3 text-sm font-semibold text-[var(--foreground)]">Salvar quotas</button>
            </div>
          </form>

          <form action={updateBillingProfileAction} className="mt-5 grid gap-3 md:grid-cols-2">
            <label className="grid gap-2 text-sm text-stone-700">
              <span>Plan key</span>
              <input className="input-shell min-h-12 px-4 py-3" name="planKey" defaultValue={snapshot.billing.planKey} />
            </label>
            <label className="grid gap-2 text-sm text-stone-700">
              <span>Status</span>
              <select className="input-shell min-h-12 px-4 py-3" name="status" defaultValue={snapshot.billing.status}>
                <option value="trial">trial</option>
                <option value="active">active</option>
                <option value="past_due">past_due</option>
              </select>
            </label>
            <label className="grid gap-2 text-sm text-stone-700">
              <span>Trial ends at</span>
              <input className="input-shell min-h-12 px-4 py-3" name="trialEndsAt" defaultValue={snapshot.billing.trialEndsAt ?? ""} />
            </label>
            <label className="grid gap-2 text-sm text-stone-700">
              <span>Renewal at</span>
              <input className="input-shell min-h-12 px-4 py-3" name="renewalAt" defaultValue={snapshot.billing.renewalAt ?? ""} />
            </label>
            <label className="grid gap-2 text-sm text-stone-700">
              <span>Seats included</span>
              <input className="input-shell min-h-12 px-4 py-3" name="seatsIncluded" type="number" defaultValue={snapshot.billing.seatsIncluded} />
            </label>
            <label className="grid gap-2 text-sm text-stone-700">
              <span>Price label</span>
              <input className="input-shell min-h-12 px-4 py-3" name="priceLabel" defaultValue={snapshot.billing.priceLabel} />
            </label>
            <div className="md:col-span-2 flex justify-end">
              <button className="button-font min-h-11 rounded-[1rem] border border-[var(--line)] bg-[var(--surface)] px-4 py-3 text-sm font-semibold text-[var(--foreground)]">Salvar billing</button>
            </div>
          </form>
        </article>

        <article className="surface-card-strong p-5">
          <p className="eyebrow text-[var(--accent)]">Observability e incidentes</p>
          <form action={createIncidentRecordAction} className="mt-4 grid gap-3">
            <div className="grid gap-3 md:grid-cols-2">
              <input className="input-shell min-h-12 px-4 py-3" name="title" placeholder="Título do incidente" />
              <input className="input-shell min-h-12 px-4 py-3" name="ownerName" defaultValue={session.user.name} />
              <select className="input-shell min-h-12 px-4 py-3" name="severity" defaultValue="sev3">
                <option value="sev1">sev1</option>
                <option value="sev2">sev2</option>
                <option value="sev3">sev3</option>
              </select>
              <label className="flex items-center gap-3 text-sm text-stone-700">
                <input type="checkbox" name="platformWide" />
                incidente platform-wide
              </label>
            </div>
            <textarea className="input-shell min-h-28 px-4 py-3" name="summary" placeholder="Resumo operacional" />
            <div className="flex justify-end">
              <button className="button-font min-h-11 rounded-[1rem] border border-[var(--line)] bg-[var(--surface)] px-4 py-3 text-sm font-semibold text-[var(--foreground)]">Abrir incidente</button>
            </div>
          </form>

          <div className="mt-5 space-y-3">
            {snapshot.incidents.map((incident) => (
              <div key={incident.id} className="surface-card-muted rounded-[1.3rem] px-4 py-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-stone-900">{incident.title}</p>
                  <span className="status-pill bg-white/82 text-stone-700">{incident.status}</span>
                </div>
                <p className="mt-2 text-sm leading-7 text-stone-600">{incident.summary}</p>
                <form action={updateIncidentStatusAction} className="mt-3 flex gap-2">
                  <input type="hidden" name="incidentId" value={incident.id} />
                  <input type="hidden" name="status" value={incident.status === "open" ? "mitigated" : "resolved"} />
                  <button className="button-font min-h-10 rounded-[0.95rem] border border-[var(--line)] bg-[var(--surface)] px-3.5 py-2.5 text-sm font-semibold text-[var(--foreground)]">
                    {incident.status === "open" ? "Mitigar" : "Resolver"}
                  </button>
                </form>
              </div>
            ))}
          </div>
        </article>
      </section>

      <section className="grid gap-5 xl:grid-cols-[1fr_1fr]">
        <article className="surface-card-strong p-5">
          <p className="eyebrow text-[var(--accent)]">Feature flags</p>
          <div className="mt-4 space-y-3">
            {snapshot.featureFlags.map((flag) => (
              <div key={flag.id} className="surface-card-muted rounded-[1.3rem] px-4 py-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-stone-900">{flag.label}</p>
                    <p className="mt-1 text-xs uppercase tracking-[0.14em] text-stone-500">{flag.scope} · {flag.key}</p>
                  </div>
                  <form action={toggleFeatureFlagAction}>
                    <input type="hidden" name="flagId" value={flag.id} />
                    <input type="hidden" name="enabled" value={flag.enabled ? "" : "on"} />
                    <button className="button-font min-h-10 rounded-[0.95rem] border border-[var(--line)] bg-[var(--surface)] px-3.5 py-2.5 text-sm font-semibold text-[var(--foreground)]">
                      {flag.enabled ? "Desativar" : "Ativar"}
                    </button>
                  </form>
                </div>
              </div>
            ))}
          </div>
        </article>

        <article className="surface-card-strong p-5">
          <p className="eyebrow text-[var(--accent)]">Release governance</p>
          <div className="mt-4 space-y-3">
            {snapshot.releases.map((release) => (
              <form key={release.id} action={updateReleaseControlAction} className="surface-card-muted rounded-[1.3rem] px-4 py-4">
                <input type="hidden" name="releaseId" value={release.id} />
                <div className="grid gap-3 md:grid-cols-2">
                  <input className="input-shell min-h-12 px-4 py-3" name="versionLabel" defaultValue={release.versionLabel} />
                  <select className="input-shell min-h-12 px-4 py-3" name="status" defaultValue={release.status}>
                    <option value="draft">draft</option>
                    <option value="active">active</option>
                    <option value="rollback">rollback</option>
                  </select>
                </div>
                <textarea className="input-shell mt-3 min-h-24 px-4 py-3" name="notes" defaultValue={release.notes} />
                <div className="mt-3 flex justify-end">
                  <button className="button-font min-h-10 rounded-[0.95rem] border border-[var(--line)] bg-[var(--surface)] px-3.5 py-2.5 text-sm font-semibold text-[var(--foreground)]">Salvar release</button>
                </div>
              </form>
            ))}
          </div>
        </article>
      </section>

      <section className="grid gap-5 xl:grid-cols-[1fr_1fr]">
        <article className="surface-card-strong p-5">
          <p className="eyebrow text-[var(--accent)]">Jobs recentes</p>
          <div className="mt-4 space-y-3">
            {snapshot.notificationJobs.map((job) => (
              <div key={job.id} className="surface-card-muted rounded-[1.3rem] px-4 py-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-stone-900">
                    {job.kind} · {job.channel}
                  </p>
                  <span className="status-pill bg-white/82 text-stone-700">
                    {job.status}
                  </span>
                </div>
                <p className="mt-2 text-sm leading-7 text-stone-600">{job.payloadSummary}</p>
              </div>
            ))}
          </div>

          <div className="mt-5 space-y-3">
            {snapshot.exportJobs.map((job) => (
              <div key={job.id} className="surface-card-muted rounded-[1.3rem] px-4 py-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-stone-900">
                    Export {job.kind}
                  </p>
                  <span className="status-pill bg-white/82 text-stone-700">
                    {job.status}
                  </span>
                </div>
                <p className="mt-2 text-sm leading-7 text-stone-600">
                  {job.fileName ?? "Arquivo ainda nao gerado"}
                </p>
              </div>
            ))}
          </div>
        </article>

        <article className="surface-card-strong p-5">
          <p className="eyebrow text-[var(--accent)]">Auditoria recente</p>
          <div className="mt-4 space-y-3">
            {snapshot.recentAuditLogs.map((log) => (
              <div
                key={log.id}
                className="surface-card-muted rounded-[1.3rem] px-4 py-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-stone-900">
                    {log.actorName} · {log.action}
                  </p>
                  <span className="text-xs uppercase tracking-[0.14em] text-stone-500">
                    {new Date(log.createdAt).toLocaleString("pt-BR")}
                  </span>
                </div>
                <p className="mt-2 text-sm leading-7 text-stone-600">{log.summary}</p>
                <p className="mt-2 text-xs text-stone-500">
                  {log.entityType} · {log.entityId}
                </p>
              </div>
            ))}
          </div>
        </article>
      </section>

      <section className="grid gap-5 xl:grid-cols-[0.95fr_1.05fr]">
        <article className="surface-card-strong p-5">
          <p className="eyebrow text-[var(--accent)]">Timeline de rollout</p>
          <div className="mt-4 space-y-3">
            {snapshot.rolloutEvents.map((event) => (
              <div key={event.id} className="surface-card-muted rounded-[1.3rem] px-4 py-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-stone-900">{event.summary}</p>
                  <span className="text-xs uppercase tracking-[0.14em] text-stone-500">
                    {new Date(event.createdAt).toLocaleString("pt-BR")}
                  </span>
                </div>
                <p className="mt-2 text-sm leading-7 text-stone-600">{event.eventKey}</p>
              </div>
            ))}
          </div>
        </article>

        <article className="surface-card-strong p-5">
          <p className="eyebrow text-[var(--accent)]">Readiness de publicacao</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div className="surface-card-muted rounded-[1.3rem] px-4 py-4 text-sm text-stone-700">
              {snapshot.totals.liveDomains} dominio(s) live
            </div>
            <div className="surface-card-muted rounded-[1.3rem] px-4 py-4 text-sm text-stone-700">
              {snapshot.totals.liveChannels} canal(is) live
            </div>
            <div className="surface-card-muted rounded-[1.3rem] px-4 py-4 text-sm text-stone-700">
              delivery health {snapshot.totals.deliverySuccessRate}%
            </div>
          </div>
          <p className="mt-4 text-sm leading-7 text-stone-600">
            Esta leitura combina branding, dominios, canais e fila viva para indicar se o tenant
            ja consegue operar com identidade propria em ambiente de producao.
          </p>
        </article>
      </section>

      <section className="grid gap-5 xl:grid-cols-[0.95fr_1.05fr]">
        <article className="surface-card-strong p-5">
          <p className="eyebrow text-[var(--accent)]">Infra de ambiente</p>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            <div className="surface-card-muted rounded-[1.3rem] px-4 py-4 text-sm text-stone-700">
              URL: {snapshot.infrastructure.appUrl}
            </div>
            <div className="surface-card-muted rounded-[1.3rem] px-4 py-4 text-sm text-stone-700">
              DB: {snapshot.infrastructure.database.fileName}
            </div>
            <div className="surface-card-muted rounded-[1.3rem] px-4 py-4 text-sm text-stone-700">
              Sessão: {snapshot.infrastructure.usingDefaultSessionSecret ? "fallback dev" : "configurada"}
            </div>
            <div className="surface-card-muted rounded-[1.3rem] px-4 py-4 text-sm text-stone-700">
              Storage ready: {snapshot.infrastructure.storage.rootReady ? "sim" : "nao"}
            </div>
          </div>
        </article>

        <article className="surface-card-strong p-5">
          <p className="eyebrow text-[var(--accent)]">Backups recentes</p>
          <div className="mt-4 space-y-3">
            {snapshot.backups.map((backup) => (
              <div key={backup.id} className="surface-card-muted rounded-[1.3rem] px-4 py-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-stone-900">{backup.fileName}</p>
                  <span className="status-pill bg-white/82 text-stone-700">{backup.status}</span>
                </div>
                <p className="mt-2 text-sm leading-7 text-stone-600">
                  {backup.environment} · {backup.requestedByName}
                </p>
              </div>
            ))}
            {!snapshot.backups.length ? (
              <div className="surface-card-muted rounded-[1.3rem] px-4 py-4 text-sm text-stone-600">
                Nenhum snapshot de backup foi gerado ainda.
              </div>
            ) : null}
          </div>
        </article>
      </section>

      {snapshot.platformOverview.length ? (
        <section className="surface-card-strong p-5">
          <p className="eyebrow text-[var(--accent)]">Visao global da plataforma</p>
          <div className="mt-4 grid gap-4 xl:grid-cols-2">
            {snapshot.platformOverview.map((organization) => (
              <article
                key={organization.id}
                className="surface-card-muted rounded-[1.35rem] px-4 py-4"
              >
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold tracking-[-0.03em]">
                      {organization.appName}
                    </h2>
                    <p className="mt-1 text-sm text-stone-600">{organization.name}</p>
                  </div>
                  <span className="status-pill bg-white/82 text-stone-700">
                    {organization.queuedJobs} jobs
                  </span>
                </div>
                <p className="mt-3 text-sm leading-7 text-stone-600">
                  {organization.teamCount} equipes · {organization.memberCount} membros ·{" "}
                  {organization.eventCount} eventos
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <span className="status-pill bg-white/82 text-stone-700">
                    branding {organization.brandingPercent}%
                  </span>
                  <span className="status-pill bg-white/82 text-stone-700">
                    rollout {organization.rolloutPercent}%
                  </span>
                  <span className="status-pill bg-white/82 text-stone-700">
                    {organization.starterPack}
                  </span>
                  <span className="status-pill bg-white/82 text-stone-700">
                    {organization.primaryDomain || "sem domínio"}
                  </span>
                  <span className="status-pill bg-white/82 text-stone-700">
                    delivery {organization.deliverySuccessRate}%
                  </span>
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : null}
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
    <article className="metric-card">
      <p className="eyebrow metric-kicker">{label}</p>
      <h2 className="mt-3 text-2xl font-semibold tracking-[-0.03em]">{value}</h2>
      <p className="mt-3 text-sm leading-7 text-stone-600">{description}</p>
    </article>
  );
}
