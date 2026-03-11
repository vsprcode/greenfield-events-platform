import { requireSession } from "@/modules/auth/server/session";
import { markInboxQuickReviewAction } from "@/modules/platform/server/platform-operations-actions";
import { getInboxSnapshot } from "@/modules/platform/server/platform-operations-store";
import { PageIntro } from "@/shared/components/page-intro";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Panel } from "@/shared/components/ui/panel";
import { getRuntimeConfig } from "@/shared/server/runtime-config";

interface InboxPageProps {
  searchParams?: Promise<{
    feedback?: string;
    q?: string;
  }>;
}

export default async function WorkspaceInboxPage({ searchParams }: InboxPageProps) {
  const session = await requireSession();
  const params = searchParams ? await searchParams : undefined;
  const snapshot = await getInboxSnapshot({
    organizationId: session.organization.id,
    userId: session.user.id,
    query: params?.q,
  });
  const { appUrl } = getRuntimeConfig();

  return (
    <div className="space-y-6">
      <PageIntro
        eyebrow="Inbox"
        title="Busca global, prioridade diária e mobile readiness"
        description="A Fase 11 consolida o produto como ferramenta de uso recorrente: inbox rápida, busca transversal e entrada leve para web e mobile."
      />

      {params?.feedback ? (
        <Panel className="p-4">
          <p className="text-sm text-[var(--foreground-soft)]">
            Feedback: <span className="font-semibold text-[var(--foreground)]">{params.feedback}</span>
          </p>
        </Panel>
      ) : null}

      <section className="grid gap-4 xl:grid-cols-4">
        <MetricCard label="Minha agenda" value={`${snapshot.ownEvents.length}`} description="Eventos já vinculados à sua escala." />
        <MetricCard label="Jobs vivos" value={`${snapshot.jobs.length}`} description="Fila operacional e notificações recentes." />
        <MetricCard label="Incidentes" value={`${snapshot.incidents.filter((item) => item.status !== "resolved").length}`} description="Itens abertos ou mitigados no tenant." />
        <MetricCard label="Casos suporte" value={`${snapshot.supportCases.filter((item) => item.status !== "closed").length}`} description="Casos operacionais acompanhados pela equipe." />
      </section>

      <section className="grid gap-5 xl:grid-cols-[1.05fr_0.95fr]">
        <Panel tone="strong" className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="eyebrow text-[var(--accent)]">Busca operacional</p>
              <p className="mt-2 text-sm text-[var(--foreground-soft)]">
                Procura rápida entre eventos, jobs, incidentes, suporte e pessoas.
              </p>
            </div>
            <form action={markInboxQuickReviewAction}>
              <Button type="submit" variant="secondary">Marcar revisão</Button>
            </form>
          </div>
          <form className="mt-4 flex gap-3" method="get">
            <Input name="q" defaultValue={params?.q ?? ""} placeholder="Buscar evento, job, incidente, pessoa..." />
            <Button type="submit">Buscar</Button>
          </form>

          <div className="mt-5 space-y-3">
            {snapshot.items.map((item) => (
              <a
                key={`${item.kind}-${item.id}`}
                href={item.href}
                className="surface-card-muted block rounded-[1.3rem] px-4 py-4 transition hover:-translate-y-0.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-[var(--foreground)]">{item.title}</p>
                  <span className="status-pill bg-white/82 text-stone-700">{item.kind}</span>
                </div>
                <p className="mt-2 text-sm leading-7 text-[var(--foreground-soft)]">{item.subtitle}</p>
              </a>
            ))}
          </div>
        </Panel>

        <Panel tone="strong" className="p-5">
          <p className="eyebrow text-[var(--accent)]">Entrada leve para mobile</p>
          <div className="mt-4 grid gap-3">
            <QuickInfo label="Manifest" value={`${appUrl}/manifest.webmanifest`} />
            <QuickInfo label="Calendário" value={`${session.organization.settings.eventLabelPlural} com marcação e atalhos`} />
            <QuickInfo label="Próximo passo" value="PWA forte agora, empacotamento nativo só se uso justificar" />
          </div>

          <div className="mt-5 space-y-3">
            {snapshot.accessEvents.slice(0, 4).map((event) => (
              <div key={event.id} className="surface-card-muted rounded-[1.3rem] px-4 py-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-[var(--foreground)]">{event.actorEmail}</p>
                  <span className="status-pill bg-white/82 text-stone-700">{event.eventType}</span>
                </div>
                <p className="mt-2 text-sm text-[var(--foreground-soft)]">{event.summary}</p>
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

function QuickInfo({ label, value }: { label: string; value: string }) {
  return (
    <div className="surface-card-muted rounded-[1.3rem] px-4 py-4">
      <p className="text-sm font-semibold text-[var(--foreground)]">{label}</p>
      <p className="mt-2 break-all text-sm text-[var(--foreground-soft)]">{value}</p>
    </div>
  );
}
