export interface PlannerProfile {
  id: string;
  name: string;
  suffix: string; // "" for default Personal profile, e.g. "work"
  dataFile: string; // "planner-data.json" or "planner-data-<suffix>.json"
  calendarFile: string; // "calendar-cache.json" or "calendar-cache-<suffix>.json"
  createdAt: string;
  updatedAt: string;
}

export interface ProfilesManifest {
  version: number;
  profiles: PlannerProfile[];
}

export const DEFAULT_PROFILE_ID = "default";
export const PROFILES_MANIFEST_PATH = "profiles.json";
const PROFILES_STORAGE_KEY = "hobo_profiles_v1";
const ACTIVE_PROFILE_STORAGE_KEY = "hobo_active_profile_id_v1";
export const PROFILES_CHANGED_EVENT = "hobo-profiles-changed";
export const FLUSH_DRAFTS_EVENT = "planner:flush-drafts";

export async function flushPendingTextDrafts(): Promise<void> {
  if (typeof window === "undefined") return;
  const promises: Promise<void>[] = [];
  window.dispatchEvent(
    new CustomEvent(FLUSH_DRAFTS_EVENT, { detail: { promises } })
  );
  if (promises.length > 0) {
    await Promise.allSettled(promises);
  }
}

export function createDefaultProfile(): PlannerProfile {
  return {
    id: DEFAULT_PROFILE_ID,
    name: "Personal",
    suffix: "",
    dataFile: "planner-data.json",
    calendarFile: "calendar-cache.json",
    createdAt: "1970-01-01T00:00:00.000Z",
    updatedAt: "1970-01-01T00:00:00.000Z",
  };
}

export function sanitizeProfileSuffix(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function buildProfileDataFile(suffix: string): string {
  const clean = sanitizeProfileSuffix(suffix);
  return clean ? `planner-data-${clean}.json` : "planner-data.json";
}

export function buildProfileCalendarFile(suffix: string): string {
  const clean = sanitizeProfileSuffix(suffix);
  return clean ? `calendar-cache-${clean}.json` : "calendar-cache.json";
}

/**
 * Derives the calendar cache path corresponding to a planner data file path:
 * - `planner-data.json` -> `calendar-cache.json`
 * - `planner-data-<suffix>.json` -> `calendar-cache-<suffix>.json`
 * - `folder/planner-data-<suffix>.json` -> `folder/calendar-cache-<suffix>.json`
 */
export function deriveCalendarCachePath(dataFilePath: string): string {
  const trimmed = (dataFilePath || "planner-data.json")
    .trim()
    .replace(/^\/+/, "");
  const slashIdx = trimmed.lastIndexOf("/");
  const dir = slashIdx >= 0 ? trimmed.slice(0, slashIdx + 1) : "";
  const base = slashIdx >= 0 ? trimmed.slice(slashIdx + 1) : trimmed;

  if (base.startsWith("planner-data-") && base.endsWith(".json")) {
    const suffix = base.slice("planner-data-".length, -".json".length);
    if (suffix) {
      return `${dir}calendar-cache-${suffix}.json`;
    }
  }
  return `${dir}calendar-cache.json`;
}

export function getDesktopDbName(profileId: string = getActiveProfileId()): string {
  return profileId === DEFAULT_PROFILE_ID || !profileId
    ? "planner.db"
    : `planner-${sanitizeProfileSuffix(profileId) || profileId}.db`;
}

export function getDesktopDbUrl(profileId: string = getActiveProfileId()): string {
  return `sqlite:${getDesktopDbName(profileId)}`;
}

export function getMobileIndexedDbName(
  profileId: string = getActiveProfileId()
): string {
  return profileId === DEFAULT_PROFILE_ID || !profileId
    ? "local-planner-pwa"
    : `local-planner-pwa-${sanitizeProfileSuffix(profileId) || profileId}`;
}

export function getProfileStorageKey(
  baseKey: string,
  profileId: string = getActiveProfileId()
): string {
  if (!profileId || profileId === DEFAULT_PROFILE_ID) {
    return baseKey;
  }
  return `${baseKey}::${profileId}`;
}

export function clearProfileLocalStorage(profileId: string): void {
  if (!profileId || profileId === DEFAULT_PROFILE_ID) return;
  if (typeof localStorage === "undefined") return;
  try {
    const suffix = `::${profileId}`;
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const key = localStorage.key(i);
      if (key && key.endsWith(suffix)) {
        localStorage.removeItem(key);
      }
    }
  } catch {
    // Ignore storage access errors
  }
}

