import Link from "next/link";
import {
  ArrowUpRight,
  CalendarDays,
  CheckCheck,
  CircleAlert,
  Clock3,
  MapPin,
  ShieldAlert,
  Users,
} from "lucide-react";
import { hasPermission } from "@/modules/auth/model/permissions";
import { requireSession } from "@/modules/auth/server/session";
import { getDashboardWorkflowSnapshot } from "@/modules/events/lib/event-insights";
import {
  eventFeedbackMessages,
  isEventFeedbackCode,
} from "@/modules/events/model/feedback";
import { respondAssignmentAction } from "@/modules/events/server/actions";
import { getPeopleDashboardSnapshot } from "@/modules/members/lib/member-insights";
import {
  isPeopleFeedbackCode,
  peopleFeedbackMessages,
} from "@/modules/members/model/feedback";
import { buildDashboardRecommendations } from "@/modules/productivity/lib/dashboard-recommendations";
import { automationActionMeta } from "@/modules/productivity/model/automation";
import {
  isProductivityFeedbackCode,
  productivityFeedbackMessages,
} from "@/modules/productivity/model/feedback";
import {
  createAutomationPresetAction,
  deleteAutomationPresetAction,
  runAutomationPresetAction,
  runWorkflowRecipeAction,
  toggleAutomationPresetAction,
} from "@/modules/productivity/server/actions";
import { listAutomationPresets } from "@/modules/productivity/server/automation-store";
import { listSavedModuleViews } from "@/modules/productivity/server/user-preferences";
import {
  listExportJobs,
  listNotificationJobs,
} from "@/modules/platform/server/organization-store";
import {
  completeExportJobsAction,
  processNotificationJobsAction,
} from "@/modules/platform/server/actions";
import { PageIntro } from "@/shared/components/page-intro";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { Field, Input, Select } from "@/shared/components/ui/input";
import { Panel } from "@/shared/components/ui/panel";
import { cn } from "@/shared/lib/cn";

interface WorkspaceDashboardPageProps {
  searchParams?: Promise<{
    feedback?: string | string[];
  }>;
}

