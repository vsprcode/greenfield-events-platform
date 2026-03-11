import "server-only";

import { randomUUID } from "node:crypto";
import type {
  MemberAvailability,
  MemberReadiness,
  MemberStatus,
} from "../model/member";
import type { Member } from "../model/member";
import type { Team } from "@/modules/teams/model/team";
import { resolveOrganizationId } from "@/modules/platform/server/organization-store";
import { getDatabase, runTransaction } from "@/shared/server/sqlite";

interface TeamRow {
  id: string;
  slug: string;
  name: string;
  mission: string;
  lead: string;
  target_capacity: number;
  minimum_per_event: number;
  onboarding_track: string;
  focus_label: string;
}

interface TeamSkillRow {
  team_id: string;
  label: string;
}

interface MemberRow {
  id: string;
  name: string;
  email: string;
  phone: string;
  role_label: string;
  linked_user_id: string | null;
  primary_team_id: string;
  status: MemberStatus;
  readiness: MemberReadiness;
  availability: MemberAvailability;
  assignments_last_30_days: number;
  confirmation_rate: number;
  last_served_label: string;
  next_availability_label: string;
  note: string;
  training_focus: string | null;
}

interface MemberSkillRow {
  member_id: string;
  label: string;
}

interface MemberTeamRow {
  member_id: string;
  team_id: string;
}

export interface TeamOption {
  id: string;
  slug: string;
  name: string;
}

export interface MemberMutationInput {
  name: string;
  email: string;
  phone: string;
  roleLabel: string;
  linkedUserId?: string | null;
  primaryTeamId: string;
  teamIds: string[];
  skills: string[];
  status: MemberStatus;
  readiness: MemberReadiness;
  availability: MemberAvailability;
  assignmentsLast30Days: number;
  confirmationRate: number;
  lastServedLabel: string;
  nextAvailabilityLabel: string;
  note: string;
  trainingFocus?: string | null;
}

export interface TeamMutationInput {
  slug: string;
  name: string;
  mission: string;
  lead: string;
  targetCapacity: number;
  minimumPerEvent: number;
  onboardingTrack: string;
  focusLabel: string;
  requiredSkills: string[];
}

export async function ensurePeopleDataReady() {
  getDatabase();
}

export async function listTeamOptions(organizationId?: string | null): Promise<TeamOption[]> {
  const resolvedOrganizationId = await resolveOrganizationId(organizationId);
  const db = getDatabase();
  return db
    .prepare(
      [
        "SELECT id, slug, name",
        "FROM teams",
        "WHERE organization_id = ?",
        "ORDER BY name ASC",
      ].join(" "),
    )
    .all(resolvedOrganizationId) as TeamOption[];
}

