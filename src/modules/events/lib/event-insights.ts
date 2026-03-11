import "server-only";

import type {
  AssignmentConfirmation,
  EventAsset,
  EventChecklistItem,
  EventRequirement,
} from "../model/event";
import {
  listAssignableMemberOptions,
  listOperationalData,
  listOperationalTeamOptions,
} from "../server/event-store";
import type { MemberDirectoryEntry } from "@/modules/members/lib/member-insights";
import type { Team } from "@/modules/teams/model/team";

export interface EventDirectoryFilters {
  status?: string;
}

export interface EventAssignmentEntry {
  id: string;
  roleLabel: string;
  notes: string;
  member: MemberDirectoryEntry;
  team: Team;
  confirmation: AssignmentConfirmation;
  risk: "stable" | "watch" | "attention";
  isOwnAssignment: boolean;
}

export interface EventRequirementEntry extends EventRequirement {
  team: Team;
  assignments: EventAssignmentEntry[];
  openSlots: number;
  coverageRatio: number;
}

export interface EventDirectoryEntry {
  id: string;
  slug: string;
  title: string;
  eventType: string;
  status: "draft" | "scheduled" | "published" | "completed";
  statusLabel: string;
  statusTone: "muted" | "attention" | "strong" | "stable";
  startsAt: string;
  endsAt: string;
  location: string;
  notes: string;
  operationFocus: string;
  dateLabel: string;
  timeLabel: string;
  requirements: EventRequirementEntry[];
  assignments: EventAssignmentEntry[];
  assets: EventAsset[];
  checklistItems: Array<EventChecklistItem & { ownerTeam?: Team }>;
  requiredSlots: number;
  filledSlots: number;
  openSlots: number;
  pendingConfirmations: number;
  declinedAssignments: number;
  coverageRatio: number;
  coverageTone: "healthy" | "attention" | "critical";
  highlights: string[];
  ownAssignments: EventAssignmentEntry[];
}

export interface EventsWorkspaceSnapshot {
  events: EventDirectoryEntry[];
  totalPendingConfirmations: number;
  totalOpenSlots: number;
  scheduledCount: number;
  publishedCount: number;
  completedCount: number;
  draftCount: number;
  teamOptions: Awaited<ReturnType<typeof listOperationalTeamOptions>>;
  memberOptions: Awaited<ReturnType<typeof listAssignableMemberOptions>>;
}

export interface OperationsWorkspaceSnapshot {
  eventOptions: Array<{
    slug: string;
    label: string;
    statusLabel: string;
  }>;
  selectedEvent: EventDirectoryEntry | null;
  ownPendingAssignments: EventAssignmentEntry[];
  canManage: boolean;
}

export interface DashboardWorkflowSnapshot {
  nextEvent: EventDirectoryEntry | null;
  ownNextEvent: EventDirectoryEntry | null;
  upcomingEvents: EventDirectoryEntry[];
  uncoveredEvents: EventDirectoryEntry[];
  pendingConfirmations: number;
  completedEvents: number;
  ownUpcomingAssignments: EventAssignmentEntry[];
}

const statusLabel: Record<EventDirectoryEntry["status"], string> = {
  draft: "Draft",
  scheduled: "Planejado",
  published: "Publicado",
  completed: "Concluído",
};

const statusTone: Record<EventDirectoryEntry["status"], EventDirectoryEntry["statusTone"]> = {
  draft: "muted",
  scheduled: "attention",
  published: "strong",
  completed: "stable",
};

function formatDateLabel(startsAt: string, endsAt: string) {
  const start = new Date(startsAt);
  const end = new Date(endsAt);
  const dayLabel = new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "short",
  }).format(start);
  const weekdayLabel = new Intl.DateTimeFormat("pt-BR", {
    weekday: "long",
  }).format(start);
  const timeLabel = `${start.toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  })} - ${end.toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  })}`;

  return {
    dateLabel: `${weekdayLabel}, ${dayLabel}`,
    timeLabel,
  };
}

function normalizeStatus(value?: string) {
  if (
    value === "draft" ||
    value === "scheduled" ||
    value === "published" ||
    value === "completed"
  ) {
    return value;
  }

  return "all";
}

