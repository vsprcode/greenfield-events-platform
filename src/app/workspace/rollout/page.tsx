import {
  Activity,
  HardDriveDownload,
  Globe2,
  Mail,
  MessageCircle,
  Radar,
  Rocket,
  ShieldCheck,
} from "lucide-react";
import { requirePermission } from "@/modules/auth/server/session";
import {
  completeExportJobsAction,
  createInfrastructureBackupAction,
  createTenantDomainAction,
  processNotificationJobsAction,
  saveDeliveryChannelAction,
  testDeliveryChannelAction,
  updateTenantDomainLifecycleAction,
} from "@/modules/platform/server/actions";
import {
  retryFailedNotificationsAction,
  runAutomationRulesAction,
  upsertAutomationRuleAction,
} from "@/modules/platform/server/platform-growth-actions";
import {
  getOrganizationSummary,
  listDeliveryAttempts,
  listDeliveryChannels,
  listExportJobs,
  listNotificationJobs,
  listRolloutEvents,
  listTenantDomains,
} from "@/modules/platform/server/organization-store";
import {
  listDeliveryAutomationRules,
  listDeliveryWebhookEvents,
} from "@/modules/platform/server/platform-growth-store";
import {
  buildDeliveryHealthSnapshot,
  buildDomainSetupSteps,
  buildOnboardingMoments,
  buildRolloutChecklist,
  getDeliveryProviderLabel,
  getDeliveryProvidersForChannel,
} from "@/modules/platform/lib/production-rollout";
import { PageIntro } from "@/shared/components/page-intro";
import {
  getInfrastructureSnapshot,
  listBackupSnapshots,
} from "@/shared/server/infrastructure";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { Field, Input, Select, Textarea } from "@/shared/components/ui/input";
import { Panel } from "@/shared/components/ui/panel";
import { cn } from "@/shared/lib/cn";

const feedbackMessages: Record<
  string,
  { title: string; description: string; tone: "success" | "error" }
> = {
  "domain-created": {
    title: "Dominio adicionado",
    description: "O host entrou na trilha de publicacao e ja pode seguir para verificacao.",
    tone: "success",
  },
  "domain-updated": {
    title: "Dominio atualizado",
    description: "Verificacao e SSL do host foram atualizados.",
    tone: "success",
  },
  "channel-updated": {
    title: "Canal salvo",
    description: "Provider, remetente e status do canal foram persistidos.",
    tone: "success",
  },
  "channel-tested": {
    title: "Checkpoint registrado",
    description: "O canal recebeu um teste operacional para a timeline e observabilidade.",
    tone: "success",
  },
  "jobs-processed": {
    title: "Fila processada",
    description: "As mensagens viraram delivery attempts com status por canal.",
    tone: "success",
  },
  "export-completed": {
    title: "Exports concluidos",
    description: "Os arquivos pendentes foram finalizados com nome branded.",
    tone: "success",
  },
  "backup-created": {
    title: "Backup gerado",
    description: "Um snapshot consistente da base foi salvo no diretório de backups.",
    tone: "success",
  },
  "automation-saved": {
    title: "Automação salva",
    description: "A regra ficou pronta para orquestrar reminders, digests ou follow-ups.",
    tone: "success",
  },
  "automation-ran": {
    title: "Automação executada",
    description: "As regras ativas enfileiraram novas mensagens na fila operacional.",
    tone: "success",
  },
  "retries-queued": {
    title: "Retries preparados",
    description: "Os jobs falhos voltaram para fila com nova tentativa.",
    tone: "success",
  },
  "organization-error": {
    title: "Nao foi possivel concluir a acao",
    description: "Revise os campos e tente novamente.",
    tone: "error",
  },
};

interface RolloutPageProps {
  searchParams?: Promise<{
    feedback?: string | string[];
  }>;
}

