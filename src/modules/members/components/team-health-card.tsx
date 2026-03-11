import { ArrowUpRight, ShieldCheck, Users } from "lucide-react";
import type { TeamDirectoryEntry } from "../lib/member-insights";
import {
  deleteTeamAction,
  updateTeamAction,
} from "../server/actions";
import { TeamCrudForm } from "./team-crud-form";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { cn } from "@/shared/lib/cn";

const healthLabel = {
  healthy: "Saudável",
  attention: "Atenção",
  critical: "Crítico",
};

const healthClassName = {
  healthy:
    "border-[var(--tone-success-border)] bg-[var(--tone-success-bg)] text-[var(--tone-success-text)]",
  attention:
    "border-[var(--tone-warning-border)] bg-[var(--tone-warning-bg)] text-[var(--tone-warning-text)]",
  critical:
    "border-[var(--tone-destructive-border)] bg-[var(--tone-destructive-bg)] text-[var(--tone-destructive-text)]",
};

interface TeamHealthCardProps {
  team: TeamDirectoryEntry;
  highlighted?: boolean;
  canManage?: boolean;
  returnTo?: string;
}

export function TeamHealthCard({
  team,
  highlighted = false,
  canManage = false,
  returnTo = "/workspace/membros",
}: TeamHealthCardProps) {
  const primarySkills = team.requiredSkills.slice(0, 3);
  const remainingSkills = Math.max(team.requiredSkills.length - primarySkills.length, 0);

  return (
    <article
      className={cn(
        "surface-card-strong p-5",
        highlighted && "border-[var(--tone-accent-border)] bg-[var(--tone-accent-bg)]",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="eyebrow text-[var(--accent)]">{team.name}</p>
          <h2 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-stone-900">
            {team.focusLabel}
          </h2>
        </div>
        <div
          className={cn(
            "inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em]",
            healthClassName[team.health],
          )}
        >
          {healthLabel[team.health]}
        </div>
      </div>

      <p className="mt-4 text-sm leading-7 text-stone-600">{team.mission}</p>

      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <MetricBlock label="Prontos" value={`${team.readyMembers.length}`} />
        <MetricBlock label="Ramp-up" value={`${team.rampUpMembers.length}`} />
        <MetricBlock label="Gaps" value={`${team.openSlots}`} />
      </div>

      <div className="surface-card-muted mt-5 rounded-[1.35rem] p-4 text-sm text-stone-700">
        <div className="flex items-center justify-between gap-4">
          <span className="font-semibold text-stone-900">Capacidade alvo</span>
          <span>
            {team.readyMembers.length}/{team.targetCapacity} prontas
          </span>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-[var(--surface-strong)]">
          <div
            className="h-full rounded-full bg-[var(--accent)]"
            style={{ width: `${Math.min(team.coverageRatio * 100, 100)}%` }}
          />
        </div>
      </div>

      <div className="surface-card-muted mt-5 rounded-[1.35rem] p-4 text-sm text-stone-700 sm:hidden">
        <p className="font-semibold text-stone-900">Liderança</p>
        <p className="mt-2">{team.lead}</p>
        <p className="mt-2 text-stone-600">
          Mínimo por evento: {team.minimumPerEvent} pessoa(s)
        </p>
      </div>

      <div className="mt-5 hidden gap-3 text-sm text-stone-700 sm:grid sm:grid-cols-2">
        <div className="surface-card-muted rounded-2xl px-4 py-3">
          <div className="flex items-center gap-2 font-semibold text-stone-900">
            <Users size={15} className="text-[var(--accent)]" />
            Liderança
          </div>
          <p className="mt-2">{team.lead}</p>
          <p className="mt-1 text-stone-600">
            Mínimo operacional: {team.minimumPerEvent} pessoa(s) por evento
          </p>
        </div>
        <div className="surface-card-muted rounded-2xl px-4 py-3">
          <div className="flex items-center gap-2 font-semibold text-stone-900">
            <ShieldCheck size={15} className="text-[var(--accent)]" />
            Onboarding
          </div>
          <p className="mt-2">{team.onboardingTrack}</p>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        {primarySkills.map((skill) => (
          <Badge key={`${team.id}-${skill}`} tone="neutral">
            {skill}
          </Badge>
        ))}
        {remainingSkills ? (
          <Badge tone="accent">+{remainingSkills}</Badge>
        ) : null}
      </div>

      <div className="surface-card-muted mt-5 hidden rounded-[1.35rem] p-4 sm:block">
        <div className="flex items-center gap-2 text-sm font-semibold text-stone-900">
          <ArrowUpRight size={15} className="text-[var(--accent)]" />
          Banco atual
        </div>
        <p className="mt-3 text-sm leading-7 text-stone-600">
          {team.members.map((member) => member.name).join(", ")}
        </p>
      </div>

      <details className="surface-dashed mt-5 rounded-[1.45rem] p-4 sm:hidden">
        <summary className="action-link cursor-pointer text-sm">
          Ver onboarding, banco e competências
        </summary>
        <div className="mt-4 space-y-4 text-sm leading-7 text-stone-600">
          <div className="surface-card-muted rounded-2xl px-4 py-3">
            <p className="font-semibold text-stone-900">Onboarding</p>
            <p className="mt-2">{team.onboardingTrack}</p>
          </div>
          {team.requiredSkills.length > primarySkills.length ? (
            <div className="flex flex-wrap gap-2">
              {team.requiredSkills.slice(primarySkills.length).map((skill) => (
                <Badge key={`${team.id}-extra-${skill}`} tone="neutral">
                  {skill}
                </Badge>
              ))}
            </div>
          ) : null}
          <div className="surface-card-muted rounded-[1.35rem] p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-stone-900">
              <ArrowUpRight size={15} className="text-[var(--accent)]" />
              Banco atual
            </div>
            <p className="mt-3 text-sm leading-7 text-stone-600">
              {team.members.map((member) => member.name).join(", ")}
            </p>
          </div>
        </div>
      </details>

      {canManage ? (
        <div className="surface-dashed mt-5 space-y-3 rounded-[1.45rem] p-4">
          <details>
            <summary className="action-link cursor-pointer text-sm">
              Editar equipe
            </summary>
            <div className="mt-4">
              <TeamCrudForm
                action={updateTeamAction}
                team={team}
                returnTo={returnTo}
                submitLabel="Salvar equipe"
              />
            </div>
          </details>

          <form action={deleteTeamAction}>
            <input type="hidden" name="teamId" value={team.id} />
            <input type="hidden" name="redirectTo" value={returnTo} />
            <Button type="submit" variant="destructive" size="sm">
              Remover equipe
            </Button>
          </form>
        </div>
      ) : null}
    </article>
  );
}

function MetricBlock({ label, value }: { label: string; value: string }) {
  return (
    <div className="surface-card-muted rounded-2xl px-4 py-3">
      <p className="eyebrow metric-kicker">{label}</p>
      <p className="mt-2 text-xl font-semibold tracking-[-0.03em] text-stone-900">
        {value}
      </p>
    </div>
  );
}
