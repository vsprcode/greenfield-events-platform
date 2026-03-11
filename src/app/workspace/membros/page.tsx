import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowUpRight,
  CircleAlert,
  Mail,
  Phone,
  Search,
  ShieldCheck,
  Users,
} from "lucide-react";
import { hasPermission } from "@/modules/auth/model/permissions";
import { requirePermission } from "@/modules/auth/server/session";
import { MemberCard } from "@/modules/members/components/member-card";
import { MemberCrudForm } from "@/modules/members/components/member-crud-form";
import { TeamCrudForm } from "@/modules/members/components/team-crud-form";
import { TeamHealthCard } from "@/modules/members/components/team-health-card";
import {
  getMemberSnapshot,
  getMemberStatusOptions,
  getReadinessOptions,
  getTeamFilterOptions,
} from "@/modules/members/lib/member-insights";
import {
  filterMembersForView,
  getMembersQuickValue,
  hasMembersRouteState,
  type MembersQuickFilter,
} from "@/modules/members/lib/member-query";
import {
  isPeopleFeedbackCode,
  peopleFeedbackMessages,
} from "@/modules/members/model/feedback";
import {
  createMemberAction,
  createTeamAction,
  deleteMemberAction,
  queueBulkMemberFollowupsAction,
  requestRosterExportAction,
  updateMemberAction,
} from "@/modules/members/server/actions";
import { getModuleDefaultHref, listSavedModuleViews } from "@/modules/productivity/server/user-preferences";
import { PageIntro } from "@/shared/components/page-intro";
import { ProductivityPresetPanel } from "@/shared/components/productivity-preset-panel";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Panel } from "@/shared/components/ui/panel";
import { cn } from "@/shared/lib/cn";

interface MembersPageProps {
  searchParams?: Promise<{
    team?: string | string[];
    status?: string | string[];
    readiness?: string | string[];
    view?: string | string[];
    member?: string | string[];
    q?: string | string[];
    quick?: string | string[];
    feedback?: string | string[];
  }>;
}

type MembersMobileView = "overview" | "roster" | "teams";

