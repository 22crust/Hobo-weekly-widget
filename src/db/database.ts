import Database from "@tauri-apps/plugin-sql";
import { invoke } from "@tauri-apps/api/core";
import { UnlistenFn } from "@tauri-apps/api/event";
import {
  DEFAULT_PROFILE_ID,
  getActiveProfile,
  getDesktopDbUrl,
  PlannerProfile,
} from "../../shared/profiles";

export const DB_UPDATED_EVENT = "planner:db-updated";

let dbInstance: Database | null = null;
let dbInstanceUrl: string | null = null;
let initPromise: Promise<Database> | null = null;
let cachedMigrationsPromise: Promise<[number, string][]> | null = null;

function getCachedSchemaMigrations(): Promise<[number, string][]> {
  if (!cachedMigrationsPromise) {
    cachedMigrationsPromise = invoke<[number, string][]>("get_schema_migrations");
  }
  return cachedMigrationsPromise;
}

async function ensureProfileMigrations(db: Database, dbUrl: string): Promise<void> {
  if (dbUrl === "sqlite:planner.db") return;

  await db.execute(`
    CREATE TABLE IF NOT EXISTS _profile_schema_migrations (
      version INTEGER PRIMARY KEY NOT NULL,
      applied_at TEXT NOT NULL
    );
  `);

  const appliedRows = await db.select<{ version: number }[]>(
    `SELECT version FROM _profile_schema_migrations`
  );
  const applied = new Set(appliedRows.map((r) => r.version));
  const migrations = await getCachedSchemaMigrations();

  for (const [version, sql] of migrations) {
    if (applied.has(version)) continue;
    const statements = sql
      .split(/;\s*(?:\r?\n|$)/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    for (const stmt of statements) {
      await db.execute(stmt);
    }
    await db.execute(
      `INSERT OR IGNORE INTO _profile_schema_migrations (version, applied_at) VALUES ($1, $2)`,
      [version, new Date().toISOString()]
    );
  }
}

export async function openDatabaseForProfile(
  profile: PlannerProfile
): Promise<Database> {
  const dbUrl = getDesktopDbUrl(profile.id);
  const db = await Database.load(dbUrl);
  await ensureProfileMigrations(db, dbUrl);
  await db.execute(
    `INSERT OR IGNORE INTO app_settings (
      id, storage_mode, github_token, github_owner, github_repo, github_file_path, google_ical_urls, calendar_urls, accent_color
    ) VALUES (1, 'local', '', '', '', $1, '', '', '#C94A38')`,
    [profile.dataFile || "planner-data.json"]
  );
  return db;
}

/**
 * Opens (or returns the cached) SQLite connection for the active profile in AppLocalData.
 */
export async function getDatabase(): Promise<Database> {
  const activeProfile = getActiveProfile();
  const targetUrl = getDesktopDbUrl(activeProfile.id);

  if (dbInstance && dbInstanceUrl === targetUrl) {
    return dbInstance;
  }

  if (dbInstance && dbInstanceUrl !== targetUrl) {
    const prev = dbInstance;
    const prevUrl = dbInstanceUrl;
    dbInstance = null;
    dbInstanceUrl = null;
    initPromise = null;
    if (prevUrl) {
      try {
        await prev.close(prevUrl);
      } catch {
        // Ignore close error
      }
    }
  }

  if (!initPromise) {
    initPromise = (async () => {
      const db = await openDatabaseForProfile(activeProfile);
      dbInstance = db;
      dbInstanceUrl = targetUrl;
      return db;
    })();
  }

  return initPromise;
}

export async function resetDatabaseConnection(): Promise<void> {
  const prev = dbInstance;
  const prevUrl = dbInstanceUrl;
  dbInstance = null;
  dbInstanceUrl = null;
  initPromise = null;
  if (prev && prevUrl) {
    try {
      await prev.close(prevUrl);
    } catch {
      // Ignore close error
    }
  }
}

export async function closeProfileDatabaseIfOpen(profileId: string): Promise<void> {
  const targetUrl = getDesktopDbUrl(profileId);
  if (dbInstance && dbInstanceUrl === targetUrl) {
    await resetDatabaseConnection();
    return;
  }
  if (profileId !== DEFAULT_PROFILE_ID) {
    try {
      const db = await Database.load(targetUrl);
      await db.close(targetUrl);
    } catch {
      // Ignore
    }
  }
}

/**
 * Broadcasts an in-window event so active views reload their queries once per mutation.
 */
export async function notifyDatabaseUpdated(source?: string): Promise<void> {
  window.dispatchEvent(
    new CustomEvent(DB_UPDATED_EVENT, {
      detail: { source: source ?? "unknown" },
    })
  );
}

/**
 * Subscribes to database change notifications.
 */
export async function onDatabaseUpdated(
  callback: (source?: string) => void
): Promise<UnlistenFn> {
  const domHandler = (e: Event) => {
    const custom = e as CustomEvent<{ source?: string }>;
    callback(custom.detail?.source);
  };
  window.addEventListener(DB_UPDATED_EVENT, domHandler);

  return () => {
    window.removeEventListener(DB_UPDATED_EVENT, domHandler);
  };
}