function broadcastProfilesChanged(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent(PROFILES_CHANGED_EVENT, {
      detail: {
        profiles: getProfiles(),
        activeProfileId: getActiveProfileId(),
      },
    })
  );
}

export function getProfiles(): PlannerProfile[] {
  try {
    const raw = localStorage.getItem(PROFILES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed) && parsed.length > 0) {
        const valid = parsed.filter(
          (p): p is PlannerProfile =>
            Boolean(p) &&
            typeof (p as PlannerProfile).id === "string" &&
            typeof (p as PlannerProfile).name === "string" &&
            typeof (p as PlannerProfile).dataFile === "string"
        );
        if (valid.length > 0) {
          return valid;
        }
      }
    }
  } catch {
    // Fallback to default
  }
  const def = [createDefaultProfile()];
  saveProfiles(def, false);
  return def;
}

export function saveProfiles(
  profiles: PlannerProfile[],
  notify = true
): PlannerProfile[] {
  const safe = profiles.length > 0 ? profiles : [createDefaultProfile()];
  try {
    localStorage.setItem(PROFILES_STORAGE_KEY, JSON.stringify(safe));
  } catch {
    // Ignore storage errors
  }
  if (notify) {
    broadcastProfilesChanged();
  }
  return safe;
}

export function getActiveProfileId(): string {
  try {
    const saved = localStorage.getItem(ACTIVE_PROFILE_STORAGE_KEY);
    if (saved && saved.trim()) {
      return saved.trim();
    }
  } catch {
    // Ignore
  }
  return DEFAULT_PROFILE_ID;
}

export function getActiveProfile(): PlannerProfile {
  const profiles = getProfiles();
  const activeId = getActiveProfileId();
  return (
    profiles.find((p) => p.id === activeId) ?? profiles[0] ?? createDefaultProfile()
  );
}

export function setActiveProfileId(profileId: string): PlannerProfile {
  const profiles = getProfiles();
  const target =
    profiles.find((p) => p.id === profileId) ?? profiles[0] ?? createDefaultProfile();
  try {
    localStorage.setItem(ACTIVE_PROFILE_STORAGE_KEY, target.id);
  } catch {
    // Ignore
  }
  broadcastProfilesChanged();
  return target;
}