export async function listPeopleData(organizationId?: string | null) {
  await ensurePeopleDataReady();
  const resolvedOrganizationId = await resolveOrganizationId(organizationId);
  const db = getDatabase();
  const teamRows = db
    .prepare(
      [
        "SELECT id, slug, name, mission, lead, target_capacity, minimum_per_event, onboarding_track, focus_label",
        "FROM teams",
        "WHERE organization_id = ?",
        "ORDER BY name ASC",
      ].join(" "),
    )
    .all(resolvedOrganizationId) as TeamRow[];
  const teamSkillRows = db
    .prepare(
      [
        "SELECT trs.team_id, trs.label",
        "FROM team_required_skills trs",
        "INNER JOIN teams t ON t.id = trs.team_id",
        "WHERE t.organization_id = ?",
        "ORDER BY trs.label ASC",
      ].join(" "),
    )
    .all(resolvedOrganizationId) as TeamSkillRow[];
  const memberRows = db
    .prepare(
      [
        "SELECT",
        "  id, name, email, phone, role_label, linked_user_id, primary_team_id,",
        "  status, readiness, availability, assignments_last_30_days, confirmation_rate,",
        "  last_served_label, next_availability_label, note, training_focus",
        "FROM members",
        "WHERE organization_id = ?",
        "ORDER BY name ASC",
      ].join(" "),
    )
    .all(resolvedOrganizationId) as MemberRow[];
  const memberSkillRows = db
    .prepare(
      [
        "SELECT ms.member_id, ms.label",
        "FROM member_skills ms",
        "INNER JOIN members m ON m.id = ms.member_id",
        "WHERE m.organization_id = ?",
        "ORDER BY ms.label ASC",
      ].join(" "),
    )
    .all(resolvedOrganizationId) as MemberSkillRow[];
  const memberTeamRows = db
    .prepare(
      [
        "SELECT mt.member_id, mt.team_id",
        "FROM member_teams mt",
        "INNER JOIN members m ON m.id = mt.member_id",
        "WHERE m.organization_id = ?",
        "ORDER BY mt.member_id, mt.team_id",
      ].join(" "),
    )
    .all(resolvedOrganizationId) as MemberTeamRow[];

  const teamSkillsById = groupBy(teamSkillRows, (row) => row.team_id, (row) => row.label);
  const teams = teamRows.map<Team>((row) => ({
    id: row.id,
    slug: row.slug,
    name: row.name,
    mission: row.mission,
    lead: row.lead,
    targetCapacity: row.target_capacity,
    minimumPerEvent: row.minimum_per_event,
    onboardingTrack: row.onboarding_track,
    focusLabel: row.focus_label,
    requiredSkills: teamSkillsById.get(row.id) ?? [],
  }));
  const teamMap = new Map(teams.map((team) => [team.id, team]));
  const memberSkillsById = groupBy(memberSkillRows, (row) => row.member_id, (row) => row.label);
  const memberTeamIdsById = groupBy(memberTeamRows, (row) => row.member_id, (row) => row.team_id);

  const members = memberRows.map((row) => {
    const teamsForMember = (memberTeamIdsById.get(row.id) ?? [])
      .map((teamId) => teamMap.get(teamId))
      .filter((team): team is Team => Boolean(team));
    const primaryTeam = teamMap.get(row.primary_team_id);

    if (!primaryTeam) {
      throw new Error(`PRIMARY_TEAM_MISSING:${row.id}`);
    }

    return {
      id: row.id,
      name: row.name,
      email: row.email,
      phone: row.phone,
      roleLabel: row.role_label,
      linkedUserId: row.linked_user_id ?? undefined,
      primaryTeamId: row.primary_team_id,
      teamIds: teamsForMember.map((team) => team.id),
      skills: memberSkillsById.get(row.id) ?? [],
      status: row.status,
      readiness: row.readiness,
      availability: row.availability,
      assignmentsLast30Days: row.assignments_last_30_days,
      confirmationRate: row.confirmation_rate,
      lastServedLabel: row.last_served_label,
      nextAvailabilityLabel: row.next_availability_label,
      note: row.note,
      trainingFocus: row.training_focus ?? undefined,
      teams: teamsForMember,
      primaryTeam,
      isMultiTeam: teamsForMember.length > 1,
    } satisfies Member & {
      teams: Team[];
      primaryTeam: Team;
      isMultiTeam: boolean;
    };
  });

  return { members, teams };
}

export async function createMember(input: MemberMutationInput, organizationId?: string | null) {
  const resolvedOrganizationId = await resolveOrganizationId(organizationId);

  runTransaction((db) => {
    const memberId = `member_${randomUUID()}`;

    db.prepare(
      [
        "INSERT INTO members (",
        "  id, organization_id, name, email, phone, role_label, linked_user_id, primary_team_id,",
        "  status, readiness, availability, assignments_last_30_days, confirmation_rate,",
        "  last_served_label, next_availability_label, note, training_focus, created_at, updated_at",
        ") VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))",
      ].join(" "),
    ).run(
      memberId,
      resolvedOrganizationId,
      input.name,
      input.email,
      input.phone,
      input.roleLabel,
      input.linkedUserId ?? null,
      input.primaryTeamId,
      input.status,
      input.readiness,
      input.availability,
      input.assignmentsLast30Days,
      input.confirmationRate,
      input.lastServedLabel,
      input.nextAvailabilityLabel,
      input.note,
      input.trainingFocus ?? null,
    );

    replaceMemberSkills(db, memberId, input.skills);
    replaceMemberTeams(db, memberId, input.teamIds);
  });
}

export async function updateMember(
  memberId: string,
  input: MemberMutationInput,
  organizationId?: string | null,
) {
  await resolveOrganizationId(organizationId);

  runTransaction((db) => {
    const existing = db.prepare("SELECT id FROM members WHERE id = ?").get(memberId) as
      | { id: string }
      | undefined;

    if (!existing) {
      throw new Error("MEMBER_NOT_FOUND");
    }

    db.prepare(
      [
        "UPDATE members SET",
        "  name = ?,",
        "  email = ?,",
        "  phone = ?,",
        "  role_label = ?,",
        "  linked_user_id = ?,",
        "  primary_team_id = ?,",
        "  status = ?,",
        "  readiness = ?,",
        "  availability = ?,",
        "  assignments_last_30_days = ?,",
        "  confirmation_rate = ?,",
        "  last_served_label = ?,",
        "  next_availability_label = ?,",
        "  note = ?,",
        "  training_focus = ?,",
        "  updated_at = datetime('now')",
        "WHERE id = ?",
      ].join(" "),
    ).run(
      input.name,
      input.email,
      input.phone,
      input.roleLabel,
      input.linkedUserId ?? null,
      input.primaryTeamId,
      input.status,
      input.readiness,
      input.availability,
      input.assignmentsLast30Days,
      input.confirmationRate,
      input.lastServedLabel,
        input.nextAvailabilityLabel,
        input.note,
        input.trainingFocus ?? null,
        memberId,
      );

    replaceMemberSkills(db, memberId, input.skills);
    replaceMemberTeams(db, memberId, input.teamIds);
  });
}

