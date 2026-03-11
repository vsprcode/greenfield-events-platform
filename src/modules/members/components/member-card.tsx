import { Activity, CalendarClock, CircleAlert, Mail, Phone } from "lucide-react";
import type { MemberDirectoryEntry } from "../lib/member-insights";
import type { TeamOption } from "../server/people-store";
import {
  deleteMemberAction,
  updateMemberAction,
} from "../server/actions";
import { MemberCrudForm } from "./member-crud-form";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { cn } from "@/shared/lib/cn";

const statusLabel = {
  active: "Ativo",
  ramp_up: "Ramp-up",
  inactive: "Inativo",
};

const readinessLabel = {
  ready: "Pronto para escala",
  shadow: "Em sombra",
  paused: "Pausado",
};

const availabilityLabel = {
  available: "Disponível",
  attention: "Atenção",
  restricted: "Restrito",
};

const availabilityClassName = {
  available:
    "border-[var(--tone-success-border)] bg-[var(--tone-success-bg)] text-[var(--tone-success-text)]",
  attention:
    "border-[var(--tone-warning-border)] bg-[var(--tone-warning-bg)] text-[var(--tone-warning-text)]",
  restricted:
    "border-[var(--tone-destructive-border)] bg-[var(--tone-destructive-bg)] text-[var(--tone-destructive-text)]",
};

interface MemberCardProps {
  member: MemberDirectoryEntry;
  highlightSelf?: boolean;
  canManage?: boolean;
  returnTo?: string;
  teamOptions?: TeamOption[];
}