export default async function WorkspaceMembersPage({
  searchParams,
}: MembersPageProps) {
  const session = await requirePermission("members.view");
  const params = searchParams ? await searchParams : undefined;
  const team = getSingleValue(params?.team);
  const status = getSingleValue(params?.status);
  const readiness = getSingleValue(params?.readiness);
  const view = getViewValue(params?.view);
  const memberId = getSingleValue(params?.member);
  const query = getSingleValue(params?.q)?.trim() ?? "";
  const quick = getMembersQuickValue(params?.quick);
  const feedback = getSingleValue(params?.feedback);

  if (!feedback && !hasMembersRouteState(params)) {
    const defaultHref = await getModuleDefaultHref(
      session.user.id,
      session.organization.id,
      "members",
    );

    if (defaultHref && defaultHref !== "/workspace/membros") {
      redirect(defaultHref);
    }
  }

  const snapshot = await getMemberSnapshot(
    { teamSlug: team, status, readiness },
    session.user.id,
  );
  const savedViews = await listSavedModuleViews(
    session.user.id,
    session.organization.id,
    "members",
  );
  const teamFilterOptions = await getTeamFilterOptions();
  const canManage = hasPermission(session.user.role, "members.manage");
  const teamOptions = snapshot.teamDirectory.map((teamEntry) => ({
    id: teamEntry.id,
    slug: teamEntry.slug,
    name: teamEntry.name,
  }));
  const rosterMembers = filterMembersForView(snapshot.members, {
    query,
    quick,
    sessionUserId: session.user.id,
  });
  const selectedMember =
    view === "roster"
      ? rosterMembers.find((member) => member.id === memberId) ??
        (quick === "mine"
          ? rosterMembers.find((member) => member.linkedUserId === session.user.id)
          : undefined) ??
        rosterMembers[0] ??
        (!query && quick === "all" ? snapshot.ownProfile : null) ??
        null
      : null;
  const returnTo = buildMembersHref({
    team,
    status,
    readiness,
    view,
    memberId,
    query,
    quick,
  });
  const feedbackMessage =
    feedback && isPeopleFeedbackCode(feedback)
      ? peopleFeedbackMessages[feedback]
      : null;
  const currentModuleHref = buildMembersHref({
    team,
    status,
    readiness,
    view,
    memberId,
    query,
    quick,
  });
  const orderedTeams = [...snapshot.teamDirectory].sort((left, right) => {
    const leftIsSelected = left.slug === team;
    const rightIsSelected = right.slug === team;

    if (leftIsSelected !== rightIsSelected) {
      return leftIsSelected ? -1 : 1;
    }

    if (left.openSlots !== right.openSlots) {
      return right.openSlots - left.openSlots;
    }

    return left.name.localeCompare(right.name, "pt-BR");
  });

  return (
    <div className="space-y-6">
      <PageIntro
        eyebrow="Membros"
        title="Base humana da operação"
        description="O catálogo humano sustenta o produto já entregue: membros, equipes, competências, prontidão e sinais de cobertura que alimentam eventos, escala e operação."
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
        <SectionSwitchRow
          activeView={view}
          buildHref={(nextView) =>
            buildMembersHref({
              team,
              status,
              readiness,
              view: nextView,
              query,
              quick,
            })
          }
        />
      </section>

      <section
        className={cn(
          "grid gap-4 xl:grid-cols-4",
          view !== "overview" && "hidden xl:grid",
        )}
      >
        <SummaryCard
          label="Roster ativo"
          value={`${snapshot.activeRosterCount}`}
          description="Membros prontos para sustentar a agenda operacional atual."
        />
        <SummaryCard
          label="Multi-equipe"
          value={`${snapshot.multiTeamCount}`}
          description="Perfis que aliviam gargalos, mas exigem cuidado com sobrecarga."
        />
        <SummaryCard
          label="Confirmação média"
          value={`${snapshot.averageConfirmationRate}%`}
          description="Indicador já usado para leitura de escala e risco de resposta."
        />
        <SummaryCard
          label="Gaps abertos"
          value={`${snapshot.openSlots}`}
          description="Posições que ainda faltam para o catálogo atingir a meta de capacidade."
        />
      </section>

      <section
        className={cn(
          "grid gap-4 lg:grid-cols-2",
          view !== "overview" && "hidden xl:grid",
        )}
      >
        {snapshot.ownProfile ? (
          <Panel variant="elevated" className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="eyebrow text-[var(--accent)]">Minha leitura</p>
                <h2 className="mt-2 text-2xl font-semibold tracking-[-0.03em]">
                  {snapshot.ownProfile.name}
                </h2>
              </div>
              <Badge tone="sage">{snapshot.ownProfile.primaryTeam.name}</Badge>
            </div>
            <p className="mt-4 text-sm leading-7 text-stone-600">
              {snapshot.ownProfile.note}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {snapshot.ownProfile.skills.map((skill) => (
                <Badge key={`${snapshot.ownProfile?.id}-${skill}`} tone="neutral">
                  {skill}
                </Badge>
              ))}
            </div>
            <div className="surface-card-muted mt-4 rounded-[1.4rem] p-4 text-sm text-stone-700">
              <p className="font-semibold text-stone-900">Próxima janela disponível</p>
              <p className="mt-2">{snapshot.ownProfile.nextAvailabilityLabel}</p>
            </div>
          </Panel>
        ) : null}

        {canManage ? (
          <Panel variant="elevated" className="p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="eyebrow text-[var(--accent)]">Command Center</p>
                <h2 className="mt-2 text-2xl font-semibold tracking-[-0.03em]">
                  Prioridades do catálogo
                </h2>
              </div>
              <ShieldCheck size={18} className="text-[var(--accent-strong)]" />
            </div>
            <div className="mt-4 space-y-3">
              {snapshot.alerts.map((alert) => (
                <div
                  key={alert.id}
                  className="surface-card-muted rounded-[1.35rem] px-4 py-3"
                >
                  <p className="text-sm font-semibold text-stone-900">{alert.title}</p>
                  <p className="mt-2 text-sm leading-7 text-stone-600">
                    {alert.description}
                  </p>
                </div>
              ))}
            </div>
          </Panel>
        ) : null}
      </section>

      {canManage ? (
        <>
          <section className="space-y-3 xl:hidden">
            {view === "roster" ? (
              <details className="surface-card-strong p-5">
                <summary className="cursor-pointer list-none">
                  <p className="eyebrow text-[var(--accent)]">Novo membro</p>
                  <h2 className="mt-2 text-2xl font-semibold tracking-[-0.03em]">
                    Cadastro operacional
                  </h2>
                  <p className="mt-3 text-sm leading-7 text-stone-600">
                    Abra para cadastrar um novo perfil sem ocupar a leitura principal.
                  </p>
                </summary>
                <div className="mt-5">
                  <MemberCrudForm
                    action={createMemberAction}
                    returnTo={returnTo}
                    submitLabel="Criar membro"
                    teamOptions={teamOptions}
                  />
                </div>
              </details>
            ) : null}

            {view === "teams" ? (
              <details className="surface-card-strong p-5">
                <summary className="cursor-pointer list-none">
                  <p className="eyebrow text-[var(--accent)]">Nova equipe</p>
                  <h2 className="mt-2 text-2xl font-semibold tracking-[-0.03em]">
                    Estrutura do catálogo
                  </h2>
                  <p className="mt-3 text-sm leading-7 text-stone-600">
                    Abra para criar uma nova equipe sem misturar criação com consulta.
                  </p>
                </summary>
                <div className="mt-5">
                  <TeamCrudForm
                    action={createTeamAction}
                    returnTo={returnTo}
                    submitLabel="Criar equipe"
                  />
                </div>
              </details>
            ) : null}
          </section>

          <section className="hidden gap-4 xl:grid xl:grid-cols-2">
            <Panel variant="interactive" className="p-5">
              <p className="eyebrow text-[var(--accent)]">Novo membro</p>
              <h2 className="mt-2 text-2xl font-semibold tracking-[-0.03em]">
                Cadastro operacional
              </h2>
              <p className="mt-3 text-sm leading-7 text-stone-600">
                Cria um membro direto na fonte oficial com vínculo de equipes, prontidão
                e sinais de carga.
              </p>
              <div className="mt-5">
                <MemberCrudForm
                  action={createMemberAction}
                  returnTo={returnTo}
                  submitLabel="Criar membro"
                  teamOptions={teamOptions}
                />
              </div>
            </Panel>

            <Panel variant="interactive" className="p-5">
              <p className="eyebrow text-[var(--accent)]">Nova equipe</p>
              <h2 className="mt-2 text-2xl font-semibold tracking-[-0.03em]">
                Estrutura do catálogo
              </h2>
              <p className="mt-3 text-sm leading-7 text-stone-600">
                Cria uma equipe nova com missão, capacidade e onboarding já prontos para
                sustentar os eventos e escalas em produção local.
              </p>
              <div className="mt-5">
                <TeamCrudForm
                  action={createTeamAction}
                  returnTo={returnTo}
                  submitLabel="Criar equipe"
                />
              </div>
            </Panel>
          </section>
        </>
      ) : null}

      {view === "roster" ? (
        <section className="space-y-4 xl:hidden">
          <SearchToolsRow
            action="/workspace/membros"
            searchName="q"
            searchPlaceholder="Buscar pessoa, equipe ou skill"
            defaultValue={query}
            hiddenFields={[
              { name: "view", value: "roster" },
              { name: "quick", value: quick },
              ...(team ? [{ name: "team", value: team }] : []),
              ...(status ? [{ name: "status", value: status }] : []),
              ...(readiness ? [{ name: "readiness", value: readiness }] : []),
            ]}
          />

        <QuickFilterRow
          label="Filtro rápido"
          activeValue={quick}
            options={[
              { label: "Todos", value: "all" },
              { label: "Meu perfil", value: "mine" },
              { label: "Disponíveis", value: "available" },
              { label: "Atenção", value: "attention" },
            ]}
            buildHref={(nextQuick) =>
              buildMembersHref({
                team,
                status,
                readiness,
                view,
                query,
                quick: nextQuick,
              })
          }
        />

        <SavedViewsRow
          label="Atalhos salvos"
          options={[
            {
              label: "Meu perfil",
              href: buildMembersHref({ view: "roster", quick: "mine" }),
            },
            {
              label: "Disponíveis",
              href: buildMembersHref({ view: "roster", quick: "available" }),
            },
            {
              label: "Prontos",
              href: buildMembersHref({ view: "roster", readiness: "ready" }),
            },
            {
              label: "Ramp-up",
              href: buildMembersHref({ view: "roster", status: "ramp_up" }),
            },
            {
              label: "Atenção",
              href: buildMembersHref({ view: "roster", quick: "attention" }),
            },
            ...savedViews.map((savedView) => ({
              label: savedView.isDefault ? `${savedView.label} · padrão` : savedView.label,
              href: savedView.href,
            })),
          ]}
        />

        <ProductivityPresetPanel
          moduleKey="members"
          currentHref={currentModuleHref}
          redirectTo={currentModuleHref}
          savedViews={savedViews}
          title="Presets persistidos"
          description="Salve recortes de roster e equipes para retomar a operação sem remontar filtros."
        />

        <details className="surface-card-strong p-4">
            <summary className="action-link cursor-pointer text-sm">
              Abrir filtros avançados
            </summary>
            <div className="mt-4 space-y-4">
              <FilterRow
                label="Equipe"
                options={teamFilterOptions}
                activeValue={team ?? "all"}
                buildHref={(value) =>
                  buildMembersHref({ team: value, status, readiness, view, query, quick })
                }
              />
              <FilterRow
                label="Status"
                options={getMemberStatusOptions()}
                activeValue={status ?? "all"}
                buildHref={(value) =>
                  buildMembersHref({ team, status: value, readiness, view, query, quick })
                }
              />
              <FilterRow
                label="Prontidão"
                options={getReadinessOptions()}
                activeValue={readiness ?? "all"}
                buildHref={(value) =>
                  buildMembersHref({ team, status, readiness: value, view, query, quick })
                }
              />
            </div>
          </details>
        </section>
      ) : null}

      <section className={cn("hidden space-y-4 xl:block", view !== "roster" && "xl:block")}>
        <FilterRow
          label="Equipe"
          options={teamFilterOptions}
          activeValue={team ?? "all"}
          buildHref={(value) =>
            buildMembersHref({ team: value, status, readiness, view, query, quick })
          }
        />
        <FilterRow
          label="Status"
          options={getMemberStatusOptions()}
          activeValue={status ?? "all"}
          buildHref={(value) =>
            buildMembersHref({ team, status: value, readiness, view, query, quick })
          }
        />
        <FilterRow
          label="Prontidão"
          options={getReadinessOptions()}
          activeValue={readiness ?? "all"}
          buildHref={(value) =>
            buildMembersHref({ team, status, readiness: value, view, query, quick })
          }
        />

        <ProductivityPresetPanel
          moduleKey="members"
          currentHref={currentModuleHref}
          redirectTo={currentModuleHref}
          savedViews={savedViews}
          title="Presets persistidos"
          description="Reaproveite leituras de prontidão, disponibilidade e cobertura humana entre web e mobile."
        />
      </section>

      {view === "roster" ? (
        <section className="space-y-4 xl:hidden">
          <MobileMemberFocusPanel
            member={selectedMember}
            canManage={canManage}
            returnTo={returnTo}
            teamOptions={teamOptions}
          />

          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="eyebrow text-[var(--accent)]">Roster filtrado</p>
                <h2 className="mt-2 text-2xl font-semibold tracking-[-0.03em]">
                  {rosterMembers.length} pessoa(s)
                </h2>
              </div>
              <Users size={18} className="text-[var(--accent-strong)]" />
            </div>

            {rosterMembers.length ? (
              rosterMembers.map((member) => (
                <MobileMemberListItem
                  key={member.id}
                  member={member}
                  href={buildMembersHref({
                    team,
                    status,
                    readiness,
                    view,
                    memberId: member.id,
                    query,
                    quick,
                  })}
                  active={member.id === selectedMember?.id}
                />
              ))
            ) : (
              <Panel variant="outlined" className="p-5 text-sm leading-7 text-stone-600">
                Nenhum membro corresponde aos filtros atuais. Limpe os filtros para
                voltar à visão completa do catálogo.
              </Panel>
            )}
          </div>

          {canManage ? (
            <PeopleCoordinationPanel
              followupMembers={rosterMembers.filter(
                (member) => member.availability !== "available" || member.confirmationRate < 85,
              )}
              rosterCount={rosterMembers.length}
              exportSummary={buildMembersExportSummary({
                total: rosterMembers.length,
                team,
                status,
                readiness,
                query,
                quick,
              })}
              redirectTo={currentModuleHref}
            />
          ) : null}
        </section>
      ) : null}

      {view === "teams" ? (
        <section className="space-y-4 xl:hidden">
          <div>
            <p className="eyebrow text-[var(--accent)]">Saúde das equipes</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-[-0.03em]">
              Cobertura e onboarding em um só lugar
            </h2>
          </div>
          <div className="space-y-4">
            {orderedTeams.map((teamEntry) => (
              <TeamHealthCard
                key={teamEntry.id}
                team={teamEntry}
                highlighted={teamEntry.slug === team}
                canManage={canManage}
                returnTo={returnTo}
              />
            ))}
          </div>
        </section>
      ) : null}

      <section className="hidden gap-6 xl:grid xl:grid-cols-[1.1fr_0.9fr]">
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="eyebrow text-[var(--accent)]">Roster filtrado</p>
              <h2 className="mt-2 text-2xl font-semibold tracking-[-0.03em]">
                {snapshot.members.length} pessoa(s) nesta leitura
              </h2>
            </div>
            <Users size={18} className="text-[var(--accent-strong)]" />
          </div>

          {rosterMembers.length ? (
            <div className="grid gap-4 2xl:grid-cols-2">
              {rosterMembers.map((member) => (
                <MemberCard
                  key={member.id}
                  member={member}
                  highlightSelf={member.linkedUserId === session.user.id}
                  canManage={canManage}
                  returnTo={returnTo}
                  teamOptions={teamOptions}
                />
              ))}
            </div>
          ) : (
            <Panel variant="outlined" className="p-5 text-sm leading-7 text-stone-600">
              Nenhum membro corresponde aos filtros atuais. Limpe os filtros para
              voltar à visão completa do catálogo.
            </Panel>
          )}
        </div>

        <div className="space-y-4">
          <div>
            <p className="eyebrow text-[var(--accent)]">Saúde das equipes</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-[-0.03em]">
              Cobertura e onboarding em um só lugar
            </h2>
          </div>
          <div className="space-y-4">
            {orderedTeams.map((teamEntry) => (
              <TeamHealthCard
                key={teamEntry.id}
                team={teamEntry}
                highlighted={teamEntry.slug === team}
                canManage={canManage}
                returnTo={returnTo}
              />
            ))}
          </div>

          {canManage ? (
            <PeopleCoordinationPanel
              followupMembers={rosterMembers.filter(
                (member) => member.availability !== "available" || member.confirmationRate < 85,
              )}
              rosterCount={rosterMembers.length}
              exportSummary={buildMembersExportSummary({
                total: rosterMembers.length,
                team,
                status,
                readiness,
                query,
                quick,
              })}
              redirectTo={currentModuleHref}
            />
          ) : null}
        </div>
      </section>

      <section className="hidden gap-4 xl:grid xl:grid-cols-[0.95fr_1.05fr]">
        <Panel className="p-5">
          <div className="flex items-center gap-2">
            <CircleAlert size={16} className="text-[var(--accent)]" />
            <p className="eyebrow text-[var(--accent)]">Radar operacional</p>
          </div>
          <div className="mt-4 space-y-3">
            {snapshot.alerts.map((alert) => (
              <article
                key={`radar-${alert.id}`}
                className="surface-card-muted rounded-[1.35rem] px-4 py-3"
              >
                <p className="text-sm font-semibold text-stone-900">{alert.title}</p>
                <p className="mt-2 text-sm leading-7 text-stone-600">
                  {alert.description}
                </p>
              </article>
            ))}
          </div>
        </Panel>

        <Panel variant="elevated" className="p-5">
          <p className="eyebrow text-[var(--accent)]">Readiness board</p>
          <h2 className="mt-2 text-2xl font-semibold tracking-[-0.03em]">
            Prontidão e disponibilidade do catálogo
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <SummaryMiniCard label="Prontos" value={`${snapshot.readinessCounts.ready}`} />
            <SummaryMiniCard label="Em sombra" value={`${snapshot.readinessCounts.shadow}`} />
            <SummaryMiniCard label="Pausados" value={`${snapshot.readinessCounts.paused}`} />
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <SummaryMiniCard
              label="Disponíveis"
              value={`${snapshot.availabilityCounts.available}`}
            />
            <SummaryMiniCard
              label="Atenção"
              value={`${snapshot.availabilityCounts.attention}`}
            />
            <SummaryMiniCard
              label="Restritos"
              value={`${snapshot.availabilityCounts.restricted}`}
            />
          </div>
          <Link
            href="/workspace"
            className="action-link mt-5 inline-flex items-center gap-2 text-sm"
          >
            Voltar ao cockpit
          </Link>
        </Panel>
      </section>

      <section className={cn("space-y-4 xl:hidden", view !== "overview" && "hidden")}>
        <details className="surface-card-strong p-5">
          <summary className="cursor-pointer list-none">
            <p className="eyebrow text-[var(--accent)]">Radar e prontidão</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-[-0.03em]">
              Saúde humana da operação
            </h2>
            <p className="mt-3 text-sm leading-7 text-stone-600">
              Abra para ver alertas, prontidão e disponibilidade sem sair do resumo.
            </p>
          </summary>
          <div className="mt-5 space-y-4">
            <Panel className="p-5">
              <div className="flex items-center gap-2">
                <CircleAlert size={16} className="text-[var(--accent)]" />
                <p className="eyebrow text-[var(--accent)]">Radar operacional</p>
              </div>
              <div className="mt-4 space-y-3">
                {snapshot.alerts.map((alert) => (
                  <article
                    key={`overview-radar-${alert.id}`}
                    className="surface-card-muted rounded-[1.35rem] px-4 py-3"
                  >
                    <p className="text-sm font-semibold text-stone-900">{alert.title}</p>
                    <p className="mt-2 text-sm leading-7 text-stone-600">
                      {alert.description}
                    </p>
                  </article>
                ))}
              </div>
            </Panel>

            <Panel variant="elevated" className="p-5">
              <p className="eyebrow text-[var(--accent)]">Readiness board</p>
              <h2 className="mt-2 text-2xl font-semibold tracking-[-0.03em]">
                Prontidão e disponibilidade
              </h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                <SummaryMiniCard
                  label="Prontos"
                  value={`${snapshot.readinessCounts.ready}`}
                />
                <SummaryMiniCard
                  label="Em sombra"
                  value={`${snapshot.readinessCounts.shadow}`}
                />
                <SummaryMiniCard
                  label="Pausados"
                  value={`${snapshot.readinessCounts.paused}`}
                />
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                <SummaryMiniCard
                  label="Disponíveis"
                  value={`${snapshot.availabilityCounts.available}`}
                />
                <SummaryMiniCard
                  label="Atenção"
                  value={`${snapshot.availabilityCounts.attention}`}
                />
                <SummaryMiniCard
                  label="Restritos"
                  value={`${snapshot.availabilityCounts.restricted}`}
                />
              </div>
            </Panel>
          </div>
        </details>
      </section>
    </div>
  );
}