export function createProfileRecord(
  name: string,
  rawSuffix: string
): { profile: PlannerProfile } | { error: string } {
  const cleanName = name.trim();
  if (!cleanName) {
    return { error: "Profile name is required." };
  }
  const cleanSuffix = sanitizeProfileSuffix(rawSuffix);
  if (!cleanSuffix) {
    return {
      error: "File suffix must contain letters or numbers (e.g. work).",
    };
  }
  const dataFile = buildProfileDataFile(cleanSuffix);
  const calendarFile = buildProfileCalendarFile(cleanSuffix);
  const existing = getProfiles();
  if (
    existing.some(
      (p) =>
        p.suffix.toLowerCase() === cleanSuffix ||
        p.dataFile.toLowerCase() === dataFile.toLowerCase() ||
        p.id.toLowerCase() === cleanSuffix
    )
  ) {
    return {
      error: `A profile using "${dataFile}" already exists.`,
    };
  }
  const nowIso = new Date().toISOString();
  const profile: PlannerProfile = {
    id: cleanSuffix,
    name: cleanName,
    suffix: cleanSuffix,
    dataFile,
    calendarFile,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
  saveProfiles([...existing, profile]);
  return { profile };
}

export function renameProfileRecord(
  profileId: string,
  newName: string
): PlannerProfile[] {
  const trimmed = newName.trim();
  if (!trimmed) return getProfiles();
  const nowIso = new Date().toISOString();
  const next = getProfiles().map((p) =>
    p.id === profileId ? { ...p, name: trimmed, updatedAt: nowIso } : p
  );
  return saveProfiles(next);
}

export function deleteProfileRecord(profileId: string): {
  deleted: PlannerProfile | null;
  remaining: PlannerProfile[];
  nextActiveId: string;
} {
  const current = getProfiles();
  if (current.length <= 1) {
    return {
      deleted: null,
      remaining: current,
      nextActiveId: getActiveProfileId(),
    };
  }
  const target = current.find((p) => p.id === profileId) ?? null;
  if (!target) {
    return {
      deleted: null,
      remaining: current,
      nextActiveId: getActiveProfileId(),
    };
  }
  const remaining = current.filter((p) => p.id !== profileId);
  const activeId = getActiveProfileId();
  const nextActiveId =
    activeId === profileId ? remaining[0].id : activeId;
  try {
    localStorage.setItem(ACTIVE_PROFILE_STORAGE_KEY, nextActiveId);
  } catch {
    // Ignore
  }
  saveProfiles(remaining);
  clearProfileLocalStorage(target.id);
  return { deleted: target, remaining, nextActiveId };
}

export function buildProfilesManifest(
  profiles: PlannerProfile[] = getProfiles()
): ProfilesManifest {
  return {
    version: 1,
    profiles,
  };
}

export interface ReconcileProfilesResult {
  profiles: PlannerProfile[];
  removedIds: string[];
  activeWasRemoved: boolean;
  nextActiveId: string;
}

export function reconcileRemoteProfilesManifest(
  manifest: ProfilesManifest | null | undefined
): ReconcileProfilesResult {
  const current = getProfiles();
  const activeBefore = getActiveProfileId();

  if (
    !manifest ||
    !Array.isArray(manifest.profiles) ||
    manifest.profiles.length === 0
  ) {
    return {
      profiles: current,
      removedIds: [],
      activeWasRemoved: false,
      nextActiveId: activeBefore,
    };
  }
  const valid = manifest.profiles.filter(
    (p): p is PlannerProfile =>
      Boolean(p) &&
      typeof p.id === "string" &&
      typeof p.name === "string" &&
      typeof p.dataFile === "string"
  );
  if (valid.length === 0) {
    return {
      profiles: current,
      removedIds: [],
      activeWasRemoved: false,
      nextActiveId: activeBefore,
    };
  }

  const normalized = valid.map((p) => ({
    ...p,
    suffix: p.suffix ?? "",
    calendarFile: p.calendarFile || deriveCalendarCachePath(p.dataFile),
    createdAt: p.createdAt || "1970-01-01T00:00:00.000Z",
    updatedAt: p.updatedAt || "1970-01-01T00:00:00.000Z",
  }));

  const remoteIds = new Set(normalized.map((p) => p.id));
  const removedIds = current
    .filter((p) => p.id !== DEFAULT_PROFILE_ID && !remoteIds.has(p.id))
    .map((p) => p.id);

  const activeWasRemoved = !remoteIds.has(activeBefore);
  const nextActiveId = activeWasRemoved ? normalized[0].id : activeBefore;

  if (activeWasRemoved) {
    try {
      localStorage.setItem(ACTIVE_PROFILE_STORAGE_KEY, nextActiveId);
    } catch {
      // Ignore
    }
  }
  const saved = saveProfiles(normalized);
  for (const removedId of removedIds) {
    clearProfileLocalStorage(removedId);
  }
  return {
    profiles: saved,
    removedIds,
    activeWasRemoved,
    nextActiveId,
  };
}

export function applyRemoteProfilesManifest(
  manifest: ProfilesManifest | null | undefined
): PlannerProfile[] {
  return reconcileRemoteProfilesManifest(manifest).profiles;
}

export function subscribeProfiles(
  callback: (profiles: PlannerProfile[], activeProfileId: string) => void
): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => {
    callback(getProfiles(), getActiveProfileId());
  };
  window.addEventListener(PROFILES_CHANGED_EVENT, handler);
  window.addEventListener("storage", handler);
  return () => {
    window.removeEventListener(PROFILES_CHANGED_EVENT, handler);
    window.removeEventListener("storage", handler);
  };
}

export function buildEmptyProfilePayloads<TPrefs>(
  schemaVersion: number,
  preferences: TPrefs
) {
  const exportedAt = new Date().toISOString();
  return {
    dataPayload: {
      schema_version: schemaVersion,
      exported_at: exportedAt,
      tasks: [],
      week_images: [],
      local_events: [],
      note_pages: [],
      bucket_definitions: [],
      bucket_layouts: [],
      bucket_text_entries: [],
      mood_entries: [],
      date_counters: [],
      preferences,
    },
    cachePayload: {
      schema_version: schemaVersion,
      exported_at: exportedAt,
      events: [],
    },
  };
}
