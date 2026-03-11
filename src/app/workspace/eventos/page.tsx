import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowUpRight,
  CalendarDays,
  CircleAlert,
  Clock3,
  MapPin,
  Search,
  ShieldCheck,
  Users,
} from "lucide-react";
import { hasPermission } from "@/modules/auth/model/permissions";
import { requirePermission } from "@/modules/auth/server/session";
import {
  AssignmentCrudForm,
  EventCrudForm,
  RequirementCrudForm,
} from "@/modules/events/components/crud-forms";
import {
  type EventDirectoryEntry,
  type EventsWorkspaceSnapshot,
  getEventsWorkspaceSnapshot,
  getEventStatusOptions,
} from "@/modules/events/lib/event-insights";
import {
  filterEventsForView,
  getEventsQuickValue,
  hasEventsRouteState,
  type EventsQuickFilter,
} from "@/modules/events/lib/event-query";
import {
  eventFeedbackMessages,
  isEventFeedbackCode,
} from "@/modules/events/model/feedback";
import {
  createAssignmentAction,
  createEventAction,
  createRequirementAction,
  deleteAssignmentAction,
  deleteEventAction,
  deleteRequirementAction,
  queueBulkCoordinatorDigestAction,
  queueBulkEventRemindersAction,
  updateAssignmentAction,
  updateEventAction,
  updateRequirementAction,
} from "@/modules/events/server/actions";
import { listSavedModuleViews, getModuleDefaultHref } from "@/modules/productivity/server/user-preferences";
import { PageIntro } from "@/shared/components/page-intro";
import { ProductivityPresetPanel } from "@/shared/components/productivity-preset-panel";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Panel } from "@/shared/components/ui/panel";
import { cn } from "@/shared/lib/cn";

interface EventsPageProps {
  searchParams?: Promise<{
    status?: string | string[];
    event?: string | string[];
    view?: string | string[];
    q?: string | string[];
    quick?: string | string[];
    feedback?: string | string[];
  }>;
}

type EventsMobileView = "agenda" | "radar" | "manage";

const coverageToneClassName = {
  healthy:
    "border-[var(--tone-success-border)] bg-[var(--tone-success-bg)] text-[var(--tone-success-text)]",
  attention:
    "border-[var(--tone-warning-border)] bg-[var(--tone-warning-bg)] text-[var(--tone-warning-text)]",
  critical:
    "border-[var(--tone-destructive-border)] bg-[var(--tone-destructive-bg)] text-[var(--tone-destructive-text)]",
};

const statusToneClassName = {
  muted:
    "border-[var(--tone-neutral-border)] bg-[var(--tone-neutral-bg)] text-[var(--tone-neutral-text)]",
  attention:
    "border-[var(--tone-warning-border)] bg-[var(--tone-warning-bg)] text-[var(--tone-warning-text)]",
  strong:
    "border-[var(--tone-accent-border)] bg-[var(--tone-accent-bg)] text-[var(--tone-accent-text)]",
  stable:
    "border-[var(--tone-success-border)] bg-[var(--tone-success-bg)] text-[var(--tone-success-text)]",
};

const confirmationToneClassName = {
  confirmed:
    "border-[var(--tone-success-border)] bg-[var(--tone-success-bg)] text-[var(--tone-success-text)]",
  pending:
    "border-[var(--tone-warning-border)] bg-[var(--tone-warning-bg)] text-[var(--tone-warning-text)]",
  declined:
    "border-[var(--tone-destructive-border)] bg-[var(--tone-destructive-bg)] text-[var(--tone-destructive-text)]",
};

const confirmationLabel = {
  confirmed: "Confirmado",
  pending: "Pendente",
  declined: "Recusado",
};

const calendarWeekdayLabels = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];

