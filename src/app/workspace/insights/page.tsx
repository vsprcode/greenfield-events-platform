import { requirePermission } from "@/modules/auth/server/session";
import { getReportInsightsSnapshot } from "@/modules/reports/lib/report-insights";
import { PageIntro } from "@/shared/components/page-intro";

export default async function WorkspaceInsightsPage() {
  const session = await requirePermission("reports.view");
  const snapshot = await getReportInsightsSnapshot(session.organization.id, session.user.id);

  return (
    <div className="space-y-6">
      <PageIntro
        eyebrow="Insights"
        title="Cobertura, confirmação e carga em dados reais"
        description="Os indicadores agora cruzam operação, confirmação, fila e readiness de rollout para mostrar onde o tenant ainda trava."
      />

      <section className="grid gap-4 xl:grid-cols-4">
        <MetricCard
          label="Cobertura total"
          value={`${snapshot.coverageRate}%`}
          description="Slots preenchidos sobre a demanda total dos eventos."
        />
        <MetricCard
          label="Taxa de confirmação"
          value={`${snapshot.confirmationRate}%`}
          description="Respostas confirmadas sobre o total de confirmações emitidas."
        />
        <MetricCard
          label="Pendências"
          value={`${snapshot.pendingCount}`}
          description="Confirmações ainda abertas no fluxo atual."
        />
        <MetricCard
          label="Recusas"
          value={`${snapshot.declinedCount}`}
          description="Respostas negativas que já abriram novo gap."
        />
      </section>

      <section className="grid gap-4 xl:grid-cols-4">
        <MetricCard
          label="Templates ativos"
          value={`${snapshot.templatesCount}`}
          description="Pacotes operacionais prontos para novos eventos."
        />
        <MetricCard
          label="Jobs na fila"
          value={`${snapshot.queuedJobs}`}
          description="Notificacoes e exports pendentes neste tenant."
        />
        <MetricCard
          label="Rollout"
          value={`${snapshot.rolloutPercent}%`}
          description="Readiness do tenant para entrada publica e canais reais."
        />
        <MetricCard
          label="Delivery health"
          value={`${snapshot.deliveryHealth}%`}
          description={`${snapshot.liveDomains} dominio(s) live e ${snapshot.liveChannels} canal(is) live.`}
        />
      </section>

      <section className="grid gap-4 xl:grid-cols-2">
        <MetricCard
          label="Backups"
          value={`${snapshot.backupCount}`}
          description="Snapshots recentes disponíveis para rollback operacional."
        />
        <MetricCard
          label="Ambiente"
          value={snapshot.appEnv}
          description="Perfil atual de runtime e deploy do workspace."
        />
      </section>

      <section className="grid gap-5 xl:grid-cols-[0.95fr_1.05fr]">
        <article className="surface-card-strong p-5">
          <p className="eyebrow text-[var(--accent)]">Cobertura por evento</p>
          <div className="mt-4 space-y-3">
            {snapshot.eventMetrics.map((event) => (
              <div
                key={event.id}
                className="surface-card-muted rounded-[1.3rem] px-4 py-4"
              >
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-lg font-semibold tracking-[-0.03em] text-stone-900">
                      {event.title}
                    </p>
                    <p className="mt-1 text-sm text-stone-600">{event.statusLabel}</p>
                  </div>
                  <span className="status-pill bg-white/82 text-stone-700">
                    {event.coverageRate}%
                  </span>
                </div>
                <div className="mt-3 grid gap-3 sm:grid-cols-3 text-sm text-stone-700">
                  <p>{event.openSlots} gap(s)</p>
                  <p>{event.pendingConfirmations} pendência(s)</p>
                  <p>Cobertura {event.coverageRate}%</p>
                </div>
              </div>
            ))}
          </div>
        </article>

        <article className="surface-card-strong p-5">
          <p className="eyebrow text-[var(--accent)]">Cobertura por equipe</p>
          <div className="mt-4 space-y-3">
            {snapshot.teamMetrics.map((team) => (
              <div
                key={team.id}
                className="surface-card-muted rounded-[1.3rem] px-4 py-4"
              >
                <div className="flex items-center justify-between gap-3">
                  <p className="text-lg font-semibold tracking-[-0.03em] text-stone-900">
                    {team.name}
                  </p>
                  <span className="status-pill bg-white/82 text-stone-700">
                    {team.coverageRate}%
                  </span>
                </div>
                <p className="mt-3 text-sm leading-7 text-stone-600">
                  {team.filledSlots}/{team.requiredSlots} slots preenchidos.{" "}
                  {team.openSlots} ainda em aberto.
                </p>
              </div>
            ))}
          </div>
        </article>
      </section>

      <section className="surface-card-strong p-5">
        <p className="eyebrow text-[var(--accent)]">Carga por membro</p>
        <div className="mt-4 grid gap-3 lg:grid-cols-2 xl:grid-cols-3">
          {snapshot.memberMetrics.map((member) => (
            <article
              key={member.id}
              className="surface-card-muted rounded-[1.3rem] px-4 py-4"
            >
              <p className="text-lg font-semibold tracking-[-0.03em] text-stone-900">
                {member.name}
              </p>
              <p className="mt-1 text-sm text-stone-600">{member.primaryTeam}</p>
              <div className="mt-3 grid gap-2 text-sm text-stone-700">
                <p>{member.totalAssignments} alocação(ões) no recorte atual</p>
                <p>{member.responseRate}% de resposta confirmada</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="grid gap-5 xl:grid-cols-2">
        <article className="surface-card-strong p-5">
          <p className="eyebrow text-[var(--accent)]">Readiness de publicacao</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <article className="surface-card-muted rounded-[1.3rem] px-4 py-4">
              <p className="text-sm font-semibold text-stone-900">Dominios live</p>
              <p className="mt-2 text-sm text-stone-600">{snapshot.liveDomains}</p>
            </article>
            <article className="surface-card-muted rounded-[1.3rem] px-4 py-4">
              <p className="text-sm font-semibold text-stone-900">Canais live</p>
              <p className="mt-2 text-sm text-stone-600">{snapshot.liveChannels}</p>
            </article>
            <article className="surface-card-muted rounded-[1.3rem] px-4 py-4">
              <p className="text-sm font-semibold text-stone-900">Health</p>
              <p className="mt-2 text-sm text-stone-600">{snapshot.deliveryHealth}%</p>
            </article>
          </div>
        </article>

        <article className="surface-card-strong p-5">
          <p className="eyebrow text-[var(--accent)]">Leitura operacional</p>
          <div className="mt-4 space-y-3">
            <div className="surface-card-muted rounded-[1.3rem] px-4 py-4 text-sm leading-7 text-stone-600">
              A camada de eventos continua saudável, mas agora o tenant também mostra maturidade
              de domínio, canais e entrega.
            </div>
            <div className="surface-card-muted rounded-[1.3rem] px-4 py-4 text-sm leading-7 text-stone-600">
              Use a tela de Rollout para promover host para live, ativar SSL e trocar sandbox por
              providers reais quando o tenant estiver pronto.
            </div>
          </div>
        </article>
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
      <p className="mt-3 text-sm leading-7 text-stone-600">{description}</p>
    </article>
  );
}