export default async function WorkspaceRolloutPage({ searchParams }: RolloutPageProps) {
  const session = await requirePermission("organization.manage");
  const params = searchParams ? await searchParams : undefined;
  const feedback = getSingleValue(params?.feedback);
  const message = feedback ? feedbackMessages[feedback] : null;
  const organization = await getOrganizationSummary(session.organization.id);
  const domains = await listTenantDomains(session.organization.id);
  const channels = await listDeliveryChannels(session.organization.id);
  const attempts = await listDeliveryAttempts({ organizationId: session.organization.id, limit: 12 });
  const notificationJobs = await listNotificationJobs({
    organizationId: session.organization.id,
    limit: 12,
  });
  const exportJobs = await listExportJobs({
    organizationId: session.organization.id,
    limit: 8,
  });
  const rolloutEvents = await listRolloutEvents(session.organization.id, 10);
  const infrastructure = await getInfrastructureSnapshot();
  const backups = listBackupSnapshots(8);
  const automationRules = await listDeliveryAutomationRules(session.organization.id);
  const webhookEvents = await listDeliveryWebhookEvents(session.organization.id, 10);
  const checklist = buildRolloutChecklist({
    organization,
    domains,
    channels,
  });
  const deliveryHealth = buildDeliveryHealthSnapshot({
    jobs: notificationJobs,
    attempts,
    channels,
  });
  const onboardingMoments = buildOnboardingMoments({
    organization,
    domains,
    channels,
    rolloutEvents,
  });

  return (
    <div className="space-y-6">
      <PageIntro
        eyebrow="Rollout"
        title="Dominios, canais e observabilidade de producao"
        description="Esta camada prepara o tenant para publicacao real: dominio, SSL, canais de entrega, health de delivery e trilha de onboarding comercial."
      />

      {message ? (
        <section
          className={cn(
            "rounded-[1.5rem] border px-5 py-4",
            message.tone === "success"
              ? "border-emerald-200 bg-emerald-50/90 text-emerald-800"
              : "border-rose-200 bg-rose-50/90 text-rose-800",
          )}
        >
          <p className="text-sm font-semibold">{message.title}</p>
          <p className="mt-2 text-sm leading-7">{message.description}</p>
        </section>
      ) : null}

      <section className="grid gap-4 xl:grid-cols-4">
        <MetricCard
          label="Readiness"
          value={`${checklist.percent}%`}
          description={`${checklist.completed}/${checklist.total} checkpoints de rollout completos.`}
        />
        <MetricCard
          label="Dominios live"
          value={`${domains.filter((domain) => domain.status === "live").length}`}
          description="Hosts publicados com trafego valido para entrada do tenant."
        />
        <MetricCard
          label="Canais live"
          value={`${channels.filter((channel) => channel.status === "live").length}`}
          description="Provedores prontos para envio real neste tenant."
        />
        <MetricCard
          label="Delivery health"
          value={`${deliveryHealth.successRate}%`}
          description={`${deliveryHealth.queued} item(ns) ainda em fila e ${deliveryHealth.failedJobs} falha(s) registradas.`}
        />
      </section>

      <section className="grid gap-5 xl:grid-cols-[1fr_1fr]">
        <Panel variant="interactive" className="p-5">
          <div className="flex items-center gap-2">
            <ShieldCheck size={16} className="text-[var(--accent)]" />
            <p className="eyebrow text-[var(--accent)]">Infra runtime</p>
          </div>
          <h2 className="mt-3 text-2xl font-semibold tracking-[-0.03em]">
            Ambientes, paths e readiness
          </h2>
          <div className="mt-5 grid gap-3 md:grid-cols-2">
            <article className="surface-card-muted rounded-[1.2rem] px-4 py-4">
              <p className="text-sm font-semibold text-[var(--foreground)]">Environment</p>
              <p className="mt-2 text-sm text-[var(--foreground-soft)]">{infrastructure.appEnv}</p>
            </article>
            <article className="surface-card-muted rounded-[1.2rem] px-4 py-4">
              <p className="text-sm font-semibold text-[var(--foreground)]">App URL</p>
              <p className="mt-2 break-all text-sm text-[var(--foreground-soft)]">{infrastructure.appUrl}</p>
            </article>
            <article className="surface-card-muted rounded-[1.2rem] px-4 py-4">
              <p className="text-sm font-semibold text-[var(--foreground)]">Database</p>
              <p className="mt-2 break-all text-sm text-[var(--foreground-soft)]">
                {infrastructure.database.fileName} · {formatBytes(infrastructure.database.sizeBytes)}
              </p>
            </article>
            <article className="surface-card-muted rounded-[1.2rem] px-4 py-4">
              <p className="text-sm font-semibold text-[var(--foreground)]">Sessao</p>
              <p className="mt-2 text-sm text-[var(--foreground-soft)]">
                {infrastructure.usingDefaultSessionSecret
                  ? "secret default de desenvolvimento ainda ativo"
                  : infrastructure.authSecretConfigured
                    ? "secret de sessao configurado"
                    : "secret ausente"}
              </p>
            </article>
          </div>
          <div className="mt-5 grid gap-3 md:grid-cols-2">
            <article className="surface-card-muted rounded-[1.2rem] px-4 py-4">
              <p className="text-sm font-semibold text-[var(--foreground)]">Health endpoint</p>
              <p className="mt-2 break-all text-sm text-[var(--foreground-soft)]">
                {infrastructure.appUrl}/api/health
              </p>
            </article>
            <article className="surface-card-muted rounded-[1.2rem] px-4 py-4">
              <p className="text-sm font-semibold text-[var(--foreground)]">Ready endpoint</p>
              <p className="mt-2 break-all text-sm text-[var(--foreground-soft)]">
                {infrastructure.appUrl}/api/ready
              </p>
            </article>
          </div>
          <div className="mt-5 grid gap-3">
            {infrastructure.deploymentTargets.map((target) => (
              <article key={target.key} className="surface-card-muted rounded-[1.2rem] px-4 py-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-[var(--foreground)]">{target.label}</p>
                  <Badge tone={target.configured ? "success" : "warning"}>
                    {target.configured ? "configured" : "placeholder"}
                  </Badge>
                </div>
                <p className="mt-2 break-all text-sm text-[var(--foreground-soft)]">{target.url}</p>
              </article>
            ))}
          </div>
        </Panel>

        <Panel variant="interactive" className="p-5">
          <div className="flex items-center gap-2">
            <HardDriveDownload size={16} className="text-[var(--accent)]" />
            <p className="eyebrow text-[var(--accent)]">Backups</p>
          </div>
          <h2 className="mt-3 text-2xl font-semibold tracking-[-0.03em]">
            Snapshot operacional da base
          </h2>
          <p className="mt-3 text-sm leading-7 text-[var(--foreground-soft)]">
            Gere um backup consistente da base oficial antes de trocas mais sensiveis de ambiente.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <form action={createInfrastructureBackupAction}>
              <input type="hidden" name="redirectTo" value="/workspace/rollout" />
              <Button type="submit">Gerar backup</Button>
            </form>
            {infrastructure.lastBackup ? (
              <div className="surface-card-muted rounded-[1.2rem] px-4 py-3 text-sm text-[var(--foreground-soft)]">
                Ultimo backup: {infrastructure.lastBackup.fileName} ·{" "}
                {new Date(infrastructure.lastBackup.createdAt).toLocaleString("pt-BR")}
              </div>
            ) : null}
          </div>
          <div className="mt-5 space-y-3">
            {backups.length ? (
              backups.map((backup) => (
                <article key={backup.id} className="surface-card-muted rounded-[1.2rem] px-4 py-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-sm font-semibold text-[var(--foreground)]">{backup.fileName}</p>
                    <Badge tone={backup.status === "completed" ? "success" : "destructive"}>
                      {backup.status}
                    </Badge>
                  </div>
                  <p className="mt-2 break-all text-sm leading-7 text-[var(--foreground-soft)]">
                    {backup.filePath}
                  </p>
                  <p className="mt-2 text-sm leading-7 text-[var(--foreground-soft)]">
                    {backup.environment} · {formatBytes(backup.sizeBytes)} · {backup.requestedByName}
                  </p>
                </article>
              ))
            ) : (
              <div className="surface-card-muted rounded-[1.2rem] px-4 py-4 text-sm text-[var(--foreground-soft)]">
                Nenhum backup gerado ainda.
              </div>
            )}
          </div>
        </Panel>
      </section>

      <section className="grid gap-5 xl:grid-cols-[1.05fr_0.95fr]">
        <Panel variant="interactive" className="p-5">
          <div className="flex items-center gap-2">
            <Globe2 size={16} className="text-[var(--accent)]" />
            <p className="eyebrow text-[var(--accent)]">Dominios e SSL</p>
          </div>
          <h2 className="mt-3 text-2xl font-semibold tracking-[-0.03em]">
            Entrada publica do tenant
          </h2>
          <p className="mt-3 text-sm leading-7 text-[var(--foreground-soft)]">
            Gerencie hosts, verificacao e ativacao de SSL antes de publicar em producao.
          </p>

          <form action={createTenantDomainAction} className="surface-dashed mt-5 grid gap-4 p-4">
            <input type="hidden" name="redirectTo" value="/workspace/rollout" />
            <div className="grid gap-4 md:grid-cols-3">
              <Field label="Host">
                <Input name="host" placeholder="tenant.suaigreja.org" />
              </Field>
              <Field label="Papel">
                <Select name="role" defaultValue="alias">
                  <option value="primary">Primary</option>
                  <option value="alias">Alias</option>
                  <option value="landing">Landing</option>
                </Select>
              </Field>
              <Field label="Verificacao">
                <Select name="verificationMethod" defaultValue="cname">
                  <option value="cname">CNAME</option>
                  <option value="txt">TXT</option>
                  <option value="manual">Manual</option>
                </Select>
              </Field>
            </div>
            <Button type="submit">Adicionar dominio</Button>
          </form>

          <div className="mt-5 space-y-4">
            {domains.map((domain) => (
              <article key={domain.id} className="surface-card-muted rounded-[1.35rem] p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-semibold tracking-[-0.03em] text-[var(--foreground)]">
                      {domain.host}
                    </h3>
                    <p className="mt-1 text-sm text-[var(--foreground-soft)]">
                      {domain.role} · {domain.verificationMethod} · {domain.verificationValue}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Badge tone={domain.status === "live" ? "success" : domain.status === "verified" ? "accent" : "warning"}>
                      {domain.status}
                    </Badge>
                    <Badge tone={domain.sslStatus === "active" ? "success" : domain.sslStatus === "failed" ? "destructive" : "neutral"}>
                      ssl {domain.sslStatus}
                    </Badge>
                  </div>
                </div>

                <ul className="mt-4 grid gap-2 text-sm leading-6 text-[var(--foreground-soft)]">
                  {buildDomainSetupSteps(domain).map((step) => (
                    <li key={step} className="surface-subtle rounded-[1rem] px-3 py-2">
                      {step}
                    </li>
                  ))}
                </ul>

                <form action={updateTenantDomainLifecycleAction} className="mt-4 grid gap-4 md:grid-cols-[1fr_1fr_auto]">
                  <input type="hidden" name="redirectTo" value="/workspace/rollout" />
                  <input type="hidden" name="domainId" value={domain.id} />
                  <Field label="Status">
                    <Select name="status" defaultValue={domain.status}>
                      <option value="pending">Pending</option>
                      <option value="verified">Verified</option>
                      <option value="live">Live</option>
                    </Select>
                  </Field>
                  <Field label="SSL">
                    <Select name="sslStatus" defaultValue={domain.sslStatus}>
                      <option value="not_requested">Not requested</option>
                      <option value="pending">Pending</option>
                      <option value="active">Active</option>
                      <option value="failed">Failed</option>
                    </Select>
                  </Field>
                  <div className="flex items-end">
                    <Button type="submit" variant="secondary">
                      Atualizar
                    </Button>
                  </div>
                </form>
              </article>
            ))}
          </div>
        </Panel>

        <Panel variant="interactive" className="p-5">
          <div className="flex items-center gap-2">
            <Rocket size={16} className="text-[var(--accent)]" />
            <p className="eyebrow text-[var(--accent)]">Checklist de onboarding</p>
          </div>
          <h2 className="mt-3 text-2xl font-semibold tracking-[-0.03em]">
            Tenant pronto para producao
          </h2>
          <div className="mt-5 space-y-3">
            {checklist.items.map((item) => (
              <article
                key={item.key}
                className={cn(
                  "rounded-[1.2rem] border px-4 py-4",
                  item.done
                    ? "border-emerald-200 bg-emerald-50/80"
                    : "border-[var(--line)] bg-[var(--surface-strong)]",
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[var(--foreground)]">{item.label}</p>
                    <p className="mt-2 text-sm leading-7 text-[var(--foreground-soft)]">{item.detail}</p>
                  </div>
                  <Badge tone={item.done ? "success" : "warning"}>
                    {item.done ? "ok" : "pending"}
                  </Badge>
                </div>
              </article>
            ))}
          </div>

          <div className="surface-card-muted mt-5 rounded-[1.3rem] p-4">
            <p className="text-sm font-semibold text-[var(--foreground)]">Timeline recente</p>
            <div className="mt-4 space-y-3">
              {onboardingMoments.map((moment) => (
                <div key={moment.id} className="surface-subtle rounded-[1rem] px-3 py-3">
                  <p className="text-sm font-semibold text-[var(--foreground)]">{moment.title}</p>
                  <p className="mt-2 text-sm leading-7 text-[var(--foreground-soft)]">{moment.detail}</p>
                  <p className="mt-2 text-xs uppercase tracking-[0.14em] text-[var(--foreground-soft)]">
                    {new Date(moment.createdAt).toLocaleString("pt-BR")}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </Panel>
      </section>

      <section className="grid gap-5 xl:grid-cols-[1.05fr_0.95fr]">
        <Panel variant="interactive" className="p-5">
          <div className="flex items-center gap-2">
            <Mail size={16} className="text-[var(--accent)]" />
            <p className="eyebrow text-[var(--accent)]">Canais de entrega</p>
          </div>
          <h2 className="mt-3 text-2xl font-semibold tracking-[-0.03em]">
            Providers e remetentes por canal
          </h2>
          <div className="mt-5 space-y-4">
            {channels.map((channel) => (
              <article key={channel.id} className="surface-card-muted rounded-[1.35rem] p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="surface-subtle flex h-10 w-10 items-center justify-center rounded-full">
                      {channel.channel === "email" ? (
                        <Mail size={16} />
                      ) : channel.channel === "whatsapp" ? (
                        <MessageCircle size={16} />
                      ) : (
                        <Activity size={16} />
                      )}
                    </span>
                    <div>
                      <h3 className="text-lg font-semibold tracking-[-0.03em] text-[var(--foreground)]">
                        {channel.channel}
                      </h3>
                      <p className="mt-1 text-sm text-[var(--foreground-soft)]">
                        {getDeliveryProviderLabel(channel.providerKey)}
                      </p>
                    </div>
                  </div>
                  <Badge tone={channel.status === "live" ? "success" : channel.status === "error" ? "destructive" : channel.status === "ready" ? "accent" : "warning"}>
                    {channel.status}
                  </Badge>
                </div>

                <form action={saveDeliveryChannelAction} className="mt-4 grid gap-4">
                  <input type="hidden" name="redirectTo" value="/workspace/rollout" />
                  <input type="hidden" name="channel" value={channel.channel} />
                  <div className="grid gap-4 md:grid-cols-2">
                    <Field label="Provider">
                      <Select name="providerKey" defaultValue={channel.providerKey}>
                        {getDeliveryProvidersForChannel(channel.channel).map((provider) => (
                          <option key={provider.key} value={provider.key}>
                            {provider.label}
                          </option>
                        ))}
                      </Select>
                    </Field>
                    <Field label="Status">
                      <Select name="status" defaultValue={channel.status}>
                        <option value="draft">Draft</option>
                        <option value="ready">Ready</option>
                        <option value="live">Live</option>
                        <option value="error">Error</option>
                      </Select>
                    </Field>
                    <Field label="From name">
                      <Input name="fromName" defaultValue={channel.fromName} />
                    </Field>
                    <Field label={channel.channel === "whatsapp" ? "Sender number" : "From address"}>
                      <Input name="fromAddress" defaultValue={channel.fromAddress} />
                    </Field>
                  </div>
                  <Field label="Webhook / callback">
                    <Input name="webhookUrl" defaultValue={channel.webhookUrl} placeholder="https://..." />
                  </Field>
                  <Field label="Notas operacionais">
                    <Textarea name="notes" defaultValue={channel.notes} />
                  </Field>
                  <div className="flex flex-wrap gap-3">
                    <Button type="submit">Salvar canal</Button>
                  </div>
                </form>

                <form action={testDeliveryChannelAction} className="mt-3">
                  <input type="hidden" name="redirectTo" value="/workspace/rollout" />
                  <input type="hidden" name="channel" value={channel.channel} />
                  <Button type="submit" variant="secondary">
                    Registrar teste
                  </Button>
                </form>
              </article>
            ))}
          </div>
        </Panel>

        <Panel variant="interactive" className="p-5">
          <div className="flex items-center gap-2">
            <Radar size={16} className="text-[var(--accent)]" />
            <p className="eyebrow text-[var(--accent)]">Observabilidade</p>
          </div>
          <h2 className="mt-3 text-2xl font-semibold tracking-[-0.03em]">
            Pulso de fila e delivery
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {deliveryHealth.byChannel.map((item) => (
              <article key={item.channel} className="surface-card-muted rounded-[1.2rem] px-4 py-4">
                <p className="text-sm font-semibold text-[var(--foreground)]">{item.channel}</p>
                <div className="mt-3 grid gap-2 text-sm text-[var(--foreground-soft)]">
                  <p>{item.attempts} attempts</p>
                  <p>{item.queued} queued</p>
                  <p>{item.failures} failures</p>
                </div>
              </article>
            ))}
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
            <form action={processNotificationJobsAction}>
              <input type="hidden" name="redirectTo" value="/workspace/rollout" />
              <Button type="submit">Processar fila</Button>
            </form>
            <form action={retryFailedNotificationsAction}>
              <Button type="submit" variant="outline">Reenfileirar falhas</Button>
            </form>
            <form action={completeExportJobsAction}>
              <input type="hidden" name="redirectTo" value="/workspace/rollout" />
              <Button type="submit" variant="secondary">
                Finalizar exports
              </Button>
            </form>
          </div>

          <div className="mt-5 space-y-3">
            {attempts.map((attempt) => (
              <article key={attempt.id} className="surface-card-muted rounded-[1.2rem] px-4 py-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-[var(--foreground)]">
                    {attempt.channel} · {getDeliveryProviderLabel(attempt.providerKey)}
                  </p>
                  <Badge tone={attempt.status === "failed" ? "destructive" : attempt.status === "sandbox" ? "warning" : "success"}>
                    {attempt.status}
                  </Badge>
                </div>
                <p className="mt-2 text-sm leading-7 text-[var(--foreground-soft)]">{attempt.requestSummary}</p>
                <p className="mt-2 text-sm leading-7 text-[var(--foreground-soft)]">{attempt.responseSummary}</p>
              </article>
            ))}
          </div>

          <div className="mt-5 grid gap-3 md:grid-cols-2">
            <article className="surface-card-muted rounded-[1.2rem] px-4 py-4">
              <p className="text-sm font-semibold text-[var(--foreground)]">Notificacoes</p>
              <p className="mt-3 text-sm leading-7 text-[var(--foreground-soft)]">
                {notificationJobs.filter((job) => job.status === "queued").length} em fila ·{" "}
                {notificationJobs.filter((job) => job.status === "sent").length} enviadas
              </p>
            </article>
            <article className="surface-card-muted rounded-[1.2rem] px-4 py-4">
              <p className="text-sm font-semibold text-[var(--foreground)]">Exports</p>
              <p className="mt-3 text-sm leading-7 text-[var(--foreground-soft)]">
                {exportJobs.filter((job) => job.status === "queued").length} pendente(s) ·{" "}
                {exportJobs.filter((job) => job.status === "completed").length} concluido(s)
              </p>
            </article>
          </div>
        </Panel>
      </section>

      <section className="grid gap-5 xl:grid-cols-[1fr_1fr]">
        <Panel variant="interactive" className="p-5">
          <div className="flex items-center gap-2">
            <Rocket size={16} className="text-[var(--accent)]" />
            <p className="eyebrow text-[var(--accent)]">Automações recorrentes</p>
          </div>
          <h2 className="mt-3 text-2xl font-semibold tracking-[-0.03em]">
            Orquestração por agenda e canal
          </h2>
          <div className="mt-5 space-y-3">
            {automationRules.map((rule) => (
              <article key={rule.id} className="surface-card-muted rounded-[1.2rem] p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[var(--foreground)]">{rule.label}</p>
                    <p className="mt-1 text-sm text-[var(--foreground-soft)]">
                      {rule.eventKey} · {rule.channel} · {rule.cadenceKey}
                    </p>
                  </div>
                  <Badge tone={rule.enabled ? "success" : "warning"}>
                    {rule.enabled ? "enabled" : "paused"}
                  </Badge>
                </div>
                <form action={upsertAutomationRuleAction} className="mt-4 grid gap-3">
                  <input type="hidden" name="ruleId" value={rule.id} />
                  <div className="grid gap-3 md:grid-cols-2">
                    <Field label="Label">
                      <Input name="label" defaultValue={rule.label} />
                    </Field>
                    <Field label="Event key">
                      <Input name="eventKey" defaultValue={rule.eventKey} />
                    </Field>
                    <Field label="Canal">
                      <Select name="channel" defaultValue={rule.channel}>
                        <option value="email">email</option>
                        <option value="whatsapp">whatsapp</option>
                        <option value="internal">internal</option>
                      </Select>
                    </Field>
                    <Field label="Cadência">
                      <Select name="cadenceKey" defaultValue={rule.cadenceKey}>
                        <option value="hourly">hourly</option>
                        <option value="daily">daily</option>
                        <option value="weekly">weekly</option>
                      </Select>
                    </Field>
                  </div>
                  <Field label="Target href">
                    <Input name="targetHref" defaultValue={rule.targetHref} />
                  </Field>
                  <Field label="Payload template">
                    <Textarea name="payloadTemplate" defaultValue={rule.payloadTemplate} />
                  </Field>
                  <label className="flex items-center gap-3 text-sm text-[var(--foreground)]">
                    <input type="checkbox" name="enabled" defaultChecked={rule.enabled} />
                    Regra ativa
                  </label>
                  <div className="flex justify-end">
                    <Button type="submit" variant="secondary">Salvar regra</Button>
                  </div>
                </form>
              </article>
            ))}
          </div>
          <form action={runAutomationRulesAction} className="mt-5">
            <Button type="submit">Executar automações agora</Button>
          </form>
        </Panel>

        <Panel variant="interactive" className="p-5">
          <div className="flex items-center gap-2">
            <Activity size={16} className="text-[var(--accent)]" />
            <p className="eyebrow text-[var(--accent)]">Webhooks de delivery</p>
          </div>
          <h2 className="mt-3 text-2xl font-semibold tracking-[-0.03em]">
            Callbacks de provedores
          </h2>
          <div className="surface-card-muted mt-4 rounded-[1.2rem] px-4 py-4 text-sm text-[var(--foreground-soft)]">
            Endpoint de ingestão: {infrastructure.appUrl}/api/webhooks/delivery/{session.organization.id}
          </div>
          <div className="mt-5 space-y-3">
            {webhookEvents.length ? (
              webhookEvents.map((event) => (
                <article key={event.id} className="surface-card-muted rounded-[1.2rem] px-4 py-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-sm font-semibold text-[var(--foreground)]">
                      {event.providerKey} · {event.eventType}
                    </p>
                    <Badge tone={event.status === "processed" ? "success" : event.status === "ignored" ? "warning" : "accent"}>
                      {event.status}
                    </Badge>
                  </div>
                  <p className="mt-2 text-sm leading-7 text-[var(--foreground-soft)]">
                    {event.externalReference ?? "sem external reference"}
                  </p>
                </article>
              ))
            ) : (
              <div className="surface-card-muted rounded-[1.2rem] px-4 py-4 text-sm text-[var(--foreground-soft)]">
                Nenhum webhook de delivery foi recebido ainda.
              </div>
            )}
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
    <article className="metric-card">
      <p className="eyebrow metric-kicker">{label}</p>
      <h2 className="mt-3 text-2xl font-semibold tracking-[-0.03em]">{value}</h2>
      <p className="mt-3 text-sm leading-7 text-[var(--foreground-soft)]">{description}</p>
    </article>
  );
}

function getSingleValue(value?: string | string[]) {
  return Array.isArray(value) ? value[0] : value;
}

function formatBytes(value: number) {
  if (value < 1024) {
    return `${value} B`;
  }

  if (value < 1024 * 1024) {
    return `${(value / 1024).toFixed(1)} KB`;
  }

  return `${(value / (1024 * 1024)).toFixed(1)} MB`;
}
