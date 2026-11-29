import { getProfileStorageKey } from "./profiles";

export type ContentFontSize = "S" | "M" | "L";

const CONTENT_FONT_SIZE_KEY = "hobo_content_font_size";

const SCALE_BY_SIZE: Record<ContentFontSize, number> = {
  S: 1,
  M: 1.1,
  L: 1.2,
};

export function normalizeContentFontSize(val: unknown): ContentFontSize {
  if (val === "M" || val === "L") return val;
  return "S";
}

export function getSavedContentFontSize(): ContentFontSize {
  try {
    return normalizeContentFontSize(
      localStorage.getItem(getProfileStorageKey(CONTENT_FONT_SIZE_KEY))
    );
  } catch {
    return "S";
  }
}

export function getScaleForContentFontSize(size: ContentFontSize): number {
  return SCALE_BY_SIZE[size] ?? 1;
}

export function applyContentFontSize(size: ContentFontSize): void {
  if (typeof document === "undefined") return;
  const scale = getScaleForContentFontSize(normalizeContentFontSize(size));
  document.documentElement.style.setProperty(
    "--hobo-content-scale",
    String(scale)
  );
}

export function saveContentFontSize(size: ContentFontSize): ContentFontSize {
  const normalized = normalizeContentFontSize(size);
  try {
    localStorage.setItem(getProfileStorageKey(CONTENT_FONT_SIZE_KEY), normalized);
  } catch {
    // Ignore storage errors
  }
  applyContentFontSize(normalized);
  return normalized;
}

export function initContentFontSizeOnBoot(): void {
  applyContentFontSize(getSavedContentFontSize());
}
