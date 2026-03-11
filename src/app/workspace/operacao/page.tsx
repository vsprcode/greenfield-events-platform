import Link from "next/link";
import { CheckCheck, ClipboardList, ExternalLink, Music4, NotebookText } from "lucide-react";
import { hasPermission } from "@/modules/auth/model/permissions";
import { requirePermission } from "@/modules/auth/server/session";
import {
  ChecklistItemForm,
  EventAssetForm,
} from "@/modules/events/components/crud-forms";
import { getOperationsWorkspaceSnapshot } from "@/modules/events/lib/event-insights";
import {
  eventFeedbackMessages,
  isEventFeedbackCode,
} from "@/modules/events/model/feedback";
import {
  createChecklistItemAction,
  createEventAssetAction,
  deleteChecklistItemAction,
  deleteEventAssetAction,
  queueCoordinatorDigestAction,
  queueEventRemindersAction,
  respondAssignmentAction,
  updateChecklistItemAction,
} from "@/modules/events/server/actions";
import { PageIntro } from "@/shared/components/page-intro";
import { Badge } from "@/shared/components/ui/badge";
import { Panel } from "@/shared/components/ui/panel";
import { cn } from "@/shared/lib/cn";

interface OperationsPageProps {
  searchParams?: Promise<{
    event?: string | string[];
    feedback?: string | string[];
  }>;
}

