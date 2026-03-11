import { requirePermission } from "@/modules/auth/server/session";
import {
  listBiExportSnapshots,
  listCalendarIntegrations,
  listPublicApiClients,
  listTenantWebhookSubscriptions,
} from "@/modules/platform/server/platform-growth-store";
import {
  createBiExportSnapshotAction,
  createPublicApiClientAction,
  createWebhookSubscriptionAction,
  updateWebhookSubscriptionStatusAction,
} from "@/modules/platform/server/platform-growth-actions";
import { triggerWebhookSmokeTestAction } from "@/modules/platform/server/platform-operations-actions";
import { listOutboundWebhookDeliveries } from "@/modules/platform/server/platform-operations-store";
import { PageIntro } from "@/shared/components/page-intro";
import { Button } from "@/shared/components/ui/button";
import { Field, Input } from "@/shared/components/ui/input";
import { Panel } from "@/shared/components/ui/panel";
import { getRuntimeConfig } from "@/shared/server/runtime-config";

interface IntegracoesPageProps {
  searchParams?: Promise<{
    feedback?: string;
    apiToken?: string;
    webhookSecret?: string;
  }>;
}

export default async function WorkspaceIntegracoesPage({ searchParams }: IntegracoesPageProps) {
  const session = await requirePermission("organization.manage");
  const params = searchParams ? await searchParams : undefined;
  const [apiClients, webhookSubscriptions, calendarIntegrations, biSnapshots, outboundDeliveries] = await Promise.all([
    listPublicApiClients(session.organization.id),
    listTenantWebhookSubscriptions(session.organization.id),
    listCalendarIntegrations(session.organization.id),
    listBiExportSnapshots(session.organization.id),
    listOutboundWebhookDeliveries(session.organization.id, 10),
  ]);
  const { appUrl } = getRuntimeConfig();

  return (
    <div className="space-y-6">
      <PageIntro
        eyebrow="Integrações"
        title="API pública, webhooks, calendário e BI"
        description="A Fase 5 abre a plataforma para o stack do cliente sem quebrar a base principal: chaves de API, webhooks por tenant, feed de calendário e export estruturado."
      />

      {params?.feedback ? (
        <Panel className="p-4">
          <p className="text-sm text-[var(--foreground-soft)]">
            Feedback: <span className="font-semibold text-[var(--foreground)]">{params.feedback}</span>
          </p>
        </Panel>
      ) : null}

      {params?.apiToken || params?.webhookSecret ? (
        <Panel variant="elevated" className="p-5">
          <p className="eyebrow text-[var(--accent)]">Segredos gerados agora</p>
          <div className="mt-4 grid gap-3">
            {params.apiToken ? (
              <SecretCard label="API token" value={params.apiToken} />
            ) : null}
            {params.webhookSecret ? (
              <SecretCard label="Webhook secret" value={params.webhookSecret} />
            ) : null}
          </div>
        </Panel>
      ) : null}

      <section className="grid gap-5 xl:grid-cols-[1.05fr_0.95fr]">
        <Panel tone="strong" className="p-5">
          <p className="eyebrow text-[var(--accent)]">API pública</p>
          <form action={createPublicApiClientAction} className="mt-4 grid gap-3 md:grid-cols-2">
            <Field label="Label">
              <Input name="label" placeholder="App BI / middleware" />
            </Field>
            <Field label="Scopes CSV">
              <Input name="scopesCsv" defaultValue="events:read,members:read" />
            </Field>
            <div className="md:col-span-2 flex justify-end">
              <Button type="submit">Gerar cliente</Button>
            </div>
          </form>

          <div className="mt-5 space-y-3">
            {apiClients.map((client) => (
              <div key={client.id} className="surface-card-muted rounded-[1.3rem] px-4 py-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-[var(--foreground)]">{client.label}</p>
                  <span className="status-pill bg-white/82 text-stone-700">{client.status}</span>
                </div>
                <p className="mt-2 text-sm text-[var(--foreground-soft)]">
                  {client.tokenPreview} · {client.scopesCsv}
                </p>
              </div>
            ))}
          </div>

          <div className="surface-card-muted mt-5 rounded-[1.3rem] px-4 py-4 text-sm text-[var(--foreground-soft)]">
            Eventos: <code>{appUrl}/api/public/v1/events</code><br />
            Membros: <code>{appUrl}/api/public/v1/members</code>
          </div>
        </Panel>

        <Panel tone="strong" className="p-5">
          <p className="eyebrow text-[var(--accent)]">Webhooks por tenant</p>
          <div className="mt-4 flex justify-end">
            <form action={triggerWebhookSmokeTestAction}>
              <Button type="submit" variant="ghost" size="sm">
                Rodar smoke test
              </Button>
            </form>
          </div>
          <form action={createWebhookSubscriptionAction} className="mt-4 grid gap-3">
            <Field label="Label">
              <Input name="label" placeholder="Zapier / middleware" />
            </Field>
            <Field label="Target URL">
              <Input name="targetUrl" placeholder="https://hooks.exemplo.com/ingest" />
            </Field>
            <Field label="Eventos CSV">
              <Input name="eventKeysCsv" defaultValue="automation.manual_run,delivery.webhook.received" />
            </Field>
            <div className="flex justify-end">
              <Button type="submit" variant="secondary">Criar webhook</Button>
            </div>
          </form>

          <div className="mt-5 space-y-3">
            {webhookSubscriptions.map((subscription) => (
              <div key={subscription.id} className="surface-card-muted rounded-[1.3rem] px-4 py-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[var(--foreground)]">{subscription.label}</p>
                    <p className="mt-1 text-sm text-[var(--foreground-soft)]">{subscription.targetUrl}</p>
                  </div>
                  <span className="status-pill bg-white/82 text-stone-700">{subscription.status}</span>
                </div>
                <p className="mt-3 text-xs uppercase tracking-[0.14em] text-[var(--foreground-soft)]">
                  {subscription.secretPreview} · {subscription.eventKeysCsv}
                </p>
                <form action={updateWebhookSubscriptionStatusAction} className="mt-3">
                  <input type="hidden" name="subscriptionId" value={subscription.id} />
                  <input
                    type="hidden"
                    name="status"
                    value={subscription.status === "active" ? "paused" : "active"}
                  />
                  <Button type="submit" size="sm" variant="outline">
                    {subscription.status === "active" ? "Pausar" : "Ativar"}
                  </Button>
                </form>
              </div>
            ))}
          </div>
        </Panel>
      </section>

      <section className="grid gap-5 xl:grid-cols-[0.95fr_1.05fr]">
        <Panel tone="strong" className="p-5">
          <p className="eyebrow text-[var(--accent)]">Feeds de calendário</p>
          <div className="mt-4 space-y-3">
            {calendarIntegrations.map((integration) => (
              <div key={integration.id} className="surface-card-muted rounded-[1.3rem] px-4 py-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-[var(--foreground)]">{integration.label}</p>
                  <span className="status-pill bg-white/82 text-stone-700">{integration.status}</span>
                </div>
                <p className="mt-2 break-all text-sm text-[var(--foreground-soft)]">
                  {appUrl}/api/public/v1/calendar/{integration.feedToken}
                </p>
              </div>
            ))}
          </div>
        </Panel>

        <Panel tone="strong" className="p-5">
          <p className="eyebrow text-[var(--accent)]">Snapshots BI</p>
          <div className="mt-4 flex gap-2">
            {(["ops", "adoption", "delivery"] as const).map((kind) => (
              <form key={kind} action={createBiExportSnapshotAction}>
                <input type="hidden" name="kind" value={kind} />
                <Button type="submit" variant="secondary" size="sm">
                  Export {kind}
                </Button>
              </form>
            ))}
          </div>
          <div className="mt-5 space-y-3">
            {biSnapshots.map((snapshot) => (
              <div key={snapshot.id} className="surface-card-muted rounded-[1.3rem] px-4 py-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-[var(--foreground)]">{snapshot.kind}</p>
                  <span className="status-pill bg-white/82 text-stone-700">{snapshot.status}</span>
                </div>
                <p className="mt-2 text-sm text-[var(--foreground-soft)]">
                  {snapshot.fileName ?? "arquivo ainda não gerado"}
                </p>
              </div>
            ))}
          </div>
        </Panel>
      </section>

      <section className="grid gap-5">
        <Panel tone="strong" className="p-5">
          <p className="eyebrow text-[var(--accent)]">Deliveries outbound</p>
          <div className="mt-4 space-y-3">
            {outboundDeliveries.map((delivery) => (
              <div key={delivery.id} className="surface-card-muted rounded-[1.3rem] px-4 py-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[var(--foreground)]">{delivery.eventKey}</p>
                    <p className="mt-1 break-all text-sm text-[var(--foreground-soft)]">{delivery.targetUrl}</p>
                  </div>
                  <span className="status-pill bg-white/82 text-stone-700">{delivery.status}</span>
                </div>
                <p className="mt-3 text-sm leading-7 text-[var(--foreground-soft)]">
                  {delivery.responseSummary}
                </p>
              </div>
            ))}
          </div>
        </Panel>
      </section>
    </div>
  );
}

function SecretCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="surface-card-muted rounded-[1.3rem] px-4 py-4">
      <p className="text-sm font-semibold text-[var(--foreground)]">{label}</p>
      <p className="mt-2 break-all text-sm text-[var(--foreground-soft)]">{value}</p>
    </div>
  );
}