async function buildEventDirectory(userId?: string) {
  const data = await listOperationalData();
  const teamMap = new Map(data.teams.map((team) => [team.id, team]));
  const memberMap = new Map(
    data.members.map((member) => [
      member.id,
      {
        ...member,
        teams: member.teams,
        primaryTeam: member.primaryTeam,
        isMultiTeam: member.isMultiTeam,
      } satisfies MemberDirectoryEntry,
    ]),
  );
  const confirmationMap = new Map(
    data.confirmations.map((confirmation) => [confirmation.assignmentId, confirmation]),
  );
  const assignmentsByEvent = groupBy(data.assignments, (assignment) => assignment.eventId);
  const requirementsByEvent = groupBy(data.requirements, (requirement) => requirement.eventId);
  const assetsByEvent = groupBy(data.assets, (asset) => asset.eventId);
  const checklistByEvent = groupBy(data.checklistItems, (item) => item.eventId);

  return data.events
    .map<EventDirectoryEntry>((event) => {
    const eventAssignments = (assignmentsByEvent.get(event.id) ?? [])
      .map<EventAssignmentEntry | null>((assignment) => {
        const team = teamMap.get(assignment.teamId);
        const member = memberMap.get(assignment.memberId);

        if (!team || !member) {
          return null;
        }

        const confirmation =
          confirmationMap.get(assignment.id) ?? {
            assignmentId: assignment.id,
            status: "pending",
          };

        const risk =
          member.availability === "restricted" || confirmation.status === "declined"
            ? "attention"
            : member.availability === "attention" || confirmation.status === "pending"
              ? "watch"
              : "stable";

        return {
          id: assignment.id,
          roleLabel: assignment.roleLabel,
          notes: assignment.notes,
          member,
          team,
          confirmation,
          risk,
          isOwnAssignment: member.linkedUserId === userId,
        };
      })
      .filter((entry): entry is EventAssignmentEntry => Boolean(entry))
      .sort((left, right) => left.member.name.localeCompare(right.member.name, "pt-BR"));

    const eventRequirements = (requirementsByEvent.get(event.id) ?? [])
      .map<EventRequirementEntry | null>((requirement) => {
        const team = teamMap.get(requirement.teamId);

        if (!team) {
          return null;
        }

        const requirementAssignments = eventAssignments.filter(
          (assignment) => assignment.team.id === team.id,
        );
        const openSlots = Math.max(requirement.requiredCount - requirementAssignments.length, 0);
        const coverageRatio =
          requirement.requiredCount === 0
            ? 1
            : requirementAssignments.length / requirement.requiredCount;

        return {
          ...requirement,
          team,
          assignments: requirementAssignments,
          openSlots,
          coverageRatio,
        };
      })
      .filter((entry): entry is EventRequirementEntry => Boolean(entry))
      .sort((left, right) => right.openSlots - left.openSlots);

    const requiredSlots = eventRequirements.reduce(
      (sum, requirement) => sum + requirement.requiredCount,
      0,
    );
    const filledSlots = eventAssignments.length;
    const openSlots = Math.max(requiredSlots - filledSlots, 0);
    const pendingConfirmations = eventAssignments.filter(
      (assignment) => assignment.confirmation.status === "pending",
    ).length;
    const declinedAssignments = eventAssignments.filter(
      (assignment) => assignment.confirmation.status === "declined",
    ).length;
    const coverageRatio = requiredSlots === 0 ? 0 : filledSlots / requiredSlots;

    let coverageTone: EventDirectoryEntry["coverageTone"] = "healthy";
    if (openSlots >= 2 || declinedAssignments > 0) {
      coverageTone = "critical";
    } else if (openSlots > 0 || pendingConfirmations > 0 || event.status === "draft") {
      coverageTone = "attention";
    }

    const highlights: string[] = [];
    if (openSlots > 0) {
      highlights.push(`${openSlots} slot(s) ainda sem cobertura.`);
    }
    if (pendingConfirmations > 0) {
      highlights.push(`${pendingConfirmations} confirmação(ões) pendentes.`);
    }
    if (declinedAssignments > 0) {
      highlights.push(`${declinedAssignments} resposta(s) recusada(s).`);
    }
    if (coverageTone === "healthy") {
      highlights.push("Cobertura e confirmações em faixa operacional segura.");
    }

    const { dateLabel, timeLabel } = formatDateLabel(event.startsAt, event.endsAt);

    return {
      ...event,
      statusLabel: statusLabel[event.status],
      statusTone: statusTone[event.status],
      dateLabel,
      timeLabel,
      requirements: eventRequirements,
      assignments: eventAssignments,
      assets: assetsByEvent.get(event.id) ?? [],
      checklistItems: (checklistByEvent.get(event.id) ?? []).map((item) => ({
        ...item,
        ownerTeam: item.ownerTeamId ? teamMap.get(item.ownerTeamId) : undefined,
      })),
      requiredSlots,
      filledSlots,
      openSlots,
      pendingConfirmations,
      declinedAssignments,
      coverageRatio,
      coverageTone,
      highlights,
      ownAssignments: eventAssignments.filter((assignment) => assignment.isOwnAssignment),
    };
    })
    .sort((left, right) => {
      if (left.status === "completed" && right.status !== "completed") {
        return 1;
      }

      if (left.status !== "completed" && right.status === "completed") {
        return -1;
      }

      return new Date(left.startsAt).getTime() - new Date(right.startsAt).getTime();
    });
}