export default async function WorkspaceDashboardPage({
  searchParams,
}: WorkspaceDashboardPageProps) {
  const session = await requireSession();
  const params = searchParams ? await searchParams : undefined;
  const feedback = getSingleValue(params?.feedback);
  const peopleSnapshot = await getPeopleDashboardSnapshot(session.user.id);
  const workflowSnapshot = await getDashboardWorkflowSnapshot(session.user.id);
  const canManage = hasPermission(session.user.role, "events.manage", session.user.platformRole);
  const canManagePeople = hasPermission(
    session.user.role,
    "members.manage",
    session.user.platformRole,
  );
  const canManageAdmin = hasPermission(
    session.user.role,
    "admin.manage",
    session.user.platformRole,
  );
  const eventSavedViews = canManage
    ? await listSavedModuleViews(session.user.id, session.organization.id, "events")
    : [];
  const memberSavedViews = canManagePeople
    ? await listSavedModuleViews(session.user.id, session.organization.id, "members")
    : [];
  const automationPresets =
    canManage || canManagePeople
      ? await listAutomationPresets(session.user.id, session.organization.id)
      : [];
  const notificationJobs = canManageAdmin
    ? await listNotificationJobs({ organizationId: session.organization.id, limit: 8 })
    : [];
  const exportJobs = canManageAdmin
    ? await listExportJobs({ organizationId: session.organization.id, limit: 8 })
    : [];
  const highlightEvent = workflowSnapshot.ownNextEvent ?? workflowSnapshot.nextEvent;
  const ownPendingAssignments = workflowSnapshot.ownUpcomingAssignments.filter(
    (assignment) => assignment.confirmation.status === "pending",
  );
  const recommendations = buildDashboardRecommendations({
    session,
    workflowSnapshot,
    peopleSnapshot,
  });
  const feedbackMessage =
    feedback && isEventFeedbackCode(feedback)
      ? eventFeedbackMessages[feedback]
      : feedback && isPeopleFeedbackCode(feedback)
        ? peopleFeedbackMessages[feedback]
        : feedback && isProductivityFeedbackCode(feedback)
          ? productivityFeedbackMessages[feedback]
          : null;
  const intro = canManage
    ? {
        title: "Hoje na coordenação",
        description:
          "Comece pela agenda, trate pendências de confirmação e ataque gaps antes de abrir os módulos completos.",
      }
    : {
        title: "Hoje na sua escala",
        description:
          "Veja rapidamente seu próximo evento, confirme o que estiver pendente e abra os detalhes só quando precisar.",
      };

  return (
    <div className="space-y-6">
      <PageIntro eyebrow="Início" title={intro.title} description={intro.description} />

      {feedbackMessage ? (
        <section
          className={cn(
            "rounded-[1.5rem] border px-5 py-4",
            feedbackMessage.tone === "success"
              ? "border-emerald-200 bg-emerald-50/90 text-emerald-800"
              : "border-rose-200 bg-rose-50/90 text-rose-800",
          )}
        >
          <p className="text-sm font-semibold">{feedbackMessage.title}</p>
          <p className="mt-2 text-sm leading-7">{feedbackMessage.description}</p>
        </section>
      ) : null}

      <section className="grid gap-4 xl:grid-cols-[1.15fr_0.85fr]">
        <Panel variant="elevated" className="p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="accent">Prioridade</Badge>
            {highlightEvent ? <Badge tone="neutral">{highlightEvent.statusLabel}</Badge> : null}
          </div>

          <h2 className="mt-4 text-3xl font-semibold tracking-[-0.04em] text-stone-900">
            {highlightEvent ? highlightEvent.title : "Nenhum evento ativo agora"}
          </h2>

          <p className="mt-3 text-sm leading-7 text-stone-600">
            {highlightEvent
              ? highlightEvent.operationFocus
              : "Publique um novo evento para centralizar escala, confirmação e operação."}
          </p>

          {highlightEvent ? (
            <>
              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                <InfoPill
                  icon={CalendarDays}
                  label={highlightEvent.dateLabel}
                  helper={highlightEvent.timeLabel}
                />
                <InfoPill
                  icon={MapPin}
                  label={highlightEvent.location}
                  helper={highlightEvent.eventType}
                />
                <InfoPill
                  icon={Clock3}
                  label={`${highlightEvent.pendingConfirmations} pendência(s)`}
                  helper={`${highlightEvent.openSlots} gap(s) abertos`}
                />
              </div>

              {highlightEvent.ownAssignments.length ? (
                <div className="mt-5 space-y-3">
                  <p className="eyebrow text-[var(--accent)]">Minha escala neste evento</p>
                  <div className="grid gap-3">
                    {highlightEvent.ownAssignments.map((assignment) => (
                      <div
                        key={assignment.id}
                        className="surface-card-muted rounded-[1.35rem] px-4 py-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <p className="text-sm font-semibold text-stone-900">
                              {assignment.roleLabel}
                            </p>
                            <p className="mt-1 text-sm text-stone-600">
                              {assignment.team.name}
                            </p>
                          </div>
                          <Badge
                            tone={
                              assignment.confirmation.status === "confirmed"
                                ? "success"
                                : assignment.confirmation.status === "declined"
                                  ? "destructive"
                                  : "warning"
                            }
                          >
                            {assignment.confirmation.status === "confirmed"
                              ? "Confirmado"
                              : assignment.confirmation.status === "declined"
                                ? "Recusado"
                                : "Pendente"}
                          </Badge>
                        </div>
                        <p className="mt-3 text-sm leading-7 text-stone-600">{assignment.notes}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              {ownPendingAssignments.length ? (
                <div className="surface-dashed mt-5 rounded-[1.45rem] p-4">
                  <p className="eyebrow text-[var(--accent)]">Responder agora</p>
                  <div className="mt-4 space-y-3">
                    {ownPendingAssignments.slice(0, 2).map((assignment) => (
                      <article key={assignment.id} className="rounded-[1.2rem] bg-white/76 p-4">
                        <p className="text-sm font-semibold text-stone-900">
                          {assignment.roleLabel} · {assignment.team.name}
                        </p>
                        <p className="mt-2 text-sm leading-7 text-stone-600">
                          {assignment.member.name}
                        </p>
                        <div className="mt-4 flex flex-wrap gap-3">
                          <form action={respondAssignmentAction}>
                            <input type="hidden" name="assignmentId" value={assignment.id} />
                            <input type="hidden" name="status" value="confirmed" />
                            <input type="hidden" name="redirectTo" value="/workspace" />
                            <Button type="submit" size="sm">
                              Confirmar
                            </Button>
                          </form>
                          <form action={respondAssignmentAction}>
                            <input type="hidden" name="assignmentId" value={assignment.id} />
                            <input type="hidden" name="status" value="declined" />
                            <input type="hidden" name="redirectTo" value="/workspace" />
                            <Button type="submit" variant="outline" size="sm">
                              Não consigo ir
                            </Button>
                          </form>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              ) : null}

              <div className="mt-5 flex flex-wrap gap-3">
                <Button asChild href={`/workspace/operacao?event=${highlightEvent.slug}`}>
                  Abrir evento
                </Button>
                <Button asChild href="/workspace/eventos" variant="secondary">
                  Abrir agenda
                </Button>
              </div>
            </>
          ) : (
            <div className="mt-5">
              <Button asChild href="/workspace/eventos">
                Ir para agenda
              </Button>
            </div>
          )}
        </Panel>

        {canManage ? (
          <Panel variant="interactive" className="p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <ShieldAlert size={18} className="text-[var(--accent-strong)]" />
              <p className="eyebrow text-[var(--accent)]">Ações prioritárias</p>
            </div>
            <h2 className="mt-3 text-2xl font-semibold tracking-[-0.03em] text-stone-900">
              O que precisa de decisão agora
            </h2>
            <div className="mt-4 grid gap-3">
              <ActionCard
                title="Confirmações abertas"
                value={`${workflowSnapshot.pendingConfirmations}`}
                description="Respostas ainda pendentes na agenda ativa."
              />
              <ActionCard
                title="Eventos em atenção"
                value={`${workflowSnapshot.uncoveredEvents.length}`}
                description="Cobertura ou confirmação fora da zona segura."
              />
              <ActionCard
                title="Equipes sensíveis"
                value={`${peopleSnapshot.attentionTeams.length}`}
                description="Times que pedem reforço de cobertura ou ramp-up."
              />
            </div>
            <div className="mt-5 flex flex-wrap gap-3">
              <Button asChild href="/workspace/operacao" size="sm">
                Tratar operação
              </Button>
              <Button asChild href="/workspace/membros" variant="secondary" size="sm">
                Abrir equipes
              </Button>
            </div>
          </Panel>
        ) : (
          <Panel variant="interactive" className="p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <Users size={18} className="text-[var(--accent-strong)]" />
              <p className="eyebrow text-[var(--accent)]">Minha base</p>
            </div>
            <h2 className="mt-3 text-2xl font-semibold tracking-[-0.03em] text-stone-900">
              {peopleSnapshot.ownProfile?.primaryTeam.name ?? "Sem equipe principal"}
            </h2>
            <p className="mt-3 text-sm leading-7 text-stone-600">
              {peopleSnapshot.ownProfile?.note ??
                "Sua conta está pronta para acompanhar escala, evento e confirmação."}
            </p>
            <div className="surface-card-muted mt-4 rounded-[1.35rem] p-4 text-sm leading-7 text-stone-700">
              <p className="font-semibold text-stone-900">Próxima janela disponível</p>
              <p className="mt-2">
                {peopleSnapshot.ownProfile?.nextAvailabilityLabel ??
                  "Sem informação de disponibilidade no momento."}
              </p>
            </div>
            {peopleSnapshot.ownProfile?.skills.length ? (
              <div className="mt-4 flex flex-wrap gap-2">
                {peopleSnapshot.ownProfile.skills.map((skill) => (
                  <Badge key={skill} tone="neutral">
                    {skill}
                  </Badge>
                ))}
              </div>
            ) : null}
          </Panel>
        )}
      </section>

      <section className="grid gap-4 xl:grid-cols-[0.95fr_1.05fr]">
        <Panel className="p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <CalendarDays size={18} className="text-[var(--accent-strong)]" />
            <p className="eyebrow text-[var(--accent)]">Agenda curta</p>
          </div>
          <div className="mt-4 space-y-3">
            {workflowSnapshot.upcomingEvents.length ? (
              workflowSnapshot.upcomingEvents.map((event) => (
                <article
                  key={event.id}
                  className="surface-card-muted rounded-[1.35rem] px-4 py-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-lg font-semibold tracking-[-0.03em] text-stone-900">
                        {event.title}
                      </p>
                      <p className="mt-1 text-sm text-stone-600">
                        {event.dateLabel} · {event.timeLabel}
                      </p>
                    </div>
                    <Badge tone={event.openSlots > 0 ? "warning" : "neutral"}>
                      {event.statusLabel}
                    </Badge>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Badge tone="neutral">{event.location}</Badge>
                    {event.ownAssignments.length ? <Badge tone="accent">Estou escalado</Badge> : null}
                    {event.pendingConfirmations > 0 ? (
                      <Badge tone="warning">
                        {event.pendingConfirmations} pendência(s)
                      </Badge>
                    ) : null}
                  </div>
                  <Link
                    href={`/workspace/operacao?event=${event.slug}`}
                    className="action-link mt-4 inline-flex items-center gap-2 text-sm"
                  >
                    Ver detalhes do evento
                    <ArrowUpRight size={14} />
                  </Link>
                </article>
              ))
            ) : (
              <div className="surface-card-muted rounded-[1.35rem] px-4 py-4 text-sm leading-7 text-stone-600">
                Nenhum evento ativo encontrado. Use a agenda para publicar o próximo passo da operação.
              </div>
            )}
          </div>
        </Panel>

        {canManage ? (
          <Panel variant="elevated" className="p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <CircleAlert size={18} className="text-[var(--accent-strong)]" />
              <p className="eyebrow text-[var(--accent)]">Radar de coordenação</p>
            </div>
            <div className="mt-4 space-y-3">
              {peopleSnapshot.alerts.slice(0, 2).map((alert) => (
                <RadarCard key={alert.id} title={alert.title} description={alert.description} />
              ))}
              {workflowSnapshot.uncoveredEvents.slice(0, 2).map((event) => (
                <RadarCard
                  key={event.id}
                  title={event.title}
                  description={event.highlights[0] ?? "Evento ainda pede intervenção operacional."}
                />
              ))}
            </div>
          </Panel>
        ) : (
          <Panel variant="elevated" className="p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <CheckCheck size={18} className="text-[var(--accent-strong)]" />
              <p className="eyebrow text-[var(--accent)]">O que preciso saber</p>
            </div>
            {highlightEvent ? (
              <div className="mt-4 space-y-4">
                <div className="surface-card-muted rounded-[1.35rem] p-4 text-sm leading-7 text-stone-700">
                  <p className="font-semibold text-stone-900">Foco do evento</p>
                  <p className="mt-2">{highlightEvent.operationFocus}</p>
                </div>
                <div className="surface-card-muted rounded-[1.35rem] p-4 text-sm leading-7 text-stone-700">
                  <p className="font-semibold text-stone-900">Informações rápidas</p>
                  <p className="mt-2">{highlightEvent.notes}</p>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <ActionCard
                    title="Materiais"
                    value={`${highlightEvent.assets.length}`}
                    description="Referências anexadas ao evento."
                  />
                  <ActionCard
                    title="Checklist"
                    value={`${highlightEvent.checklistItems.length}`}
                    description="Itens operacionais ligados ao evento."
                  />
                </div>
              </div>
            ) : (
              <div className="surface-card-muted mt-4 rounded-[1.35rem] px-4 py-4 text-sm leading-7 text-stone-600">
                Assim que houver um evento ativo, esta área passa a mostrar foco, materiais e observações importantes.
              </div>
            )}
          </Panel>
        )}
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <StatCard
          label={canManage ? "Roster pronto" : "Próximas alocações"}
          value={
            canManage
              ? `${peopleSnapshot.readinessCounts.ready} pessoas`
              : `${workflowSnapshot.ownUpcomingAssignments.length}`
          }
          description={
            canManage
              ? "Base humana pronta para sustentar a agenda ativa."
              : "Compromissos já lançados no seu recorte atual."
          }
        />
        <StatCard
          label={canManage ? "Pendências de resposta" : "Minha equipe"}
          value={
            canManage
              ? `${workflowSnapshot.pendingConfirmations}`
              : peopleSnapshot.ownProfile?.primaryTeam.name ?? "Sem equipe"
          }
          description={
            canManage
              ? "Respostas ainda abertas na operação atual."
              : "Área principal onde seu perfil está escalado."
          }
        />
        <StatCard
          label={canManage ? "Equipes em atenção" : "Prontidão"}
          value={
            canManage
              ? `${peopleSnapshot.attentionTeams.length}`
              : peopleSnapshot.ownProfile?.readiness === "ready"
                ? "Pronto"
                : peopleSnapshot.ownProfile?.readiness === "shadow"
                  ? "Em sombra"
                  : peopleSnapshot.ownProfile?.readiness === "paused"
                    ? "Pausado"
                    : "Sem leitura"
          }
          description={
            canManage
              ? "Times com gaps ou necessidade de formação."
              : "Seu status atual de prontidão operacional."
          }
        />
      </section>

      <section className="grid gap-4 xl:grid-cols-[1.05fr_0.95fr]">
        <Panel variant="interactive" className="p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <ShieldAlert size={18} className="text-[var(--accent-strong)]" />
            <p className="eyebrow text-[var(--accent)]">Recomendado agora</p>
          </div>
          <div className="mt-4 space-y-3">
            {recommendations.map((recommendation) => (
              <RecommendationCard
                key={recommendation.id}
                recommendation={recommendation}
              />
            ))}
          </div>
        </Panel>

        {(canManage || canManagePeople) ? (
          <Panel variant="elevated" className="p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <CheckCheck size={18} className="text-[var(--accent-strong)]" />
              <p className="eyebrow text-[var(--accent)]">Playbooks</p>
            </div>
            <h2 className="mt-3 text-2xl font-semibold tracking-[-0.03em] text-stone-900">
              Automações por preset
            </h2>
            <p className="mt-3 text-sm leading-7 text-stone-600">
              Salve recortes acionáveis e execute a fila certa sem reconstruir o contexto toda vez.
            </p>

            <div className="mt-5 space-y-4">
              {canManage ? (
                <AutomationCreateForm
                  title="Novo playbook de eventos"
                  description="Use um recorte salvo da agenda para criar uma rotina de lembretes ou digest."
                  redirectTo="/workspace"
                  options={buildSavedViewOptions("events", eventSavedViews)}
                  actionOptions={["events_reminders", "events_digest"]}
                />
              ) : null}

              {canManagePeople ? (
                <AutomationCreateForm
                  title="Novo playbook de pessoas"
                  description="Transforme um recorte do roster em rotina de follow-up ou export."
                  redirectTo="/workspace"
                  options={buildSavedViewOptions("members", memberSavedViews)}
                  actionOptions={["members_followup", "members_export"]}
                />
              ) : null}

              {automationPresets.length ? (
                <div className="space-y-3">
                  {automationPresets.map((preset) => (
                    <AutomationPresetCard key={preset.id} preset={preset} />
                  ))}
                </div>
              ) : (
                <div className="surface-card-muted rounded-[1.35rem] px-4 py-4 text-sm leading-7 text-stone-600">
                  Ainda não há playbooks salvos. Comece pelos recortes críticos de agenda e roster.
                </div>
              )}
            </div>
          </Panel>
        ) : (
          <Panel variant="elevated" className="p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <CheckCheck size={18} className="text-[var(--accent-strong)]" />
              <p className="eyebrow text-[var(--accent)]">Minha próxima ação</p>
            </div>
            <div className="mt-4 space-y-3">
              {recommendations.map((recommendation) => (
                <RecommendationCard
                  key={`member-${recommendation.id}`}
                  recommendation={recommendation}
                />
              ))}
            </div>
          </Panel>
        )}
      </section>

      {canManageAdmin ? (
        <section className="grid gap-4 xl:grid-cols-[0.95fr_1.05fr]">
          <Panel className="p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <CircleAlert size={18} className="text-[var(--accent-strong)]" />
              <p className="eyebrow text-[var(--accent)]">Pulso da fila</p>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <ActionCard
                title="Notificações na fila"
                value={`${notificationJobs.filter((job) => job.status === "queued").length}`}
                description="Lembretes, digests e follow-ups aguardando processamento."
              />
              <ActionCard
                title="Exports na fila"
                value={`${exportJobs.filter((job) => job.status === "queued").length}`}
                description="Arquivos solicitados e ainda pendentes de conclusão."
              />
            </div>
            <div className="mt-5 flex flex-wrap gap-3">
              <form action={processNotificationJobsAction}>
                <input type="hidden" name="redirectTo" value="/workspace" />
                <Button type="submit" size="sm">
                  Processar notificações
                </Button>
              </form>
              <form action={completeExportJobsAction}>
                <input type="hidden" name="redirectTo" value="/workspace" />
                <Button type="submit" variant="secondary" size="sm">
                  Fechar exports
                </Button>
              </form>
            </div>
          </Panel>

          <Panel variant="elevated" className="p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <Users size={18} className="text-[var(--accent-strong)]" />
              <p className="eyebrow text-[var(--accent)]">Últimos sinais</p>
            </div>
            <div className="mt-4 space-y-3">
              {notificationJobs.slice(0, 3).map((job) => (
                <QueueSignalCard
                  key={job.id}
                  title={job.payloadSummary}
                  meta={`${job.kind} · ${job.channel}`}
                />
              ))}
              {exportJobs.slice(0, 2).map((job) => (
                <QueueSignalCard
                  key={job.id}
                  title={job.payloadSummary}
                  meta={`${job.kind} · ${job.status}`}
                />
              ))}
            </div>
          </Panel>
        </section>
      ) : null}
    </div>
  );
}

function getSingleValue(value?: string | string[]) {
  return Array.isArray(value) ? value[0] : value;
}

function InfoPill({
  icon: Icon,
  label,
  helper,
}: {
  icon: typeof CalendarDays;
  label: string;
  helper: string;
}) {
  return (
    <div className="surface-card-muted rounded-[1.25rem] px-4 py-4">
      <div className="flex items-center gap-2">
        <Icon size={16} className="text-[var(--accent-strong)]" />
        <p className="text-sm font-semibold text-stone-900">{label}</p>
      </div>
      <p className="mt-2 text-sm text-stone-600">{helper}</p>
    </div>
  );
}

function ActionCard({
  title,
  value,
  description,
}: {
  title: string;
  value: string;
  description: string;
}) {
  return (
    <article className="surface-card-muted rounded-[1.35rem] px-4 py-4">
      <p className="eyebrow metric-kicker">{title}</p>
      <p className="mt-3 text-2xl font-semibold tracking-[-0.03em] text-stone-900">{value}</p>
      <p className="mt-2 text-sm leading-7 text-stone-600">{description}</p>
    </article>
  );
}

function RadarCard({ title, description }: { title: string; description: string }) {
  return (
    <article className="surface-card-muted rounded-[1.35rem] px-4 py-4">
      <div className="flex items-center gap-2">
        <CircleAlert size={16} className="text-[var(--accent)]" />
        <p className="text-sm font-semibold text-stone-900">{title}</p>
      </div>
      <p className="mt-2 text-sm leading-7 text-stone-600">{description}</p>
    </article>
  );
}

function StatCard({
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
      <h2 className="mt-3 text-2xl font-semibold tracking-[-0.03em] text-stone-900">{value}</h2>
      <p className="mt-3 text-sm leading-7 text-stone-600">{description}</p>
    </article>
  );
}

function RecommendationCard({
  recommendation,
}: {
  recommendation: ReturnType<typeof buildDashboardRecommendations>[number];
}) {
  const toneClassName = {
    accent: "border-[var(--tone-accent-border)] bg-[var(--tone-accent-bg)]",
    warning: "border-[var(--tone-warning-border)] bg-[var(--tone-warning-bg)]",
    critical: "border-[var(--tone-destructive-border)] bg-[var(--tone-destructive-bg)]",
    neutral: "border-[var(--tone-neutral-border)] bg-[var(--tone-neutral-bg)]",
  } as const;

  return (
    <article
      className={cn(
        "rounded-[1.35rem] border px-4 py-4",
        toneClassName[recommendation.tone],
      )}
    >
      <p className="text-sm font-semibold text-stone-900">{recommendation.title}</p>
      <p className="mt-2 text-sm leading-7 text-stone-600">{recommendation.description}</p>
      <div className="mt-4">
        {recommendation.actionKey ? (
          <form action={runWorkflowRecipeAction}>
            <input type="hidden" name="actionKey" value={recommendation.actionKey} />
            <input type="hidden" name="href" value={recommendation.href} />
            <input type="hidden" name="label" value={recommendation.title} />
            <input type="hidden" name="redirectTo" value="/workspace" />
            <Button type="submit" size="sm">
              {recommendation.ctaLabel}
            </Button>
          </form>
        ) : (
          <Button asChild href={recommendation.href} size="sm">
            {recommendation.ctaLabel}
          </Button>
        )}
      </div>
    </article>
  );
}

function AutomationCreateForm({
  title,
  description,
  redirectTo,
  options,
  actionOptions,
}: {
  title: string;
  description: string;
  redirectTo: string;
  options: Array<{ label: string; href: string }>;
  actionOptions: Array<keyof typeof automationActionMeta>;
}) {
  return (
    <details className="surface-card-strong p-4">
      <summary className="action-link cursor-pointer text-sm">{title}</summary>
      <div className="mt-4 space-y-4">
        <p className="text-sm leading-7 text-stone-600">{description}</p>
        <form action={createAutomationPresetAction} className="grid gap-4">
          <input type="hidden" name="redirectTo" value={redirectTo} />
          <Field label="Nome do playbook">
            <Input name="label" placeholder="Ex.: Radar crítico da semana" />
          </Field>
          <Field label="Recorte base">
            <Select name="href" defaultValue={options[0]?.href}>
              {options.map((option) => (
                <option key={`${option.label}-${option.href}`} value={option.href}>
                  {option.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Ação">
            <Select name="actionKey" defaultValue={actionOptions[0]}>
              {actionOptions.map((actionKey) => (
                <option key={actionKey} value={actionKey}>
                  {automationActionMeta[actionKey].label}
                </option>
              ))}
            </Select>
          </Field>
          <Button type="submit" size="sm">
            Salvar playbook
          </Button>
        </form>
      </div>
    </details>
  );
}

function AutomationPresetCard({
  preset,
}: {
  preset: Awaited<ReturnType<typeof listAutomationPresets>>[number];
}) {
  const meta = automationActionMeta[preset.actionKey];

  return (
    <article className="surface-card-muted rounded-[1.35rem] px-4 py-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-semibold text-stone-900">{preset.label}</p>
            <Badge tone={preset.active ? "accent" : "neutral"}>
              {preset.active ? "Ativo" : "Inativo"}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-stone-600">{meta.description}</p>
          <p className="mt-2 text-xs uppercase tracking-[0.14em] text-stone-500">
            {meta.shortLabel} · {preset.href}
          </p>
        </div>
        {preset.lastRunAt ? (
          <Badge tone="neutral">
            Última execução {new Date(preset.lastRunAt).toLocaleDateString("pt-BR")}
          </Badge>
        ) : null}
      </div>

      <div className="mt-4 flex flex-wrap gap-3">
        <form action={runAutomationPresetAction}>
          <input type="hidden" name="presetId" value={preset.id} />
          <input type="hidden" name="redirectTo" value="/workspace" />
          <Button type="submit" size="sm">
            Executar agora
          </Button>
        </form>
        <form action={toggleAutomationPresetAction}>
          <input type="hidden" name="presetId" value={preset.id} />
          <input type="hidden" name="active" value={preset.active ? "false" : "true"} />
          <input type="hidden" name="redirectTo" value="/workspace" />
          <Button type="submit" variant="secondary" size="sm">
            {preset.active ? "Desativar" : "Ativar"}
          </Button>
        </form>
        <form action={deleteAutomationPresetAction}>
          <input type="hidden" name="presetId" value={preset.id} />
          <input type="hidden" name="redirectTo" value="/workspace" />
          <Button type="submit" variant="ghost" size="sm">
            Remover
          </Button>
        </form>
      </div>
    </article>
  );
}

function QueueSignalCard({ title, meta }: { title: string; meta: string }) {
  return (
    <article className="surface-card-muted rounded-[1.35rem] px-4 py-4">
      <p className="text-sm font-semibold text-stone-900">{title}</p>
      <p className="mt-2 text-sm leading-7 text-stone-600">{meta}</p>
    </article>
  );
}

function buildSavedViewOptions(
  moduleKey: "events" | "members",
  savedViews: Awaited<ReturnType<typeof listSavedModuleViews>>,
) {
  const builtIn =
    moduleKey === "events"
      ? [
          { label: "Pendências abertas", href: "/workspace/eventos?view=radar" },
          { label: "Radar crítico", href: "/workspace/eventos?view=radar&quick=attention" },
        ]
      : [
          { label: "Roster em atenção", href: "/workspace/membros?view=roster&quick=attention" },
          { label: "Disponíveis", href: "/workspace/membros?view=roster&quick=available" },
        ];

  const deduped = new Map<string, { label: string; href: string }>();

  for (const option of builtIn) {
    deduped.set(option.href, option);
  }

  for (const savedView of savedViews) {
    if (!deduped.has(savedView.href)) {
      deduped.set(savedView.href, { label: savedView.label, href: savedView.href });
    }
  }

  return Array.from(deduped.values());
}
