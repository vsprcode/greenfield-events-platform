import type { MemberDirectoryEntry } from "./member-insights";
import { matchesSearchQuery, scoreSearchQuery } from "@/shared/lib/search";

export type MembersQuickFilter = "all" | "mine" | "available" | "attention";

export function getMembersQuickValue(value?: string | string[]): MembersQuickFilter {
  const normalized = getSingleValue(value);

  if (normalized === "mine" || normalized === "available" || normalized === "attention") {
    return normalized;
  }

  return "all";
}

export function hasMembersRouteState(
  params?:
    | {
        team?: string | string[];
        status?: string | string[];
        readiness?: string | string[];
        view?: string | string[];
        member?: string | string[];
        q?: string | string[];
        quick?: string | string[];
        feedback?: string | string[];
      }
    | undefined,
) {
  return Boolean(
    getSingleValue(params?.team) ||
      getSingleValue(params?.status) ||
      getSingleValue(params?.readiness) ||
      getSingleValue(params?.view) ||
      getSingleValue(params?.member) ||
      getSingleValue(params?.q) ||
      getSingleValue(params?.quick),
  );
}

export function filterMembersForView(
  members: MemberDirectoryEntry[],
  options: {
    query: string;
    quick: MembersQuickFilter;
    sessionUserId?: string;
  },
) {
  return members
    .filter((member) => {
      if (!matchesMemberQuery(member, options.query)) {
        return false;
      }

      if (options.quick === "mine") {
        return member.linkedUserId === options.sessionUserId;
      }

      if (options.quick === "available") {
        return member.availability === "available";
      }

      if (options.quick === "attention") {
        return member.availability !== "available" || member.confirmationRate < 85;
      }

      return true;
    })
    .sort((left, right) => {
      const scoreDelta =
        getMemberSearchScore(right, options.query) - getMemberSearchScore(left, options.query);

      if (scoreDelta !== 0) {
        return scoreDelta;
      }

      return 0;
    });
}

export function matchesMemberQuery(member: MemberDirectoryEntry, query: string) {
  return matchesSearchQuery(
    [
      member.name,
      member.roleLabel,
      member.primaryTeam.name,
      member.note,
      member.trainingFocus ?? "",
      ...member.teams.map((team) => team.name),
      ...member.skills,
    ],
    query,
  );
}

export function getMemberSearchScore(member: MemberDirectoryEntry, query: string) {
  if (!query) {
    return 0;
  }

  return scoreSearchQuery({
    query,
    primaryValues: [member.name, member.roleLabel, member.primaryTeam.name],
    secondaryValues: [
      member.name,
      member.note,
      member.trainingFocus ?? "",
      ...member.teams.map((team) => team.name),
      ...member.skills,
    ],
  });
}

function getSingleValue(value?: string | string[]) {
  if (Array.isArray(value)) {
    return value[0];
  }

  return value;
}