export async function getEventsWorkspaceSnapshot(
  filters: EventDirectoryFilters = {},
  userId?: string,
): Promise<EventsWorkspaceSnapshot> {
  const normalizedStatus = normalizeStatus(filters.status);
  const events = (await buildEventDirectory(userId)).filter((event) => {
    if (normalizedStatus === "all") {
      return true;
    }

    return event.status === normalizedStatus;
  });

  return {
    events,
    totalPendingConfirmations: events.reduce(
      (sum, event) => sum + event.pendingConfirmations,
      0,
    ),
    totalOpenSlots: events.reduce((sum, event) => sum + event.openSlots, 0),
    scheduledCount: events.filter((event) => event.status === "scheduled").length,
    publishedCount: events.filter((event) => event.status === "published").length,
    completedCount: events.filter((event) => event.status === "completed").length,
    draftCount: events.filter((event) => event.status === "draft").length,
    teamOptions: await listOperationalTeamOptions(),
    memberOptions: await listAssignableMemberOptions(),
  };
}

export async function getOperationsWorkspaceSnapshot(
  eventSlug?: string,
  userId?: string,
  canManage = false,
): Promise<OperationsWorkspaceSnapshot> {
  const events = await buildEventDirectory(userId);
  const selectedEvent =
    (eventSlug ? events.find((event) => event.slug === eventSlug) : undefined) ??
    events.find((event) => event.status !== "completed") ??
    events[0] ??
    null;

  return {
    eventOptions: events.map((event) => ({
      slug: event.slug,
      label: event.title,
      statusLabel: event.statusLabel,
    })),
    selectedEvent,
    ownPendingAssignments:
      selectedEvent?.ownAssignments.filter(
        (assignment) => assignment.confirmation.status === "pending",
      ) ?? [],
    canManage,
  };
}

export async function getDashboardWorkflowSnapshot(userId?: string) {
  const events = await buildEventDirectory(userId);
  const activeEvents = events.filter((event) => event.status !== "completed");
  const nextEvent =
    activeEvents.find((event) => event.status === "published") ??
    activeEvents.find((event) => event.status === "scheduled") ??
    activeEvents.find((event) => event.status === "draft") ??
    null;
  const ownNextEvent =
    activeEvents.find((event) => event.ownAssignments.length > 0) ?? nextEvent;

  return {
    nextEvent,
    ownNextEvent,
    upcomingEvents: activeEvents.slice(0, 4),
    uncoveredEvents: activeEvents.filter((event) => event.coverageTone !== "healthy"),
    pendingConfirmations: activeEvents.reduce(
      (sum, event) => sum + event.pendingConfirmations,
      0,
    ),
    completedEvents: events.filter((event) => event.status === "completed").length,
    ownUpcomingAssignments: activeEvents.flatMap((event) => event.ownAssignments),
  };
}

export function getEventStatusOptions() {
  return [
    { label: "Todos os status", value: "all" },
    { label: "Draft", value: "draft" },
    { label: "Planejados", value: "scheduled" },
    { label: "Publicados", value: "published" },
    { label: "Concluídos", value: "completed" },
  ];
}

function groupBy<T>(items: T[], keySelector: (item: T) => string) {
  const map = new Map<string, T[]>();

  for (const item of items) {
    const key = keySelector(item);
    const collection = map.get(key) ?? [];
    collection.push(item);
    map.set(key, collection);
  }

  return map;
}