const assetIcon = {
  link: ExternalLink,
  document: NotebookText,
  lyric: Music4,
  reference: ClipboardList,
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

export default async function WorkspaceOperationsPage({
  searchParams,
}: OperationsPageProps) {
  const session = await requirePermission("operations.view");
  const params = searchParams ? await searchParams : undefined;
  const eventSlug = getSingleValue(params?.event);
  const feedback = getSingleValue(params?.feedback);
  const canManage = hasPermission(session.user.role, "operations.manage");
  const snapshot = await getOperationsWorkspaceSnapshot(eventSlug, session.user.id, canManage);
  const feedbackMessage =
    feedback && isEventFeedbackCode(feedback) ? eventFeedbackMessages[feedback] : null;
  const selectedEvent = snapshot.selectedEvent;
  const returnTo = buildOperationsHref(selectedEvent?.slug);

  return (
    <div className="space-y-6">
      <PageIntro
        eyebrow="Operação"
        title="Hub do evento em uma única leitura"
        description="A Sprint 4 concentra confirmação, materiais e checklist operacional por evento, sem espalhar a execução por telas paralelas."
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

      <section className="surface-card-strong p-5">
        <p className="eyebrow text-[var(--accent)]">Evento ativo</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {snapshot.eventOptions.map((event) => (
            <Link
              key={event.slug}
              href={buildOperationsHref(event.slug)}
              className={cn(
                "button-font rounded-full border px-3 py-2 text-sm transition-colors",
                event.slug === selectedEvent?.slug
                  ? "border-[rgba(232,98,58,0.16)] bg-[rgba(248,221,212,0.68)] text-[var(--accent-strong)]"
                  : "border-[var(--line)] bg-white/80 text-stone-600 hover:text-stone-900",
              )}
            >
              {event.label} · {event.statusLabel}
            </Link>
          ))}
        </div>
      </section>

      {selectedEvent ? (
        <>
          <section className="grid gap-4 xl:grid-cols-4">
            <MetricCard
              label="Evento"
              value={selectedEvent.statusLabel}
              description={selectedEvent.dateLabel}
            />
            <MetricCard
              label="Cobertura"
              value={`${selectedEvent.filledSlots}/${selectedEvent.requiredSlots || 0}`}
              description="Pessoas já lançadas na escala."
            />
            <MetricCard
              label="Confirmações"
              value={`${selectedEvent.pendingConfirmations}`}
              description="Respostas ainda pendentes."
            />
            <MetricCard
              label="Checklist"
              value={`${selectedEvent.checklistItems.filter((item) => item.done).length}/${selectedEvent.checklistItems.length}`}
              description="Itens concluídos no evento."
            />
          </section>

          <section className="grid gap-4 lg:grid-cols-[1.05fr_0.95fr]">
            <Panel variant="interactive" className="p-5">
              <p className="eyebrow text-[var(--accent)]">Pacote operacional</p>
              <h2 className="mt-2 text-2xl font-semibold tracking-[-0.03em]">
                {selectedEvent.title}
              </h2>
              <p className="mt-3 text-sm leading-7 text-stone-600">
                {selectedEvent.operationFocus}
              </p>
              <div className="surface-card-muted mt-4 rounded-[1.35rem] p-4 text-sm leading-7 text-stone-700">
                {selectedEvent.notes}
              </div>
              {canManage ? (
                <div className="mt-4 flex flex-wrap gap-3">
                  <form action={queueEventRemindersAction}>
                    <input type="hidden" name="eventId" value={selectedEvent.id} />
                    <input type="hidden" name="eventTitle" value={selectedEvent.title} />
                    <input type="hidden" name="redirectTo" value={returnTo} />
                    <button
                      type="submit"
                      className="rounded-2xl border border-[var(--line)] bg-white/80 px-4 py-3 text-sm font-semibold text-stone-900"
                    >
                      Enfileirar lembretes
                    </button>
                  </form>
                  <form action={queueCoordinatorDigestAction}>
                    <input type="hidden" name="eventId" value={selectedEvent.id} />
                    <input type="hidden" name="eventTitle" value={selectedEvent.title} />
                    <input type="hidden" name="redirectTo" value={returnTo} />
                    <button
                      type="submit"
                      className="rounded-2xl border border-[rgba(232,98,58,0.2)] bg-[rgba(248,221,212,0.6)] px-4 py-3 text-sm font-semibold text-[var(--accent-strong)]"
                    >
                      Gerar digest da coordenacao
                    </button>
                  </form>
                </div>
              ) : null}
            </Panel>

            <Panel variant="elevated" className="p-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="eyebrow text-[var(--accent)]">Minha resposta</p>
                  <h2 className="mt-2 text-2xl font-semibold tracking-[-0.03em]">
                    {snapshot.ownPendingAssignments.length
                      ? `${snapshot.ownPendingAssignments.length} pendência(s)`
                      : "Sem pendências neste evento"}
                  </h2>
                </div>
                <CheckCheck size={18} className="text-[var(--accent-strong)]" />
              </div>

              <div className="mt-4 space-y-3">
                {snapshot.ownPendingAssignments.length ? (
                  snapshot.ownPendingAssignments.map((assignment) => (
                    <article
                      key={assignment.id}
                      className="surface-card-muted rounded-[1.3rem] p-4"
                    >
                      <p className="text-sm font-semibold text-stone-900">
                        {assignment.roleLabel} · {assignment.team.name}
                      </p>
                      <p className="mt-2 text-sm leading-7 text-stone-600">{assignment.notes}</p>
                      <div className="mt-4 flex flex-wrap gap-3">
                        <form action={respondAssignmentAction}>
                          <input type="hidden" name="assignmentId" value={assignment.id} />
                          <input type="hidden" name="status" value="confirmed" />
                          <input type="hidden" name="redirectTo" value={returnTo} />
                          <button
                            type="submit"
                            className="rounded-2xl border border-[rgba(34,128,90,0.18)] bg-[rgba(220,243,234,0.86)] px-4 py-3 text-sm font-semibold text-[var(--success)]"
                          >
                            Confirmar presença
                          </button>
                        </form>
                        <form action={respondAssignmentAction}>
                          <input type="hidden" name="assignmentId" value={assignment.id} />
                          <input type="hidden" name="status" value="declined" />
                          <input type="hidden" name="redirectTo" value={returnTo} />
                          <button
                            type="submit"
                            className="rounded-2xl border border-[rgba(212,24,61,0.16)] bg-[rgba(249,217,223,0.84)] px-4 py-3 text-sm font-semibold text-[var(--destructive)]"
                          >
                            Não consigo ir
                          </button>
                        </form>
                      </div>
                    </article>
                  ))
                ) : (
                  <div className="surface-card-muted rounded-[1.35rem] px-4 py-4 text-sm leading-7 text-stone-600">
                    Não há resposta pendente para sua conta neste evento selecionado.
                  </div>
                )}
              </div>
            </Panel>
          </section>

          <section className="grid gap-5 xl:grid-cols-[0.95fr_1.05fr]">
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <NotebookText size={16} className="text-[var(--accent-strong)]" />
                <h2 className="text-xl font-semibold tracking-[-0.03em] text-stone-900">
                  Materiais e referências
                </h2>
              </div>

              {selectedEvent.assets.map((asset) => {
                const Icon = assetIcon[asset.kind];

                return (
                  <article
                    key={asset.id}
                    className="surface-card-muted rounded-[1.35rem] p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div className="rounded-full bg-[rgba(248,221,212,0.74)] p-2">
                          <Icon size={16} className="text-[var(--accent)]" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-stone-900">{asset.label}</p>
                          <p className="mt-1 text-sm text-stone-600 capitalize">
                            {asset.kind} · {asset.audience}
                          </p>
                        </div>
                      </div>

                      <a
                        href={asset.url}
                        target="_blank"
                        rel="noreferrer"
                        className="action-link text-sm"
                      >
                        Abrir
                      </a>
                    </div>

                    {canManage ? (
                      <form action={deleteEventAssetAction} className="mt-4">
                        <input type="hidden" name="assetId" value={asset.id} />
                        <input type="hidden" name="eventTitle" value={selectedEvent.title} />
                        <input type="hidden" name="redirectTo" value={returnTo} />
                        <button type="submit" className="text-sm font-semibold text-[var(--destructive)]">
                          Remover material
                        </button>
                      </form>
                    ) : null}
                  </article>
                );
              })}

              {canManage ? (
                <div className="surface-dashed rounded-[1.4rem] p-4">
                  <p className="action-link text-sm">
                    Novo material
                  </p>
                  <div className="mt-4">
                    <EventAssetForm
                      action={createEventAssetAction}
                      returnTo={returnTo}
                      eventId={selectedEvent.id}
                      eventTitle={selectedEvent.title}
                    />
                  </div>
                </div>
              ) : null}
            </div>

            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <ClipboardList size={16} className="text-[var(--accent-strong)]" />
                <h2 className="text-xl font-semibold tracking-[-0.03em] text-stone-900">
                  Checklist operacional
                </h2>
              </div>

              {selectedEvent.checklistItems.map((item) => (
                <article
                  key={item.id}
                  className="surface-card-muted rounded-[1.35rem] p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="eyebrow text-[var(--accent)]">{item.section}</p>
                      <p className="mt-2 text-sm font-semibold text-stone-900">{item.label}</p>
                      <p className="mt-2 text-sm text-stone-600">
                        {item.ownerTeam ? `Responsável: ${item.ownerTeam.name}` : "Sem equipe fixa"}
                      </p>
                    </div>
                    <Badge tone={item.done ? "success" : "neutral"}>
                      {item.done ? "Concluído" : "Aberto"}
                    </Badge>
                  </div>

                  {canManage ? (
                    <div className="mt-4 flex flex-wrap gap-3">
                      <form action={updateChecklistItemAction}>
                        <input type="hidden" name="checklistId" value={item.id} />
                        <input type="hidden" name="done" value={item.done ? "false" : "true"} />
                        <input type="hidden" name="redirectTo" value={returnTo} />
                        <button
                          type="submit"
                          className="action-link text-sm"
                        >
                          {item.done ? "Reabrir item" : "Marcar como concluído"}
                        </button>
                      </form>

                      <form action={deleteChecklistItemAction}>
                        <input type="hidden" name="checklistId" value={item.id} />
                        <input type="hidden" name="eventTitle" value={selectedEvent.title} />
                        <input type="hidden" name="redirectTo" value={returnTo} />
                        <button type="submit" className="text-sm font-semibold text-[var(--destructive)]">
                          Remover item
                        </button>
                      </form>
                    </div>
                  ) : null}
                </article>
              ))}

              {canManage ? (
                <div className="surface-dashed rounded-[1.4rem] p-4">
                  <p className="action-link text-sm">
                    Novo item de checklist
                  </p>
                  <div className="mt-4">
                    <ChecklistItemForm
                      action={createChecklistItemAction}
                      returnTo={returnTo}
                      eventId={selectedEvent.id}
                      eventTitle={selectedEvent.title}
                      teamOptions={selectedEvent.requirements.map((requirement) => ({
                        id: requirement.team.id,
                        slug: requirement.team.slug,
                        name: requirement.team.name,
                      }))}
                    />
                  </div>
                </div>
              ) : null}
            </div>
          </section>

          <section className="space-y-4">
            <div className="flex items-center gap-2">
              <CheckCheck size={16} className="text-[var(--accent-strong)]" />
              <h2 className="text-xl font-semibold tracking-[-0.03em] text-stone-900">
                Escala com confirmação
              </h2>
            </div>

            <div className="grid gap-3 lg:grid-cols-2">
              {selectedEvent.assignments.map((assignment) => (
                <article
                  key={assignment.id}
                  className="surface-card-muted rounded-[1.35rem] p-4"
                >
                  <div className="flex items-start justify-between gap-3">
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
                  {assignment.confirmation.responseNote ? (
                    <div className="surface-card-muted mt-3 rounded-2xl px-4 py-3 text-sm text-stone-700">
                      {assignment.confirmation.responseNote}
                    </div>
                  ) : null}
                </article>
              ))}
            </div>
          </section>
        </>
      ) : (
        <Panel variant="outlined" className="p-5">
          Nenhum evento disponível na base oficial.
        </Panel>
      )}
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

function getSingleValue(value?: string | string[]) {
  return Array.isArray(value) ? value[0] : value;
}

function buildOperationsHref(eventSlug?: string) {
  const searchParams = new URLSearchParams();

  if (eventSlug) {
    searchParams.set("event", eventSlug);
  }

  const search = searchParams.toString();
  return search ? `/workspace/operacao?${search}` : "/workspace/operacao";
}