export function MemberCard({
  member,
  highlightSelf = false,
  canManage = false,
  returnTo = "/workspace/membros",
  teamOptions = [],
}: MemberCardProps) {
  const primarySkills = member.skills.slice(0, 3);
  const remainingSkills = Math.max(member.skills.length - primarySkills.length, 0);

  return (
    <article
      className={cn(
        "surface-card-strong p-5",
        highlightSelf && "border-[var(--tone-accent-border)] bg-[var(--tone-accent-bg)]",
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-semibold tracking-[-0.03em] text-stone-900">
              {member.name}
            </h2>
            {highlightSelf ? <Badge tone="accent">Minha visão</Badge> : null}
          </div>
          <p className="mt-1 text-sm text-stone-600">{member.roleLabel}</p>
        </div>

        <div
          className={cn(
            "inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em]",
            availabilityClassName[member.availability],
          )}
        >
          {availabilityLabel[member.availability]}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <Badge tone="neutral">{statusLabel[member.status]}</Badge>
        <Badge tone="info">{readinessLabel[member.readiness]}</Badge>
        {member.teams.map((team) => (
          <Badge key={`${member.id}-${team.id}`} tone="sage">
            {team.name}
          </Badge>
        ))}
      </div>

      <dl className="mt-5 grid gap-3 text-sm text-stone-700 sm:grid-cols-2">
        <div className="surface-card-muted rounded-2xl px-4 py-3">
          <dt className="eyebrow metric-kicker">Confirmação</dt>
          <dd className="mt-2 flex items-center gap-2 text-base font-semibold">
            <Activity size={15} className="text-[var(--accent)]" />
            {member.confirmationRate}%
          </dd>
        </div>
        <div className="surface-card-muted rounded-2xl px-4 py-3">
          <dt className="eyebrow metric-kicker">Carga recente</dt>
          <dd className="mt-2 flex items-center gap-2 text-base font-semibold">
            <CalendarClock size={15} className="text-[var(--accent)]" />
            {member.assignmentsLast30Days} escalas / 30 dias
          </dd>
        </div>
      </dl>

      <div className="surface-card-muted mt-5 rounded-[1.35rem] p-4 text-sm text-stone-700 sm:hidden">
        <div className="rounded-2xl bg-[var(--surface-strong)] px-3 py-2">
          <span className="font-semibold text-stone-800">Próxima janela:</span>{" "}
          {member.nextAvailabilityLabel}
        </div>
        <div className="mt-3 rounded-2xl bg-[var(--surface-strong)] px-3 py-2">
          <span className="font-semibold text-stone-800">Última atuação:</span>{" "}
          {member.lastServedLabel}
        </div>
      </div>

      <div className="mt-5 hidden space-y-3 text-sm leading-7 text-stone-600 sm:block">
        <p>{member.note}</p>
        {member.trainingFocus ? (
          <div className="surface-dashed rounded-2xl px-4 py-3">
            <div className="flex items-start gap-2">
              <CircleAlert size={16} className="mt-1 text-[var(--accent)]" />
              <div>
                <p className="font-semibold text-stone-800">Próximo passo de formação</p>
                <p>{member.trainingFocus}</p>
              </div>
            </div>
          </div>
        ) : null}
      </div>

      <div className="surface-card-muted mt-5 hidden gap-3 rounded-[1.4rem] p-4 text-sm text-stone-700 sm:grid">
        <div className="flex items-center gap-2">
          <Mail size={14} className="text-[var(--accent)]" />
          <span>{member.email}</span>
        </div>
        <div className="flex items-center gap-2">
          <Phone size={14} className="text-[var(--accent)]" />
          <span>{member.phone}</span>
        </div>
        <div className="rounded-2xl bg-[var(--surface-strong)] px-3 py-2">
          <span className="font-semibold text-stone-800">Última atuação:</span>{" "}
          {member.lastServedLabel}
        </div>
        <div className="rounded-2xl bg-[var(--surface-strong)] px-3 py-2">
          <span className="font-semibold text-stone-800">Próxima janela:</span>{" "}
          {member.nextAvailabilityLabel}
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        {primarySkills.map((skill) => (
          <span
            key={`${member.id}-${skill}`}
            className="rounded-full border border-[var(--tone-neutral-border)] bg-[var(--tone-neutral-bg)] px-3 py-1 text-xs font-medium tracking-[0.08em] text-[var(--tone-neutral-text)] uppercase"
          >
            {skill}
          </span>
        ))}
        {remainingSkills ? (
          <span className="rounded-full border border-[var(--tone-accent-border)] bg-[var(--tone-accent-bg)] px-3 py-1 text-xs font-medium tracking-[0.08em] text-[var(--tone-accent-text)] uppercase">
            +{remainingSkills}
          </span>
        ) : null}
      </div>

      <details className="surface-dashed mt-5 rounded-[1.45rem] p-4 sm:hidden">
        <summary className="action-link cursor-pointer text-sm">
          Ver contato, formação e histórico
        </summary>
        <div className="mt-4 space-y-4 text-sm leading-7 text-stone-600">
          <p>{member.note}</p>
          {member.trainingFocus ? (
            <div className="surface-card-muted rounded-2xl px-4 py-3">
              <p className="font-semibold text-stone-800">Próximo passo de formação</p>
              <p className="mt-2">{member.trainingFocus}</p>
            </div>
          ) : null}
          <div className="surface-card-muted grid gap-3 rounded-[1.35rem] p-4 text-stone-700">
            <div className="flex items-center gap-2">
              <Mail size={14} className="text-[var(--accent)]" />
              <span>{member.email}</span>
            </div>
            <div className="flex items-center gap-2">
              <Phone size={14} className="text-[var(--accent)]" />
              <span>{member.phone}</span>
            </div>
          </div>
          {member.skills.length > primarySkills.length ? (
            <div className="flex flex-wrap gap-2">
              {member.skills.slice(primarySkills.length).map((skill) => (
                <span
                  key={`${member.id}-extra-${skill}`}
                  className="rounded-full border border-[var(--tone-neutral-border)] bg-[var(--tone-neutral-bg)] px-3 py-1 text-xs font-medium tracking-[0.08em] text-[var(--tone-neutral-text)] uppercase"
                >
                  {skill}
                </span>
              ))}
            </div>
          ) : null}
        </div>
      </details>

      {canManage && teamOptions.length ? (
        <div className="surface-dashed mt-5 space-y-3 rounded-[1.45rem] p-4">
          <details>
            <summary className="action-link cursor-pointer text-sm">
              Editar cadastro
            </summary>
            <div className="mt-4">
              <MemberCrudForm
                action={updateMemberAction}
                member={member}
                returnTo={returnTo}
                submitLabel="Salvar membro"
                teamOptions={teamOptions}
              />
            </div>
          </details>

          <form action={deleteMemberAction}>
            <input type="hidden" name="memberId" value={member.id} />
            <input type="hidden" name="redirectTo" value={returnTo} />
            <Button type="submit" variant="destructive" size="sm">
              Remover membro
            </Button>
          </form>
        </div>
      ) : null}
    </article>
  );
}