function getSingleValue(value?: string | string[]) {
  if (Array.isArray(value)) {
    return value[0];
  }

  return value;
}

function buildMembersHref({
  team,
  status,
  readiness,
  view,
  memberId,
  query,
  quick,
}: {
  team?: string;
  status?: string;
  readiness?: string;
  view?: MembersMobileView;
  memberId?: string;
  query?: string;
  quick?: MembersQuickFilter;
}) {
  const params = new URLSearchParams();

  if (team && team !== "all") {
    params.set("team", team);
  }

  if (status && status !== "all") {
    params.set("status", status);
  }

  if (readiness && readiness !== "all") {
    params.set("readiness", readiness);
  }

  if (view && view !== "overview") {
    params.set("view", view);
  }

  if (memberId && view === "roster") {
    params.set("member", memberId);
  }

  if (query) {
    params.set("q", query);
  }

  if (quick && quick !== "all") {
    params.set("quick", quick);
  }

  const search = params.toString();
  return search ? `/workspace/membros?${search}` : "/workspace/membros";
}

function getViewValue(value?: string | string[]): MembersMobileView {
  const normalized = getSingleValue(value);

  if (normalized === "roster" || normalized === "teams") {
    return normalized;
  }

  return "overview";
}

function buildMembersExportSummary({
  total,
  team,
  status,
  readiness,
  query,
  quick,
}: {
  total: number;
  team?: string;
  status?: string;
  readiness?: string;
  query?: string;
  quick?: MembersQuickFilter;
}) {
  const chips = [
    team ? `equipe:${team}` : null,
    status ? `status:${status}` : null,
    readiness ? `prontidão:${readiness}` : null,
    query ? `busca:${query}` : null,
    quick && quick !== "all" ? `rápido:${quick}` : null,
  ].filter(Boolean);

  return `Export do roster filtrado com ${total} perfil(is)${
    chips.length ? ` · ${chips.join(" · ")}` : ""
  }.`;
}

