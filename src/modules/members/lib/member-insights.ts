import "server-only";

import {
  listPeopleData,
  listTeamOptions,
} from "../server/people-store";
import {
  type MemberAvailability,
  type MemberReadiness,
  type MemberStatus,
} from "../model/member";
import type { Team } from "@/modules/teams/model/team";
import type { Member } from "../model/member";

export type MemberFilterValue = "all" | MemberStatus;
export type ReadinessFilterValue = "all" | MemberReadiness;

export interface MemberDirectoryFilters {
  teamSlug?: string;
  status?: string;
  readiness?: string;
}

export interface MemberDirectoryEntry extends Member {
  teams: Team[];
  primaryTeam: Team;
  isMultiTeam: boolean;
}

export interface TeamDirectoryEntry extends Team {
  members: MemberDirectoryEntry[];
  activeMembers: MemberDirectoryEntry[];
  readyMembers: MemberDirectoryEntry[];
  rampUpMembers: MemberDirectoryEntry[];
  openSlots: number;
  coverageRatio: number;
  health: "healthy" | "attention" | "critical";
}

export interface SprintAlert {
  id: string;
  tone: "attention" | "watch" | "stable";
  title: string;
  description: string;
}

export interface MemberSnapshot {
  members: MemberDirectoryEntry[];
  teamDirectory: TeamDirectoryEntry[];
  alerts: SprintAlert[];
  activeRosterCount: number;
  multiTeamCount: number;
  averageConfirmationRate: number;
  openSlots: number;
  readinessCounts: Record<MemberReadiness, number>;
  availabilityCounts: Record<MemberAvailability, number>;
  ownProfile: MemberDirectoryEntry | null;
}

const statusOrder: Record<MemberStatus, number> = {
  active: 0,
  ramp_up: 1,
  inactive: 2,
};

const readinessOrder: Record<MemberReadiness, number> = {
  ready: 0,
  shadow: 1,
  paused: 2,
};

function getAverageConfirmationRate(members: MemberDirectoryEntry[]) {
  const participatingMembers = members.filter((member) => member.status !== "inactive");

  if (participatingMembers.length === 0) {
    return 0;
  }

  const total = participatingMembers.reduce(
    (sum, member) => sum + member.confirmationRate,
    0,
  );

  return Math.round(total / participatingMembers.length);
}

function buildTeamDirectory(
  teams: Team[],
  members: MemberDirectoryEntry[],
): TeamDirectoryEntry[] {
  return teams.map<TeamDirectoryEntry>((team) => {
    const teamMembers = members.filter((member) => member.teamIds.includes(team.id));
    const activeMembers = teamMembers.filter((member) => member.status === "active");
    const readyMembers = activeMembers.filter((member) => member.readiness === "ready");
    const rampUpMembers = teamMembers.filter((member) => member.status === "ramp_up");
    const openSlots = Math.max(team.targetCapacity - readyMembers.length, 0);
    const coverageRatio = readyMembers.length / team.targetCapacity;

    let health: TeamDirectoryEntry["health"] = "healthy";

    if (openSlots >= 2) {
      health = "critical";
    } else if (openSlots === 1) {
      health = "attention";
    }

    return {
      ...team,
      members: teamMembers,
      activeMembers,
      readyMembers,
      rampUpMembers,
      openSlots,
      coverageRatio,
      health,
    };
  });
}

function buildAlerts(
  members: MemberDirectoryEntry[],
  teamDirectory: TeamDirectoryEntry[],
): SprintAlert[] {
  const alerts: SprintAlert[] = [];

  const mostCriticalTeam = teamDirectory
    .filter((team) => team.health === "critical")
    .sort((left, right) => right.openSlots - left.openSlots)[0];

  if (mostCriticalTeam) {
    alerts.push({
      id: `team-gap-${mostCriticalTeam.id}`,
      tone: "attention",
      title: `${mostCriticalTeam.name} com gap de cobertura`,
      description: `${mostCriticalTeam.openSlots} posições ainda estão abertas para atingir a meta de ${mostCriticalTeam.targetCapacity} pessoas prontas.`,
    });
  }

  const overloadedMember = members
    .filter((member) => member.assignmentsLast30Days >= 6)
    .sort((left, right) => right.assignmentsLast30Days - left.assignmentsLast30Days)[0];

  if (overloadedMember) {
    alerts.push({
      id: `member-load-${overloadedMember.id}`,
      tone: "watch",
      title: `${overloadedMember.name} entrou em sobrecarga`,
      description: `${overloadedMember.assignmentsLast30Days} alocações nos últimos 30 dias. Vale redistribuir para proteger o ritmo do time.`,
    });
  }

  const lowResponseMember = members
    .filter((member) => member.status !== "inactive" && member.confirmationRate < 80)
    .sort((left, right) => left.confirmationRate - right.confirmationRate)[0];

  if (lowResponseMember) {
    alerts.push({
      id: `member-response-${lowResponseMember.id}`,
      tone: "watch",
      title: `${lowResponseMember.name} precisa subir taxa de resposta`,
      description: `${lowResponseMember.confirmationRate}% de confirmação. Vale reforçar o acompanhamento de membros em ramp-up para proteger a escala publicada.`,
    });
  }

  const healthyTeam = teamDirectory
    .filter((team) => team.health === "healthy")
    .sort((left, right) => right.readyMembers.length - left.readyMembers.length)[0];

  if (healthyTeam) {
    alerts.push({
      id: `team-stable-${healthyTeam.id}`,
      tone: "stable",
      title: `${healthyTeam.name} já opera com folga saudável`,
      description: `${healthyTeam.readyMembers.length} pessoas prontas para uma meta de ${healthyTeam.targetCapacity}. Dá para usar esse modelo como referência de catálogo.`,
    });
  }

  return alerts;
}

