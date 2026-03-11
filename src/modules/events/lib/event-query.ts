import type { EventDirectoryEntry } from "./event-insights";
import { matchesSearchQuery, scoreSearchQuery } from "@/shared/lib/search";

export type EventsQuickFilter = "all" | "mine" | "attention" | "published" | "respond";

export function getEventsQuickValue(value?: string | string[]): EventsQuickFilter {
  const normalized = getSingleValue(value);

  if (
    normalized === "mine" ||
    normalized === "attention" ||
    normalized === "published" ||
    normalized === "respond"
  ) {
    return normalized;
  }

  return "all";
}

export function hasEventsRouteState(
  params?:
    | {
        status?: string | string[];
        event?: string | string[];
        view?: string | string[];
        q?: string | string[];
        quick?: string | string[];
        feedback?: string | string[];
      }
    | undefined,
) {
  return Boolean(
    getSingleValue(params?.status) ||
      getSingleValue(params?.event) ||
      getSingleValue(params?.view) ||
      getSingleValue(params?.q) ||
      getSingleValue(params?.quick),
  );
}

export function filterEventsForView(
  events: EventDirectoryEntry[],
  options: {
    query: string;
    quick: EventsQuickFilter;
  },
) {
  return events
    .filter((event) => {
      if (!matchesEventQuery(event, options.query)) {
        return false;
      }

      if (options.quick === "mine") {
        return event.ownAssignments.length > 0;
      }

      if (options.quick === "respond") {
        return event.ownAssignments.some(
          (assignment) => assignment.confirmation.status === "pending",
        );
      }

      if (options.quick === "attention") {
        return (
          event.coverageTone !== "healthy" ||
          event.pendingConfirmations > 0 ||
          event.declinedAssignments > 0
        );
      }

      if (options.quick === "published") {
        return event.status === "published";
      }

      return true;
    })
    .sort((left, right) => {
      const scoreDelta =
        getEventSearchScore(right, options.query) - getEventSearchScore(left, options.query);

      if (scoreDelta !== 0) {
        return scoreDelta;
      }

      return 0;
    });
}

export function matchesEventQuery(event: EventDirectoryEntry, query: string) {
  return matchesSearchQuery(
    [
      event.title,
      event.location,
      event.eventType,
      event.statusLabel,
      event.notes,
      event.operationFocus,
      ...event.highlights,
    ],
    query,
  );
}

export function getEventSearchScore(event: EventDirectoryEntry, query: string) {
  if (!query) {
    return 0;
  }

  return scoreSearchQuery({
    query,
    primaryValues: [event.title, event.location, event.eventType, event.statusLabel],
    secondaryValues: [event.notes, event.operationFocus, ...event.highlights],
  });
}

function getSingleValue(value?: string | string[]) {
  return Array.isArray(value) ? value[0] : value;
}