export async function deleteMember(memberId: string, organizationId?: string | null) {
  await resolveOrganizationId(organizationId);
  const db = getDatabase();
  const existing = db.prepare("SELECT id FROM members WHERE id = ?").get(memberId) as
    | { id: string }
    | undefined;

  if (!existing) {
    throw new Error("MEMBER_NOT_FOUND");
  }

  db.prepare("DELETE FROM members WHERE id = ?").run(memberId);
}

export async function createTeam(input: TeamMutationInput, organizationId?: string | null) {
  const resolvedOrganizationId = await resolveOrganizationId(organizationId);

  runTransaction((db) => {
    const teamId = `team_${randomUUID()}`;

    db.prepare(
      [
        "INSERT INTO teams (",
        "  id, organization_id, slug, name, mission, lead, target_capacity, minimum_per_event,",
        "  onboarding_track, focus_label, created_at, updated_at",
        ") VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))",
      ].join(" "),
    ).run(
      teamId,
      resolvedOrganizationId,
      input.slug,
      input.name,
      input.mission,
      input.lead,
      input.targetCapacity,
      input.minimumPerEvent,
      input.onboardingTrack,
      input.focusLabel,
    );

    replaceTeamSkills(db, teamId, input.requiredSkills);
  });
}

export async function updateTeam(
  teamId: string,
  input: TeamMutationInput,
  organizationId?: string | null,
) {
  await resolveOrganizationId(organizationId);

  runTransaction((db) => {
    const existing = db.prepare("SELECT id FROM teams WHERE id = ?").get(teamId) as
      | { id: string }
      | undefined;

    if (!existing) {
      throw new Error("TEAM_NOT_FOUND");
    }

    db.prepare(
      [
        "UPDATE teams SET",
        "  slug = ?,",
        "  name = ?,",
        "  mission = ?,",
        "  lead = ?,",
        "  target_capacity = ?,",
        "  minimum_per_event = ?,",
        "  onboarding_track = ?,",
        "  focus_label = ?,",
        "  updated_at = datetime('now')",
        "WHERE id = ?",
      ].join(" "),
    ).run(
      input.slug,
      input.name,
      input.mission,
      input.lead,
      input.targetCapacity,
        input.minimumPerEvent,
        input.onboardingTrack,
        input.focusLabel,
        teamId,
      );

    replaceTeamSkills(db, teamId, input.requiredSkills);
  });
}

export async function deleteTeam(teamId: string, organizationId?: string | null) {
  await resolveOrganizationId(organizationId);
  const db = getDatabase();
  const existing = db.prepare("SELECT id FROM teams WHERE id = ?").get(teamId) as
    | { id: string }
    | undefined;

  if (!existing) {
    throw new Error("TEAM_NOT_FOUND");
  }

  db.prepare("DELETE FROM teams WHERE id = ?").run(teamId);
}

function replaceMemberSkills(db: ReturnType<typeof getDatabase>, memberId: string, skills: string[]) {
  db.prepare("DELETE FROM member_skills WHERE member_id = ?").run(memberId);

  for (const skill of skills) {
    db.prepare("INSERT INTO member_skills (id, member_id, label) VALUES (?, ?, ?)").run(
      `mskill_${randomUUID()}`,
      memberId,
      skill,
    );
  }
}

function replaceMemberTeams(db: ReturnType<typeof getDatabase>, memberId: string, teamIds: string[]) {
  db.prepare("DELETE FROM member_teams WHERE member_id = ?").run(memberId);

  for (const teamId of teamIds) {
    db.prepare("INSERT INTO member_teams (member_id, team_id) VALUES (?, ?)").run(
      memberId,
      teamId,
    );
  }
}

function replaceTeamSkills(db: ReturnType<typeof getDatabase>, teamId: string, skills: string[]) {
  db.prepare("DELETE FROM team_required_skills WHERE team_id = ?").run(teamId);

  for (const skill of skills) {
    db.prepare("INSERT INTO team_required_skills (id, team_id, label) VALUES (?, ?, ?)").run(
      `tskill_${randomUUID()}`,
      teamId,
      skill,
    );
  }
}

function groupBy<Row, Value>(
  rows: Row[],
  keySelector: (row: Row) => string,
  valueSelector: (row: Row) => Value,
) {
  const map = new Map<string, Value[]>();

  for (const row of rows) {
    const key = keySelector(row);
    const bucket = map.get(key) ?? [];
    bucket.push(valueSelector(row));
    map.set(key, bucket);
  }

  return map;
}