function normalizeStatus(status?: string): MemberFilterValue {
  if (status === "active" || status === "ramp_up" || status === "inactive") {
    return status;
  }

  return "all";
}

function normalizeReadiness(readiness?: string): ReadinessFilterValue {
  if (readiness === "ready" || readiness === "shadow" || readiness === "paused") {
    return readiness;
  }

  return "all";
}

export async function getTeamFilterOptions() {
  const teamOptions = await listTeamOptions();

  return [
    { label: "Todas as equipes", value: "all" },
    ...teamOptions.map((team) => ({
      label: team.name,
      value: team.slug,
    })),
  ];
}

export function getMemberStatusOptions() {
  return [
    { label: "Todos os status", value: "all" },
    { label: "Ativos", value: "active" },
    { label: "Ramp-up", value: "ramp_up" },
    { label: "Inativos", value: "inactive" },
  ];
}

export function getReadinessOptions() {
  return [
    { label: "Toda a prontidão", value: "all" },
    { label: "Prontos para escala", value: "ready" },
    { label: "Em sombra", value: "shadow" },
    { label: "Pausados", value: "paused" },
  ];
}

export async function getMemberSnapshot(
  filters: MemberDirectoryFilters = {},
  userId?: string,
): Promise<MemberSnapshot> {
  const data = await listPeopleData();
  const members = [...data.members].sort((left, right) => {
    if (statusOrder[left.status] !== statusOrder[right.status]) {
      return statusOrder[left.status] - statusOrder[right.status];
    }

    if (readinessOrder[left.readiness] !== readinessOrder[right.readiness]) {
      return readinessOrder[left.readiness] - readinessOrder[right.readiness];
    }

    return left.name.localeCompare(right.name, "pt-BR");
  });
  const teamBySlug = new Map(data.teams.map((team) => [team.slug, team]));
  const normalizedStatus = normalizeStatus(filters.status);
  const normalizedReadiness = normalizeReadiness(filters.readiness);
  const selectedTeam = filters.teamSlug ? teamBySlug.get(filters.teamSlug) : undefined;
  const teamDirectory = buildTeamDirectory(data.teams, members);

  const filteredMembers = members.filter((member) => {
    if (selectedTeam && !member.teamIds.includes(selectedTeam.id)) {
      return false;
    }

    if (normalizedStatus !== "all" && member.status !== normalizedStatus) {
      return false;
    }

    if (normalizedReadiness !== "all" && member.readiness !== normalizedReadiness) {
      return false;
    }

    return true;
  });

  const activeRosterCount = members.filter((member) => member.status === "active").length;
  const multiTeamCount = members.filter(
    (member) => member.status !== "inactive" && member.isMultiTeam,
  ).length;
  const averageConfirmationRate = getAverageConfirmationRate(members);
  const openSlots = teamDirectory.reduce((sum, team) => sum + team.openSlots, 0);
  const readinessCounts: Record<MemberReadiness, number> = {
    ready: members.filter((member) => member.readiness === "ready").length,
    shadow: members.filter((member) => member.readiness === "shadow").length,
    paused: members.filter((member) => member.readiness === "paused").length,
  };
  const availabilityCounts: Record<MemberAvailability, number> = {
    available: members.filter((member) => member.availability === "available").length,
    attention: members.filter((member) => member.availability === "attention").length,
    restricted: members.filter((member) => member.availability === "restricted").length,
  };

  return {
    members: filteredMembers,
    teamDirectory,
    alerts: buildAlerts(members, teamDirectory),
    activeRosterCount,
    multiTeamCount,
    averageConfirmationRate,
    openSlots,
    readinessCounts,
    availabilityCounts,
    ownProfile: members.find((member) => member.linkedUserId === userId) ?? null,
  };
}

export async function getPeopleDashboardSnapshot(userId?: string) {
  const snapshot = await getMemberSnapshot({}, userId);

  return {
    ...snapshot,
    attentionTeams: snapshot.teamDirectory
      .filter((team) => team.health !== "healthy")
      .sort((left, right) => right.openSlots - left.openSlots),
  };
}