function SummaryCard({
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
      <h2 className="mt-3 text-2xl font-semibold tracking-[-0.03em] text-stone-900">
        {value}
      </h2>
      <p className="mt-3 text-sm leading-7 text-stone-600">{description}</p>
    </article>
  );
}

function SummaryMiniCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="surface-card-muted rounded-[1.35rem] px-4 py-4">
      <p className="eyebrow metric-kicker">{label}</p>
      <p className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-stone-900">
        {value}
      </p>
    </div>
  );
}

function FilterRow({
  label,
  options,
  activeValue,
  buildHref,
}: {
  label: string;
  options: { label: string; value: string }[];
  activeValue: string;
  buildHref: (value: string) => string;
}) {
  return (
    <div className="surface-card-strong overflow-x-auto p-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <p className="eyebrow min-w-[96px] text-[var(--muted-foreground)]">{label}</p>
        <div className="flex min-w-max flex-wrap gap-2">
          {options.map((option) => {
            const isActive = option.value === activeValue;

            return (
              <Link
                key={`${label}-${option.value}`}
                href={buildHref(option.value)}
                className={cn(
                  "button-font rounded-full border px-4 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "border-[rgba(232,98,58,0.16)] bg-[rgba(248,221,212,0.68)] text-[var(--accent-strong)]"
                    : "border-[var(--line)] bg-white/82 text-stone-700 hover:bg-white",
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

function SectionSwitchRow({
  activeView,
  buildHref,
}: {
  activeView: MembersMobileView;
  buildHref: (view: MembersMobileView) => string;
}) {
  const options: { label: string; value: MembersMobileView }[] = [
    { label: "Resumo", value: "overview" },
    { label: "Pessoas", value: "roster" },
    { label: "Equipes", value: "teams" },
  ];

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
  activeValue: MembersQuickFilter;
  options: Array<{ label: string; value: MembersQuickFilter }>;
  buildHref: (value: MembersQuickFilter) => string;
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

function PeopleCoordinationPanel({
  followupMembers,
  rosterCount,
  exportSummary,
  redirectTo,
}: {
  followupMembers: Awaited<ReturnType<typeof getMemberSnapshot>>["members"];
  rosterCount: number;
  exportSummary: string;
  redirectTo: string;
}) {
  return (
    <Panel variant="interactive" className="p-5">
      <p className="eyebrow text-[var(--accent)]">Ações em lote</p>
      <h2 className="mt-2 text-2xl font-semibold tracking-[-0.03em]">
        Coordenação do roster atual
      </h2>
      <p className="mt-3 text-sm leading-7 text-stone-600">
        Dispare follow-ups para perfis críticos e solicite export do recorte atual sem
        sair do módulo.
      </p>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <SummaryMiniCard label="Roster filtrado" value={`${rosterCount}`} />
        <SummaryMiniCard label="Perfis críticos" value={`${followupMembers.length}`} />
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <form action={queueBulkMemberFollowupsAction} className="surface-card-muted rounded-[1.3rem] p-4">
          <input type="hidden" name="redirectTo" value={redirectTo} />
          {followupMembers.map((member) => (
            <input key={`followup-${member.id}`} type="hidden" name="memberIds" value={member.id} />
          ))}
          {followupMembers.map((member) => (
            <input
              key={`followup-name-${member.id}`}
              type="hidden"
              name="memberNames"
              value={member.name}
            />
          ))}
          <p className="text-sm font-semibold text-stone-900">Follow-up de disponibilidade</p>
          <p className="mt-2 text-sm leading-7 text-stone-600">
            Enfileira acompanhamento para o grupo que está em atenção, restrito ou com taxa de confirmação baixa.
          </p>
          <Button
            type="submit"
            variant="secondary"
            size="sm"
            className="mt-4 w-full"
            disabled={!followupMembers.length}
          >
            Enfileirar follow-ups
          </Button>
        </form>

        <form action={requestRosterExportAction} className="surface-card-muted rounded-[1.3rem] p-4">
          <input type="hidden" name="redirectTo" value={redirectTo} />
          <input type="hidden" name="summary" value={exportSummary} />
          <p className="text-sm font-semibold text-stone-900">Export do recorte</p>
          <p className="mt-2 text-sm leading-7 text-stone-600">
            Solicita um export do roster filtrado para repasse, revisão ou trabalho externo.
          </p>
          <Button type="submit" variant="outline" size="sm" className="mt-4 w-full">
            Solicitar export
          </Button>
        </form>
      </div>
    </Panel>
  );
}

function MobileMemberFocusPanel({
  member,
  canManage,
  returnTo,
  teamOptions,
}: {
  member: Awaited<ReturnType<typeof getMemberSnapshot>>["ownProfile"];
  canManage: boolean;
  returnTo: string;
  teamOptions: { id: string; slug: string; name: string }[];
}) {
  if (!member) {
    return (
      <Panel variant="elevated" className="p-5">
        <p className="eyebrow text-[var(--accent)]">Perfil em foco</p>
        <h2 className="mt-2 text-2xl font-semibold tracking-[-0.03em]">
          Escolha uma pessoa
        </h2>
        <p className="mt-3 text-sm leading-7 text-stone-600">
          Toque em um nome da lista para abrir um resumo rápido, contato e sinais de
          prontidão sem sair do fluxo.
        </p>
      </Panel>
    );
  }

  return (
    <Panel variant="elevated" className="p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="eyebrow text-[var(--accent)]">Perfil em foco</p>
            {member.linkedUserId ? <Badge tone="accent">Conta vinculada</Badge> : null}
          </div>
          <h2 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-stone-900">
            {member.name}
          </h2>
          <p className="mt-2 text-sm text-stone-600">{member.roleLabel}</p>
        </div>
        <Badge
          tone={
            member.availability === "available"
              ? "success"
              : member.availability === "attention"
                ? "warning"
                : "destructive"
          }
        >
          {member.availability === "available"
            ? "Disponível"
            : member.availability === "attention"
              ? "Atenção"
              : "Restrito"}
        </Badge>
      </div>

      <p className="mt-4 text-sm leading-7 text-stone-600">{member.note}</p>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <SummaryMiniCard label="Confirmação" value={`${member.confirmationRate}%`} />
        <SummaryMiniCard
          label="Carga"
          value={`${member.assignmentsLast30Days}/30d`}
        />
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <Badge tone="sage">{member.primaryTeam.name}</Badge>
        <Badge tone="neutral">
          {member.readiness === "ready"
            ? "Pronto"
            : member.readiness === "shadow"
              ? "Em sombra"
              : "Pausado"}
        </Badge>
        {member.skills.slice(0, 3).map((skill) => (
          <Badge key={`${member.id}-focus-${skill}`} tone="info">
            {skill}
          </Badge>
        ))}
      </div>

      <div className="surface-card-muted mt-4 rounded-[1.35rem] p-4 text-sm text-stone-700">
        <p className="font-semibold text-stone-900">Próxima janela</p>
        <p className="mt-2">{member.nextAvailabilityLabel}</p>
        <p className="mt-4 font-semibold text-stone-900">Última atuação</p>
        <p className="mt-2">{member.lastServedLabel}</p>
      </div>

      <div className="mt-4 flex flex-wrap gap-3">
        <a
          href={`tel:${member.phone}`}
          className="button-font inline-flex min-h-10 items-center justify-center rounded-[0.95rem] border border-[var(--line)] bg-white/86 px-3.5 py-2.5 text-sm font-semibold text-[var(--foreground)]"
        >
          Ligar
        </a>
        <a
          href={`mailto:${member.email}`}
          className="button-font inline-flex min-h-10 items-center justify-center rounded-[0.95rem] border border-[var(--line)] bg-white/86 px-3.5 py-2.5 text-sm font-semibold text-[var(--foreground)]"
        >
          E-mail
        </a>
        <Link
          href={buildMembersHref({
            team: member.primaryTeam.slug,
            view: "teams",
          })}
          className="button-font inline-flex min-h-10 items-center justify-center rounded-[0.95rem] border border-[var(--line)] bg-white/86 px-3.5 py-2.5 text-sm font-semibold text-[var(--foreground)]"
        >
          Ver equipe
        </Link>
      </div>

      <details className="surface-dashed mt-4 rounded-[1.35rem] p-4">
        <summary className="action-link cursor-pointer text-sm">
          Ver contato, histórico e gestão
        </summary>
        <div className="mt-4 space-y-4">
          <div className="surface-card-muted grid gap-3 rounded-[1.35rem] p-4 text-sm text-stone-700">
            <div className="flex items-center gap-2">
              <Mail size={14} className="text-[var(--accent)]" />
              <span>{member.email}</span>
            </div>
            <div className="flex items-center gap-2">
              <Phone size={14} className="text-[var(--accent)]" />
              <span>{member.phone}</span>
            </div>
          </div>

          {member.trainingFocus ? (
            <div className="surface-card-muted rounded-[1.35rem] p-4 text-sm leading-7 text-stone-600">
              <p className="font-semibold text-stone-900">Próximo passo de formação</p>
              <p className="mt-2">{member.trainingFocus}</p>
            </div>
          ) : null}

          {canManage ? (
            <div className="surface-card-muted space-y-4 rounded-[1.35rem] p-4">
              <MemberCrudForm
                action={updateMemberAction}
                member={member}
                returnTo={returnTo}
                submitLabel="Salvar membro"
                teamOptions={teamOptions}
              />

              <form action={deleteMemberAction}>
                <input type="hidden" name="memberId" value={member.id} />
                <input type="hidden" name="redirectTo" value={returnTo} />
                <button
                  type="submit"
                  className="text-sm font-semibold text-[var(--destructive)]"
                >
                  Remover membro
                </button>
              </form>
            </div>
          ) : null}
        </div>
      </details>
    </Panel>
  );
}

function MobileMemberListItem({
  member,
  href,
  active,
}: {
  member: Awaited<ReturnType<typeof getMemberSnapshot>>["members"][number];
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
            <h3 className="text-base font-semibold text-stone-900">{member.name}</h3>
            <p className="mt-1 text-sm text-stone-600">{member.roleLabel}</p>
          </div>
          <ArrowUpRight
            size={16}
            className={active ? "text-[var(--accent)]" : "text-stone-400"}
          />
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          <Badge tone="sage">{member.primaryTeam.name}</Badge>
          <Badge tone="neutral">{member.confirmationRate}%</Badge>
          <Badge tone="info">{member.assignmentsLast30Days}/30d</Badge>
        </div>

        <p className="mt-3 text-sm leading-7 text-stone-600">{member.nextAvailabilityLabel}</p>
      </Link>

      <div className="mt-3 flex flex-wrap gap-2">
        <a
          href={`tel:${member.phone}`}
          className="rounded-full border border-[var(--line)] bg-white px-3 py-1.5 text-xs font-semibold text-stone-700"
        >
          Ligar
        </a>
        <a
          href={`mailto:${member.email}`}
          className="rounded-full border border-[var(--line)] bg-white px-3 py-1.5 text-xs font-semibold text-stone-700"
        >
          E-mail
        </a>
      </div>
    </article>
  );
}
