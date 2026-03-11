import "server-only";

import { getDatabase } from "@/shared/server/sqlite";
import {
  defaultUserExperiencePreferences,
  type ThemeMode,
  type UserExperiencePreferences,
} from "../model/user-experience";

interface UserExperienceRow {
  theme_mode: ThemeMode;
}

export async function getUserExperiencePreferences(
  userId?: string | null,
  organizationId?: string | null,
): Promise<UserExperiencePreferences> {
  if (!userId || !organizationId) {
    return defaultUserExperiencePreferences;
  }

  const db = getDatabase();
  const row = db
    .prepare(
      [
        "SELECT theme_mode",
        "FROM user_experience_preferences",
        "WHERE user_id = ? AND organization_id = ?",
      ].join(" "),
    )
    .get(userId, organizationId) as UserExperienceRow | undefined;

  if (!row) {
    return defaultUserExperiencePreferences;
  }

  return {
    themeMode: row.theme_mode,
  };
}

export async function saveUserExperiencePreferences(options: {
  userId: string;
  organizationId: string;
  themeMode: ThemeMode;
}) {
  const db = getDatabase();

  db.prepare(
    [
      "INSERT INTO user_experience_preferences (user_id, organization_id, theme_mode, updated_at)",
      "VALUES (?, ?, ?, datetime('now'))",
      "ON CONFLICT(user_id, organization_id)",
      "DO UPDATE SET theme_mode = excluded.theme_mode, updated_at = datetime('now')",
    ].join(" "),
  ).run(options.userId, options.organizationId, options.themeMode);
}