export default async function WorkspaceEventsPage({ searchParams }: EventsPageProps) {
  const session = await requirePermission("events.view");
  const params = searchParams ? await searchParams : undefined;
  const status = getSingleValue(params?.status);
  const eventSlug = getSingleValue(params?.event);
  const query = getSingleValue(params?.q)?.trim() ?? "";
  const quick = getEventsQuickValue(params?.quick);
  const feedback = getSingleValue(params?.feedback);

  if (!feedback && !hasEventsRouteState(params)) {
    const defaultHref = await getModuleDefaultHref(
      session.user.id,
      session.organization.id,
      "events",
    );

    if (defaultHref && defaultHref !== "/workspace/eventos") {
      redirect(defaultHref);
    }
  }

  const snapshot = await getEventsWorkspaceSnapshot({ status }, session.user.id);
  const savedViews = await listSavedModuleViews(
    session.user.id,
    session.organization.id,
    "events",
  );
  const canManage = hasPermission(session.user.role, "events.manage");
  const view = getEventsViewValue(params?.view, canManage);
  const filteredEvents = filterEventsForView(snapshot.events, { query, quick });
  const selectedEvent =
    filteredEvents.find((event) => event.slug === eventSlug) ?? filteredEvents[0] ?? null;
  const riskEvents = filteredEvents.filter(
    (event) =>
      event.coverageTone !== "healthy" ||
      event.pendingConfirmations > 0 ||
      event.declinedAssignments > 0,
  );
  const returnTo = buildEventsHref({
    status,
    view,
    eventSlug: selectedEvent?.slug,
    query,
    quick,
  });
  const feedbackMessage =
    feedback && isEventFeedbackCode(feedback) ? eventFeedbackMessages[feedback] : null;
  const reminderTargetEvents = filteredEvents.filter((event) => event.pendingConfirmations > 0);
  const digestTargetEvents = riskEvents;
  const currentModuleHref = buildEventsHref({
    status,
    view,
    eventSlug,
    query,
    quick,
  });

  return (
    <div className="space-y-6">
      <PageIntro
        eyebrow="Eventos"
        title="Planejar, escalar e publicar sem perder leitura de cobertura"
        description="As Sprints 3 e 4 se encontram aqui: o evento nasce com requisito por equipe, vira escala publicável e desemboca no hub operacional com confirmação rastreável."
      />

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

      <section className="xl:hidden">
        <EventsSectionSwitchRow
          activeView={view}
          canManage={canManage}
          buildHref={(nextView) =>
            buildEventsHref({
              status,
              view: nextView,
              eventSlug: selectedEvent?.slug,
              query,
              quick,
            })
          }
        />
      </section>

      <section className="space-y-4 xl:hidden">
        <SearchToolsRow
          action="/workspace/eventos"
          searchName="q"
          searchPlaceholder="Buscar evento, local ou tipo"
          defaultValue={query}
          hiddenFields={[
            { name: "view", value: view },
            { name: "quick", value: quick },
            ...(status ? [{ name: "status", value: status }] : []),
            ...(selectedEvent?.slug ? [{ name: "event", value: selectedEvent.slug }] : []),
          ]}
        />

        <QuickFilterRow
          label="Filtro rápido"
          activeValue={quick}
          options={[
            { label: "Todos", value: "all" },
            { label: "Meus", value: "mine" },
            { label: "Responder", value: "respond" },
            { label: "Atenção", value: "attention" },
            { label: "Publicados", value: "published" },
          ]}
          buildHref={(nextQuick) =>
            buildEventsHref({
              status,
              view,
              eventSlug: selectedEvent?.slug,
              query,
              quick: nextQuick,
            })
          }
        />

        <SavedViewsRow
          label="Atalhos salvos"
          options={[
            { label: "Minha agenda", href: buildEventsHref({ view: "agenda", quick: "mine" }) },
            { label: "Responder", href: buildEventsHref({ view: "agenda", quick: "respond" }) },
            { label: "Radar crítico", href: buildEventsHref({ view: "radar", quick: "attention" }) },
            { label: "Publicados", href: buildEventsHref({ view: "agenda", quick: "published" }) },
            ...(canManage ? [{ label: "Gestão", href: buildEventsHref({ view: "manage" }) }] : []),
            ...savedViews.map((savedView) => ({
              label: savedView.isDefault ? `${savedView.label} · padrão` : savedView.label,
              href: savedView.href,
            })),
          ]}
        />

        <ProductivityPresetPanel
          moduleKey="events"
          currentHref={currentModuleHref}
          redirectTo={currentModuleHref}
          savedViews={savedViews}
          title="Presets persistidos"
          description="Salve o recorte atual como atalho ou torne esta visão o padrão ao abrir Eventos."
        />

        <details className="surface-card-strong p-4">
          <summary className="action-link cursor-pointer text-sm">
            Abrir filtros avançados
          </summary>
          <div className="mt-4">
            <FilterRow
              label="Status"
              options={getEventStatusOptions()}
              activeValue={status ?? "all"}
              buildHref={(value) =>
                buildEventsHref({
                  status: value,
                  view,
                  eventSlug: selectedEvent?.slug,
                  query,
                  quick,
                })
              }
            />
          </div>
        </details>
      </section>

      <section className="hidden gap-4 xl:grid xl:grid-cols-4">
        <MetricCard
          label="Eventos publicados"
          value={`${snapshot.publishedCount}`}
          description="Prontos para confirmação e operação."
        />
        <MetricCard
          label="Eventos em draft"
          value={`${snapshot.draftCount}`}
          description="Ainda precisam virar plano operacional executável."
        />
        <MetricCard
          label="Confirmações pendentes"
          value={`${snapshot.totalPendingConfirmations}`}
          description="Resposta pendente que ainda bloqueia previsibilidade."
        />
        <MetricCard
          label="Slots em aberto"
          value={`${snapshot.totalOpenSlots}`}
          description="Cobertura ainda não preenchida na escala."
        />
      </section>

      {canManage ? (
        <>
          <section className={cn("space-y-3 xl:hidden", view !== "manage" && "hidden")}>
            <details className="surface-card-strong p-5">
              <summary className="cursor-pointer list-none">
                <p className="eyebrow text-[var(--accent)]">Novo evento</p>
                <h2 className="mt-2 text-2xl font-semibold tracking-[-0.03em]">
                  Calendário operacional
                </h2>
                <p className="mt-3 text-sm leading-7 text-stone-600">
                  Abra para criar um evento sem empurrar a leitura da agenda para baixo.
                </p>
              </summary>
              <div className="mt-5">
                <EventCrudForm
                  action={createEventAction}
                  returnTo={returnTo}
                  submitLabel="Criar evento"
                />
              </div>
            </details>

            <details className="surface-card-strong p-5">
              <summary className="cursor-pointer list-none">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="eyebrow text-[var(--accent)]">Command Center</p>
                    <h2 className="mt-2 text-2xl font-semibold tracking-[-0.03em]">
                      Gargalos de cobertura
                    </h2>
                  </div>
                  <ShieldCheck size={18} className="text-[var(--accent-strong)]" />
                </div>
              </summary>
              <div className="mt-4 space-y-3">
                {snapshot.events
                  .filter((event) => event.coverageTone !== "healthy")
                  .slice(0, 4)
                  .map((event) => (
                    <div
                      key={event.id}
                      className="surface-card-muted rounded-[1.35rem] px-4 py-3"
                    >
                      <p className="text-sm font-semibold text-stone-900">{event.title}</p>
                      <p className="mt-2 text-sm leading-7 text-stone-600">
                        {event.highlights[0]}
                      </p>
                    </div>
                  ))}
              </div>
            </details>
          </section>

          <section className="hidden gap-4 xl:grid xl:grid-cols-[1.05fr_0.95fr]">
            <Panel variant="interactive" className="p-5">
              <p className="eyebrow text-[var(--accent)]">Novo evento</p>
              <h2 className="mt-2 text-2xl font-semibold tracking-[-0.03em]">
                Calendário operacional
              </h2>
              <p className="mt-3 text-sm leading-7 text-stone-600">
                Cria o evento na fonte oficial com janela, contexto e foco operacional.
              </p>
              <div className="mt-5">
                <EventCrudForm
                  action={createEventAction}
                  returnTo={returnTo}
                  submitLabel="Criar evento"
                />
              </div>
            </Panel>

            <Panel variant="elevated" className="p-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="eyebrow text-[var(--accent)]">Command Center</p>
                  <h2 className="mt-2 text-2xl font-semibold tracking-[-0.03em]">
                    Gargalos de cobertura
                  </h2>
                </div>
                <ShieldCheck size={18} className="text-[var(--accent-strong)]" />
              </div>
              <div className="mt-4 space-y-3">
                {snapshot.events
                  .filter((event) => event.coverageTone !== "healthy")
                  .slice(0, 4)
                  .map((event) => (
                    <div
                      key={event.id}
                      className="surface-card-muted rounded-[1.35rem] px-4 py-3"
                    >
                      <p className="text-sm font-semibold text-stone-900">{event.title}</p>
                      <p className="mt-2 text-sm leading-7 text-stone-600">
                        {event.highlights[0]}
                      </p>
                    </div>
                  ))}
              </div>
            </Panel>
          </section>
        </>
      ) : null}

      <section className="hidden space-y-4 xl:block">
        <FilterRow
          label="Status"
          options={getEventStatusOptions()}
          activeValue={status ?? "all"}
          buildHref={(value) =>
            buildEventsHref({
              status: value,
              view,
              eventSlug: selectedEvent?.slug,
              query,
              quick,
            })
          }
        />

        <ProductivityPresetPanel
          moduleKey="events"
          currentHref={currentModuleHref}
          redirectTo={currentModuleHref}
          savedViews={savedViews}
          title="Presets persistidos"
          description="Reaproveite filtros recorrentes de agenda, radar e gestão sem remontar o contexto."
        />
      </section>

      {view === "agenda" ? (
        <section className="space-y-4 xl:hidden">
          <MobileEventFocusPanel
            event={selectedEvent}
            radarHref={
              selectedEvent
                ? buildEventsHref({
                    eventSlug: selectedEvent.slug,
                    view: "radar",
                    status,
                    query,
                    quick,
                  })
                : buildEventsHref({ view: "radar", status, query, quick })
            }
          />

          <EventsCalendarPanel
            events={filteredEvents}
            selectedEvent={selectedEvent}
            status={status}
            query={query}
            quick={quick}
          />

          <Panel className="p-4">
            <p className="eyebrow text-[var(--accent)]">Próximas datas</p>
            <div className="mt-4 flex gap-3 overflow-x-auto pb-1">
              {filteredEvents.map((event) => (
                <Link
                  key={`rail-${event.id}`}
                  href={buildEventsHref({
                    status,
                    view,
                    eventSlug: event.slug,
                    query,
                    quick,
                  })}
                  className={cn(
                    "min-w-[9rem] rounded-[1.25rem] border px-4 py-3 text-left transition-colors",
                    event.slug === selectedEvent?.slug
                      ? "border-[rgba(232,98,58,0.16)] bg-[rgba(248,221,212,0.58)]"
                      : "border-[var(--line)] bg-white/82",
                  )}
                >
                  <p className="text-sm font-semibold text-stone-900">{event.dateLabel}</p>
                  <p className="mt-1 text-xs uppercase tracking-[0.14em] text-stone-500">
                    {event.statusLabel}
                  </p>
                  <p className="mt-2 text-sm text-stone-600">{event.title}</p>
                </Link>
              ))}
            </div>
          </Panel>

          <div className="space-y-3">
            <div>
              <p className="eyebrow text-[var(--accent)]">Agenda</p>
              <h2 className="mt-2 text-2xl font-semibold tracking-[-0.03em]">
                Próximos eventos
              </h2>
            </div>
            {filteredEvents.map((event) => (
              <MobileEventListItem
                key={event.id}
                event={event}
                href={buildEventsHref({
                  status,
                  view,
                  eventSlug: event.slug,
                  query,
                  quick,
                })}
                active={event.slug === selectedEvent?.slug}
              />
            ))}
          </div>
        </section>
      ) : null}

      {view === "radar" ? (
        <section className="space-y-4 xl:hidden">
          <section className="grid grid-cols-2 gap-3">
              <MetricCard
                label="Publicados"
                value={`${filteredEvents.filter((event) => event.status === "published").length}`}
                description="Eventos já em execução."
              />
              <MetricCard
                label="Drafts"
                value={`${filteredEvents.filter((event) => event.status === "draft").length}`}
                description="Planejamento ainda aberto."
              />
              <MetricCard
                label="Pendências"
                value={`${filteredEvents.reduce(
                  (sum, event) => sum + event.pendingConfirmations,
                  0,
                )}`}
                description="Confirmações em aberto."
              />
              <MetricCard
                label="Slots"
                value={`${filteredEvents.reduce((sum, event) => sum + event.openSlots, 0)}`}
                description="Cobertura ainda faltante."
              />
          </section>

          <Panel variant="elevated" className="p-5">
            <p className="eyebrow text-[var(--accent)]">Radar de cobertura</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-[-0.03em]">
              Eventos que pedem atenção
            </h2>
            <div className="mt-4 space-y-3">
              {riskEvents.length ? (
                riskEvents.map((event) => (
                  <MobileEventRadarCard
                    key={event.id}
                    event={event}
                    href={buildEventsHref({
                      status,
                      view: "agenda",
                      eventSlug: event.slug,
                      query,
                      quick,
                    })}
                  />
                ))
              ) : (
                <div className="surface-card-muted rounded-[1.35rem] px-4 py-4 text-sm leading-7 text-stone-600">
                  Nenhum evento está fora da zona saudável neste recorte.
                </div>
              )}
            </div>
          </Panel>

          {canManage ? (
            <BulkCoordinationPanel
              reminderEvents={reminderTargetEvents}
              digestEvents={digestTargetEvents}
              redirectTo={returnTo}
            />
          ) : null}
        </section>
      ) : null}

      {view === "manage" && canManage ? (
        <section className="space-y-4 xl:hidden">
          <Panel variant="elevated" className="p-5">
            <p className="eyebrow text-[var(--accent)]">Evento em foco</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-[-0.03em]">
              {selectedEvent?.title ?? "Sem evento"}
            </h2>
            <p className="mt-3 text-sm leading-7 text-stone-600">
              Abra um evento para editar requisitos, alocação e pacote operacional sem
              atravessar todos os outros cards da agenda.
            </p>
          </Panel>

          <div className="space-y-3">
            {filteredEvents.map((event) => (
              <MobileEventListItem
                key={`manage-${event.id}`}
                event={event}
                href={buildEventsHref({
                  status,
                  view,
                  eventSlug: event.slug,
                  query,
                  quick,
                })}
                active={event.slug === selectedEvent?.slug}
              />
            ))}
          </div>

          {selectedEvent ? (
            <Panel className="p-5">
              <EventHeader event={selectedEvent} />
              <div className="mt-5">
                <EventDeepDive
                  event={selectedEvent}
                  canManage={canManage}
                  returnTo={returnTo}
                  teamOptions={snapshot.teamOptions}
                  memberOptions={snapshot.memberOptions}
                />
              </div>
            </Panel>
          ) : null}

          <BulkCoordinationPanel
            reminderEvents={reminderTargetEvents}
            digestEvents={digestTargetEvents}
            redirectTo={returnTo}
          />
        </section>
      ) : null}

      <section className="hidden space-y-5 xl:block">
        <EventsCalendarPanel
          events={filteredEvents}
          selectedEvent={selectedEvent}
          status={status}
          query={query}
          quick={quick}
        />
        {canManage ? (
          <BulkCoordinationPanel
            reminderEvents={reminderTargetEvents}
            digestEvents={digestTargetEvents}
            redirectTo={returnTo}
          />
        ) : null}
        {filteredEvents.map((event) => (
          <div key={event.id} className="space-y-4">
            <article className="surface-card-strong rounded-[1.65rem] p-5">
              <EventHeader event={event} />
              <div className="mt-5">
                <EventDeepDive
                  event={event}
                  canManage={canManage}
                  returnTo={returnTo}
                  teamOptions={snapshot.teamOptions}
                  memberOptions={snapshot.memberOptions}
                />
              </div>
            </article>
          </div>
        ))}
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

function EventHeader({ event }: { event: EventDirectoryEntry }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="neutral">{event.dateLabel}</Badge>
          <span
            className={cn(
              "inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em]",
              statusToneClassName[event.statusTone],
            )}
          >
            {event.statusLabel}
          </span>
          <span
            className={cn(
              "inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em]",
              coverageToneClassName[event.coverageTone],
            )}
          >
            {event.openSlots} gap(s)
          </span>
        </div>
        <h2 className="mt-3 text-3xl font-semibold tracking-[-0.04em] text-stone-900">
          {event.title}
        </h2>
        <p className="mt-2 text-sm text-stone-600">
          {event.eventType} · {event.timeLabel} · {event.location}
        </p>
      </div>

      <Link
        href={`/workspace/operacao?event=${event.slug}`}
        className="action-link inline-flex items-center gap-2 text-sm"
      >
        Abrir hub operacional
        <ArrowUpRight size={14} />
      </Link>
    </div>
  );
}

function EventDeepDive({
  event,
  canManage,
  returnTo,
  teamOptions,
  memberOptions,
}: {
  event: EventDirectoryEntry;
  canManage: boolean;
  returnTo: string;
  teamOptions: EventsWorkspaceSnapshot["teamOptions"];
  memberOptions: EventsWorkspaceSnapshot["memberOptions"];
}) {
  return (
    <>
      <div className="grid gap-3 lg:grid-cols-4">
        <MetricCard
          label="Cobertura"
          value={`${event.filledSlots}/${event.requiredSlots || 0}`}
          description="Pessoas alocadas sobre a demanda total."
        />
        <MetricCard
          label="Pendências"
          value={`${event.pendingConfirmations}`}
          description="Confirmações ainda abertas."
        />
        <MetricCard
          label="Recusas"
          value={`${event.declinedAssignments}`}
          description="Respostas que abriram novo gap."
        />
        <MetricCard
          label="Pacote operacional"
          value={`${event.assets.length} + ${event.checklistItems.length}`}
          description="Ativos e itens de checklist ligados ao evento."
        />
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[1fr_1fr]">
        <div className="surface-card-muted rounded-[1.4rem] p-4">
          <p className="eyebrow text-[var(--accent)]">Foco operacional</p>
          <p className="mt-3 text-sm leading-7 text-stone-700">{event.operationFocus}</p>
          <p className="mt-3 text-sm leading-7 text-stone-600">{event.notes}</p>
        </div>

        <div className="surface-card-muted rounded-[1.4rem] p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-stone-900">
            <CircleAlert size={16} className="text-[var(--accent)]" />
            Radar do evento
          </div>
          <div className="mt-3 space-y-2 text-sm leading-7 text-stone-600">
            {event.highlights.map((highlight) => (
              <p key={highlight}>{highlight}</p>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.05fr_0.95fr]">
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <CalendarDays size={16} className="text-[var(--accent-strong)]" />
            <h3 className="text-lg font-semibold tracking-[-0.03em] text-stone-900">
              Requisitos por equipe
            </h3>
          </div>

          <div className="grid gap-3">
            {event.requirements.map((requirement) => (
              <article
                key={requirement.id}
                className="surface-card-muted rounded-[1.35rem] p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-lg font-semibold tracking-[-0.03em] text-stone-900">
                      {requirement.team.name}
                    </p>
                    <p className="mt-1 text-sm text-stone-600">{requirement.instructions}</p>
                  </div>
                  <Badge tone="warning">
                    {requirement.assignments.length}/{requirement.requiredCount}
                  </Badge>
                </div>

                <p className="mt-3 text-sm leading-7 text-stone-600">
                  {requirement.openSlots > 0
                    ? `${requirement.openSlots} slot(s) em aberto.`
                    : "Cobertura mínima atingida para esta equipe."}
                </p>

                {canManage ? (
                  <div className="surface-dashed mt-4 space-y-3 rounded-[1.2rem] p-4">
                    <details>
                      <summary className="action-link cursor-pointer text-sm">
                        Editar requisito
                      </summary>
                      <div className="mt-4">
                        <RequirementCrudForm
                          action={updateRequirementAction}
                          requirement={requirement}
                          returnTo={returnTo}
                          submitLabel="Salvar requisito"
                          eventId={event.id}
                          eventTitle={event.title}
                          teamOptions={teamOptions}
                        />
                      </div>
                    </details>

                    <form action={deleteRequirementAction}>
                      <input type="hidden" name="requirementId" value={requirement.id} />
                      <input type="hidden" name="eventTitle" value={event.title} />
                      <input type="hidden" name="redirectTo" value={returnTo} />
                      <button
                        type="submit"
                        className="text-sm font-semibold text-[var(--destructive)]"
                      >
                        Remover requisito
                      </button>
                    </form>
                  </div>
                ) : null}
              </article>
            ))}
          </div>

          {canManage ? (
            <div className="surface-dashed rounded-[1.4rem] p-4">
              <p className="action-link text-sm">Novo requisito</p>
              <div className="mt-4">
                <RequirementCrudForm
                  action={createRequirementAction}
                  returnTo={returnTo}
                  submitLabel="Criar requisito"
                  eventId={event.id}
                  eventTitle={event.title}
                  teamOptions={teamOptions}
                />
              </div>
            </div>
          ) : null}
        </div>

        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Users size={16} className="text-[var(--accent-strong)]" />
            <h3 className="text-lg font-semibold tracking-[-0.03em] text-stone-900">
              Escala atual
            </h3>
          </div>

          <div className="grid gap-3">
            {event.assignments.map((assignment) => (
              <article
                key={assignment.id}
                className="surface-card-muted rounded-[1.35rem] p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-lg font-semibold tracking-[-0.03em] text-stone-900">
                      {assignment.member.name}
                    </p>
                    <p className="mt-1 text-sm text-stone-600">
                      {assignment.roleLabel} · {assignment.team.name}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em]",
                      confirmationToneClassName[assignment.confirmation.status],
                    )}
                  >
                    {confirmationLabel[assignment.confirmation.status]}
                  </span>
                </div>

                <p className="mt-3 text-sm leading-7 text-stone-600">{assignment.notes}</p>

                <div className="mt-3 flex flex-wrap gap-2">
                  <Badge tone="neutral">{assignment.member.primaryTeam.name}</Badge>
                  {assignment.isOwnAssignment ? <Badge tone="accent">Minha escala</Badge> : null}
                </div>

                {canManage ? (
                  <div className="surface-dashed mt-4 space-y-3 rounded-[1.2rem] p-4">
                    <details>
                      <summary className="action-link cursor-pointer text-sm">
                        Editar alocação
                      </summary>
                      <div className="mt-4">
                        <AssignmentCrudForm
                          action={updateAssignmentAction}
                          assignment={assignment}
                          returnTo={returnTo}
                          submitLabel="Salvar alocação"
                          eventId={event.id}
                          eventTitle={event.title}
                          teamOptions={teamOptions}
                          memberOptions={memberOptions}
                        />
                      </div>
                    </details>

                    <form action={deleteAssignmentAction}>
                      <input type="hidden" name="assignmentId" value={assignment.id} />
                      <input type="hidden" name="eventTitle" value={event.title} />
                      <input type="hidden" name="redirectTo" value={returnTo} />
                      <button
                        type="submit"
                        className="text-sm font-semibold text-[var(--destructive)]"
                      >
                        Remover alocação
                      </button>
                    </form>
                  </div>
                ) : null}
              </article>
            ))}
          </div>

          {canManage ? (
            <div className="surface-dashed rounded-[1.4rem] p-4">
              <p className="action-link text-sm">Nova alocação</p>
              <div className="mt-4">
                <AssignmentCrudForm
                  action={createAssignmentAction}
                  returnTo={returnTo}
                  submitLabel="Criar alocação"
                  eventId={event.id}
                  eventTitle={event.title}
                  teamOptions={teamOptions}
                  memberOptions={memberOptions}
                />
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {canManage ? (
        <div className="mt-5 grid gap-4 xl:grid-cols-[1fr_auto]">
          <div className="surface-dashed rounded-[1.4rem] p-4">
            <details>
              <summary className="action-link cursor-pointer text-sm">Editar evento</summary>
              <div className="mt-4">
                <EventCrudForm
                  action={updateEventAction}
                  event={event}
                  returnTo={returnTo}
                  submitLabel="Salvar evento"
                />
              </div>
            </details>
          </div>

          <form action={deleteEventAction} className="self-start">
            <input type="hidden" name="eventId" value={event.id} />
            <input type="hidden" name="eventTitle" value={event.title} />
            <input type="hidden" name="redirectTo" value={returnTo} />
            <button
              type="submit"
              className="rounded-2xl border border-[rgba(212,24,61,0.16)] bg-[rgba(249,217,223,0.84)] px-4 py-3 text-sm font-semibold text-[var(--destructive)]"
            >
              Remover evento
            </button>
          </form>
        </div>
      ) : null}
    </>
  );
}

function FilterRow({
  label,
  options,
  activeValue,
  buildHref,
}: {
  label: string;
  options: Array<{ label: string; value: string }>;
  activeValue: string;
  buildHref: (value: string) => string;
}) {
  return (
    <div className="surface-card-strong overflow-x-auto p-4">
      <div className="flex min-w-max flex-wrap items-center gap-3">
        <p className="eyebrow text-[var(--muted-foreground)]">{label}</p>
        <div className="flex flex-wrap gap-2">
          {options.map((option) => {
            const isActive = option.value === activeValue;

            return (
              <Link
                key={`${label}-${option.value}`}
                href={buildHref(option.value)}
                className={cn(
                  "button-font rounded-full border px-3 py-2 text-sm transition-colors",
                  isActive
                    ? "border-[rgba(232,98,58,0.16)] bg-[rgba(248,221,212,0.68)] text-[var(--accent-strong)]"
                    : "border-[var(--line)] bg-white/75 text-stone-600 hover:text-stone-900",
                )}
              >
                {option.label}
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function EventsCalendarPanel({
  events,
  selectedEvent,
  status,
  query,
  quick,
}: {
  events: EventDirectoryEntry[];
  selectedEvent: EventDirectoryEntry | null;
  status?: string;
  query?: string;
  quick: EventsQuickFilter;
}) {
  if (!events.length) {
    return (
      <Panel variant="interactive" className="p-5">
        <p className="eyebrow text-[var(--accent)]">Calendário</p>
        <h2 className="mt-2 text-2xl font-semibold tracking-[-0.03em]">
          Nenhum evento neste recorte
        </h2>
        <p className="mt-3 text-sm leading-7 text-[var(--muted-foreground)]">
          Ajuste os filtros para voltar a enxergar dias com agenda publicada, planejada ou em
          resposta.
        </p>
      </Panel>
    );
  }

  const monthOptions = getCalendarMonthOptions(events);
  const activeMonthDate = getActiveCalendarMonth(events, selectedEvent);
  const activeMonthKey = getCalendarMonthKey(activeMonthDate);
  const activeMonthEvents = events.filter(
    (event) => getCalendarMonthKey(new Date(event.startsAt)) === activeMonthKey,
  );
  const selectedDayKey =
    selectedEvent && getCalendarMonthKey(new Date(selectedEvent.startsAt)) === activeMonthKey
      ? getCalendarDateKey(new Date(selectedEvent.startsAt))
      : getCalendarDateKey(new Date(activeMonthEvents[0]?.startsAt ?? events[0].startsAt));
  const calendarDays = buildCalendarGrid(activeMonthDate, activeMonthEvents, selectedDayKey);
  const selectedDayEvents =
    calendarDays.find((day) => day.key === selectedDayKey)?.events ??
    activeMonthEvents.filter((event) => getCalendarDateKey(new Date(event.startsAt)) === selectedDayKey);

  return (
    <Panel variant="interactive" className="p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="eyebrow text-[var(--accent)]">Calendário da agenda</p>
          <h2 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-[var(--foreground)]">
            {formatCalendarMonthLabel(activeMonthDate)}
          </h2>
          <p className="mt-3 text-sm leading-7 text-[var(--muted-foreground)]">
            {activeMonthEvents.length} evento(s) no mês. Toque no dia marcado para abrir o evento.
          </p>
        </div>
        <Badge tone="neutral">{selectedDayEvents.length} no dia selecionado</Badge>
      </div>

      {monthOptions.length > 1 ? (
        <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
          {monthOptions.map((monthOption) => {
            const isActive = monthOption.key === activeMonthKey;

            return (
              <Link
                key={monthOption.key}
                href={buildEventsHref({
                  status,
                  view: "agenda",
                  eventSlug: monthOption.firstEventSlug,
                  query,
                  quick,
                })}
                className={cn(
                  "button-font rounded-full border px-4 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "border-[var(--accent-border)] bg-[var(--tone-accent-bg)] text-[var(--accent-strong)]"
                    : "border-[var(--line)] bg-[var(--surface)] text-[var(--muted-foreground)] hover:text-[var(--foreground)]",
                )}
              >
                {monthOption.label}
              </Link>
            );
          })}
        </div>
      ) : null}

      <div className="mt-5 grid grid-cols-7 gap-2 text-center">
        {calendarWeekdayLabels.map((weekday) => (
          <div
            key={weekday}
            className="px-1 py-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--muted-foreground)]"
          >
            {weekday}
          </div>
        ))}

        {calendarDays.map((day) => {
          const dayContent = (
            <>
              <div className="flex items-start justify-between gap-2">
                <span className="text-sm font-semibold">{day.dayNumber}</span>
                {day.events.length ? (
                  <span className="rounded-full bg-[var(--tone-accent-bg)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--accent-strong)]">
                    {day.events.length}
                  </span>
                ) : null}
              </div>
              <div className="mt-3 flex flex-wrap gap-1">
                {day.events.slice(0, 3).map((event) => (
                  <span
                    key={`${day.key}-${event.id}`}
                    className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]"
                  />
                ))}
                {day.events.length > 3 ? (
                  <span className="text-[10px] font-semibold text-[var(--muted-foreground)]">
                    +{day.events.length - 3}
                  </span>
                ) : null}
              </div>
            </>
          );

          const className = cn(
            "min-h-[5.5rem] rounded-[1.25rem] border p-3 text-left transition-colors sm:min-h-[6.25rem]",
            day.isCurrentMonth
              ? "border-[var(--line)] bg-[var(--surface)] text-[var(--foreground)]"
              : "border-[var(--line)] bg-[var(--surface-muted)] text-[var(--muted-foreground)] opacity-70",
            day.isToday &&
              "border-[var(--accent-border)] shadow-[inset_0_0_0_1px_var(--accent-border)]",
            day.isSelected &&
              "border-[var(--accent-border)] bg-[var(--tone-accent-bg)] text-[var(--foreground)]",
            day.events.length > 0 &&
              !day.isSelected &&
              "hover:border-[var(--accent-border)] hover:bg-[var(--surface-strong)]",
          );

          if (day.primaryEventSlug) {
            return (
              <Link
                key={day.key}
                href={buildEventsHref({
                  status,
                  view: "agenda",
                  eventSlug: day.primaryEventSlug,
                  query,
                  quick,
                })}
                className={className}
              >
                {dayContent}
              </Link>
            );
          }

          return (
            <div key={day.key} className={className}>
              {dayContent}
            </div>
          );
        })}
      </div>

      {selectedDayEvents.length ? (
        <div className="surface-card-muted mt-5 rounded-[1.35rem] p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="eyebrow text-[var(--accent)]">Dia selecionado</p>
              <h3 className="mt-2 text-lg font-semibold tracking-[-0.03em] text-[var(--foreground)]">
                {formatCalendarDayLabel(selectedDayEvents[0].startsAt)}
              </h3>
            </div>
            <Badge tone="accent">{selectedDayEvents.length} evento(s)</Badge>
          </div>

          <div className="mt-4 space-y-3">
            {selectedDayEvents.map((event) => (
              <Link
                key={`selected-day-${event.id}`}
                href={buildEventsHref({
                  status,
                  view: "agenda",
                  eventSlug: event.slug,
                  query,
                  quick,
                })}
                className={cn(
                  "block rounded-[1.1rem] border px-4 py-3 transition-colors",
                  event.slug === selectedEvent?.slug
                    ? "border-[var(--accent-border)] bg-[var(--surface-strong)]"
                    : "border-[var(--line)] bg-[var(--surface)] hover:bg-[var(--surface-strong)]",
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[var(--foreground)]">{event.title}</p>
                    <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                      {event.timeLabel} · {event.location}
                    </p>
                  </div>
                  <ArrowUpRight size={16} className="text-[var(--accent)]" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      ) : null}
    </Panel>
  );
}

function getActiveCalendarMonth(
  events: EventDirectoryEntry[],
  selectedEvent: EventDirectoryEntry | null,
) {
  const referenceDate = selectedEvent
    ? new Date(selectedEvent.startsAt)
    : new Date(events[0]?.startsAt ?? Date.now());

  return new Date(referenceDate.getFullYear(), referenceDate.getMonth(), 1);
}

function getCalendarMonthOptions(events: EventDirectoryEntry[]) {
  const monthMap = new Map<
    string,
    { key: string; label: string; firstEventSlug: string; startsAt: string }
  >();

  const sortedEvents = [...events].sort(
    (left, right) => new Date(left.startsAt).getTime() - new Date(right.startsAt).getTime(),
  );

  sortedEvents.forEach((event) => {
    const monthDate = new Date(event.startsAt);
    const key = getCalendarMonthKey(monthDate);

    if (!monthMap.has(key)) {
      monthMap.set(key, {
        key,
        label: formatCalendarMonthShortLabel(monthDate),
        firstEventSlug: event.slug,
        startsAt: event.startsAt,
      });
    }
  });

  return Array.from(monthMap.values()).sort(
    (left, right) => new Date(left.startsAt).getTime() - new Date(right.startsAt).getTime(),
  );
}

function buildCalendarGrid(
  monthDate: Date,
  events: EventDirectoryEntry[],
  selectedDayKey: string,
) {
  const firstOfMonth = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1);
  const firstWeekday = (firstOfMonth.getDay() + 6) % 7;
  const gridStart = new Date(firstOfMonth);
  gridStart.setDate(firstOfMonth.getDate() - firstWeekday);
  const eventsByDay = new Map<string, EventDirectoryEntry[]>();
  const todayKey = getCalendarDateKey(new Date());

  events.forEach((event) => {
    const key = getCalendarDateKey(new Date(event.startsAt));
    const existing = eventsByDay.get(key);

    if (existing) {
      existing.push(event);
      existing.sort(
        (left, right) => new Date(left.startsAt).getTime() - new Date(right.startsAt).getTime(),
      );
      return;
    }

    eventsByDay.set(key, [event]);
  });

  return Array.from({ length: 42 }, (_, index) => {
    const currentDate = new Date(gridStart);
    currentDate.setDate(gridStart.getDate() + index);
    const key = getCalendarDateKey(currentDate);
    const dayEvents = eventsByDay.get(key) ?? [];

    return {
      key,
      dayNumber: currentDate.getDate(),
      isCurrentMonth: currentDate.getMonth() === monthDate.getMonth(),
      isToday: key === todayKey,
      isSelected: key === selectedDayKey,
      events: dayEvents,
      primaryEventSlug: dayEvents[0]?.slug,
    };
  });
}

function getCalendarMonthKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function getCalendarDateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate(),
  ).padStart(2, "0")}`;
}

function formatCalendarMonthLabel(date: Date) {
  return new Intl.DateTimeFormat("pt-BR", {
    month: "long",
    year: "numeric",
  }).format(date);
}

function formatCalendarMonthShortLabel(date: Date) {
  return new Intl.DateTimeFormat("pt-BR", {
    month: "short",
    year: "numeric",
  }).format(date);
}

function formatCalendarDayLabel(value: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    weekday: "long",
    day: "2-digit",
    month: "long",
  }).format(new Date(value));
}

function getSingleValue(value?: string | string[]) {
  return Array.isArray(value) ? value[0] : value;
}

function getEventsViewValue(
  value?: string | string[],
  canManage?: boolean,
): EventsMobileView {
  const normalized = getSingleValue(value);

  if (normalized === "radar") {
    return "radar";
  }

  if (normalized === "manage" && canManage) {
    return "manage";
  }

  return "agenda";
}

function buildEventsHref({
  status,
  view,
  eventSlug,
  query,
  quick,
}: {
  status?: string;
  view?: EventsMobileView;
  eventSlug?: string;
  query?: string;
  quick?: EventsQuickFilter;
}) {
  const searchParams = new URLSearchParams();

  if (status && status !== "all") {
    searchParams.set("status", status);
  }

  if (view && view !== "agenda") {
    searchParams.set("view", view);
  }

  if (eventSlug) {
    searchParams.set("event", eventSlug);
  }

  if (query) {
    searchParams.set("q", query);
  }

  if (quick && quick !== "all") {
    searchParams.set("quick", quick);
  }

  const search = searchParams.toString();
  return search ? `/workspace/eventos?${search}` : "/workspace/eventos";
}

function EventsSectionSwitchRow({
  activeView,
  canManage,
  buildHref,
}: {
  activeView: EventsMobileView;
  canManage: boolean;
  buildHref: (view: EventsMobileView) => string;
}) {
  const options: Array<{ label: string; value: EventsMobileView }> = [
    { label: "Agenda", value: "agenda" },
    { label: "Radar", value: "radar" },
  ];

  if (canManage) {
    options.push({ label: "Gestão", value: "manage" });
  }

  return (
    <div className="surface-card-strong overflow-x-auto p-2">
      <div className="flex min-w-max gap-2">
      {options.map((option) => {
          const isActive = option.value === activeView;

          return (
            <Link
              key={option.value}
              href={buildHref(option.value)}
              className={cn(
                "button-font rounded-full px-4 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "bg-[var(--accent)] text-white shadow-[var(--shadow-sm)]"
                  : "bg-white/82 text-stone-700",
              )}
            >
              {option.label}
            </Link>
          );
        })}
      </div>
    </div>
  );
}

function SearchToolsRow({
  action,
  searchName,
  searchPlaceholder,
  defaultValue,
  hiddenFields,
}: {
  action: string;
  searchName: string;
  searchPlaceholder: string;
  defaultValue: string;
  hiddenFields: Array<{ name: string; value: string }>;
}) {
  return (
    <form action={action} className="surface-card-strong p-4">
      {hiddenFields.map((field) => (
        <input key={`${field.name}-${field.value}`} type="hidden" name={field.name} value={field.value} />
      ))}
      <div className="flex items-center gap-3">
        <div className="relative flex-1">
          <Search
            size={16}
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)]"
          />
          <Input
            name={searchName}
            defaultValue={defaultValue}
            placeholder={searchPlaceholder}
            className="pl-11"
          />
        </div>
        <Button type="submit" variant="secondary" size="sm">
          Buscar
        </Button>
      </div>
    </form>
  );
}

function QuickFilterRow({
  label,
  activeValue,
  options,
  buildHref,
}: {
  label: string;
  activeValue: EventsQuickFilter;
  options: Array<{ label: string; value: EventsQuickFilter }>;
  buildHref: (value: EventsQuickFilter) => string;
}) {
  return (
    <div className="surface-card-strong overflow-x-auto p-3">
      <p className="eyebrow px-1 text-[var(--muted-foreground)]">{label}</p>
      <div className="mt-3 flex min-w-max gap-2">
        {options.map((option) => {
          const isActive = option.value === activeValue;

          return (
            <Link
              key={`${label}-${option.value}`}
              href={buildHref(option.value)}
              className={cn(
                "button-font rounded-full px-4 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "bg-[var(--accent)] text-white shadow-[var(--shadow-sm)]"
                  : "bg-white/82 text-stone-700",
              )}
            >
              {option.label}
            </Link>
          );
        })}
      </div>
    </div>
  );
}

function SavedViewsRow({
  label,
  options,
}: {
  label: string;
  options: Array<{ label: string; href: string }>;
}) {
  return (
    <div className="surface-card-strong overflow-x-auto p-3">
      <p className="eyebrow px-1 text-[var(--muted-foreground)]">{label}</p>
      <div className="mt-3 flex min-w-max gap-2">
        {options.map((option) => (
          <Link
            key={`${label}-${option.href}-${option.label}`}
            href={option.href}
            className="button-font rounded-full border border-[var(--line)] bg-white/82 px-4 py-2 text-sm font-medium text-stone-700 transition-colors hover:bg-white"
          >
            {option.label}
          </Link>
        ))}
      </div>
    </div>
  );
}

function BulkCoordinationPanel({
  reminderEvents,
  digestEvents,
  redirectTo,
}: {
  reminderEvents: EventDirectoryEntry[];
  digestEvents: EventDirectoryEntry[];
  redirectTo: string;
}) {
  return (
    <Panel variant="interactive" className="p-5">
      <p className="eyebrow text-[var(--accent)]">Ações em lote</p>
      <h2 className="mt-2 text-2xl font-semibold tracking-[-0.03em]">
        Coordenação do recorte atual
      </h2>
      <p className="mt-3 text-sm leading-7 text-stone-600">
        Dispare lembretes e digests sobre o conjunto filtrado sem abrir cada evento
        separadamente.
      </p>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <SummaryTile
          label="Com pendências"
          value={`${reminderEvents.length}`}
          description="Eventos aptos para lembretes."
        />
        <SummaryTile
          label="Em atenção"
          value={`${digestEvents.length}`}
          description="Eventos aptos para digest."
        />
      </div>

      <div className="mt-5 flex flex-wrap gap-3">
        <form action={queueBulkEventRemindersAction}>
          {reminderEvents.map((event) => (
            <input key={`reminder-${event.id}`} type="hidden" name="eventIds" value={event.id} />
          ))}
          <input type="hidden" name="redirectTo" value={redirectTo} />
          <Button type="submit" size="sm" variant="secondary" disabled={!reminderEvents.length}>
            Enfileirar lembretes
          </Button>
        </form>

        <form action={queueBulkCoordinatorDigestAction}>
          {digestEvents.map((event) => (
            <input key={`digest-${event.id}`} type="hidden" name="eventIds" value={event.id} />
          ))}
          <input type="hidden" name="redirectTo" value={redirectTo} />
          <Button type="submit" size="sm" disabled={!digestEvents.length}>
            Gerar digests
          </Button>
        </form>
      </div>
    </Panel>
  );
}

function MobileEventFocusPanel({
  event,
  radarHref,
}: {
  event: EventDirectoryEntry | null;
  radarHref: string;
}) {
  if (!event) {
    return (
      <Panel variant="elevated" className="p-5">
        <p className="eyebrow text-[var(--accent)]">Agenda em foco</p>
        <h2 className="mt-2 text-2xl font-semibold tracking-[-0.03em]">
          Sem evento neste recorte
        </h2>
      </Panel>
    );
  }

  return (
    <Panel variant="elevated" className="p-5">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="neutral">{event.statusLabel}</Badge>
        <Badge tone={event.coverageTone === "healthy" ? "success" : "warning"}>
          {event.openSlots} gap(s)
        </Badge>
        {event.ownAssignments.length ? <Badge tone="accent">Estou escalado</Badge> : null}
      </div>

      <h2 className="mt-4 text-3xl font-semibold tracking-[-0.04em] text-stone-900">
        {event.title}
      </h2>

      <p className="mt-3 text-sm leading-7 text-stone-600">{event.operationFocus}</p>

      <div className="mt-5 grid gap-3">
        <InfoRow icon={CalendarDays} label={event.dateLabel} helper={event.timeLabel} />
        <InfoRow icon={MapPin} label={event.location} helper={event.eventType} />
        <InfoRow
          icon={Clock3}
          label={`${event.pendingConfirmations} pendência(s)`}
          helper={`${event.filledSlots}/${event.requiredSlots || 0} slots preenchidos`}
        />
      </div>

      {event.highlights.length ? (
        <div className="surface-card-muted mt-5 rounded-[1.35rem] p-4 text-sm leading-7 text-stone-600">
          {event.highlights[0]}
        </div>
      ) : null}

      <div className="mt-5 flex flex-wrap gap-3">
        <Button asChild href={`/workspace/operacao?event=${event.slug}`} size="sm">
          Abrir hub operacional
        </Button>
        <Button
          asChild
          href={radarHref}
          variant="secondary"
          size="sm"
        >
          Ver no radar
        </Button>
        {event.ownAssignments.some((assignment) => assignment.confirmation.status === "pending") ? (
          <Button asChild href={`/workspace/operacao?event=${event.slug}`} variant="outline" size="sm">
            Responder agora
          </Button>
        ) : null}
      </div>
    </Panel>
  );
}

function MobileEventListItem({
  event,
  href,
  active,
}: {
  event: EventDirectoryEntry;
  href: string;
  active: boolean;
}) {
  return (
    <article
      className={cn(
        "rounded-[1.45rem] border p-4 transition-colors",
        active
          ? "border-[rgba(232,98,58,0.16)] bg-[rgba(248,221,212,0.54)]"
          : "border-[var(--line)] bg-white/84",
      )}
    >
      <Link href={href} className="block">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-stone-900">{event.title}</h3>
            <p className="mt-1 text-sm text-stone-600">
              {event.dateLabel} · {event.timeLabel}
            </p>
          </div>
          <ArrowUpRight
            size={16}
            className={active ? "text-[var(--accent)]" : "text-stone-400"}
          />
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          <Badge tone="neutral">{event.statusLabel}</Badge>
          <Badge tone={event.coverageTone === "healthy" ? "success" : "warning"}>
            {event.openSlots} gap(s)
          </Badge>
          <Badge tone="info">{event.pendingConfirmations} pend.</Badge>
        </div>

        <p className="mt-3 text-sm leading-7 text-stone-600">{event.location}</p>
      </Link>

      <div className="mt-3 flex flex-wrap gap-2">
        <a
          href={`/workspace/operacao?event=${event.slug}`}
          className="rounded-full border border-[var(--line)] bg-white px-3 py-1.5 text-xs font-semibold text-stone-700"
        >
          Abrir hub
        </a>
        {event.ownAssignments.some((assignment) => assignment.confirmation.status === "pending") ? (
          <a
            href={`/workspace/operacao?event=${event.slug}`}
            className="rounded-full border border-[rgba(232,98,58,0.18)] bg-[rgba(248,221,212,0.64)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-strong)]"
          >
            Responder
          </a>
        ) : null}
      </div>
    </article>
  );
}

function MobileEventRadarCard({
  event,
  href,
}: {
  event: EventDirectoryEntry;
  href: string;
}) {
  return (
    <Link href={href} className="block surface-card-muted rounded-[1.35rem] p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-stone-900">{event.title}</p>
          <p className="mt-1 text-sm text-stone-600">{event.dateLabel}</p>
        </div>
        <Badge tone={event.coverageTone === "critical" ? "destructive" : "warning"}>
          {event.statusLabel}
        </Badge>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2 text-sm text-stone-600">
        <div className="rounded-2xl bg-white/84 px-3 py-2">
          <span className="font-semibold text-stone-900">{event.openSlots}</span> gaps
        </div>
        <div className="rounded-2xl bg-white/84 px-3 py-2">
          <span className="font-semibold text-stone-900">
            {event.pendingConfirmations}
          </span>{" "}
          pend.
        </div>
        <div className="rounded-2xl bg-white/84 px-3 py-2">
          <span className="font-semibold text-stone-900">
            {event.declinedAssignments}
          </span>{" "}
          recusas
        </div>
      </div>
      <p className="mt-3 text-sm leading-7 text-stone-600">{event.highlights[0]}</p>
    </Link>
  );
}

function SummaryTile({
  label,
  value,
  description,
}: {
  label: string;
  value: string;
  description: string;
}) {
  return (
    <div className="surface-card-muted rounded-[1.25rem] p-4">
      <p className="eyebrow metric-kicker">{label}</p>
      <p className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-stone-900">
        {value}
      </p>
      <p className="mt-2 text-sm leading-7 text-stone-600">{description}</p>
    </div>
  );
}

function InfoRow({
  icon: Icon,
  label,
  helper,
}: {
  icon: typeof CalendarDays;
  label: string;
  helper: string;
}) {
  return (
    <div className="surface-card-muted rounded-[1.25rem] p-4">
      <div className="flex items-center gap-2">
        <Icon size={15} className="text-[var(--accent)]" />
        <p className="text-sm font-semibold text-stone-900">{label}</p>
      </div>
      <p className="mt-2 text-sm text-stone-600">{helper}</p>
    </div>
  );
}
