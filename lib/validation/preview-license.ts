/**
 * Mock license activation for the Phase 0 paywall prototype.
 *
 * This is deliberately client-side only and clearly labelled as a preview:
 * no payment is taken and no entitlement is enforced. Phase 1 replaces it
 * with a real license key validated by the entitlement API.
 */

export const PAYWALL_PREVIEW_STORAGE_KEY = "querypath:paywall-preview:v1";
export const PREVIEW_LICENSE_EXAMPLE = "QP-DEMO-2026";

export type PreviewLicense = {
  key: string;
  activatedAt: string;
};

type StoredPreview = {
  version: 1;
  license: PreviewLicense;
};

export type LicenseValidation =
  | { ok: true; key: string }
  | { ok: false; error: string };

export function normalizeLicenseKey(raw: string): string {
  return raw.trim().toUpperCase();
}

export function validatePreviewLicenseKey(raw: string): LicenseValidation {
  const key = normalizeLicenseKey(raw);
  if (!/^[A-Z0-9][A-Z0-9-]{5,63}$/.test(key)) {
    return {
      ok: false,
      error: `Enter a license key (for example, ${PREVIEW_LICENSE_EXAMPLE}).`,
    };
  }
  return { ok: true, key };
}

export function parseStoredPreviewLicense(raw: string | null): PreviewLicense | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    const record = parsed as Record<string, unknown>;
    if (record.version !== 1 || !record.license || typeof record.license !== "object") {
      return null;
    }
    const license = record.license as Record<string, unknown>;
    if (typeof license.key !== "string" || typeof license.activatedAt !== "string") {
      return null;
    }
    return { key: license.key, activatedAt: license.activatedAt };
  } catch {
    return null;
  }
}

function storage(): Storage | null {
  try {
    if (typeof window !== "undefined" && window.localStorage) return window.localStorage;
  } catch {
    // Storage can be blocked (private mode, sandboxed frames).
  }
  return null;
}

function readStoredLicense(): PreviewLicense | null {
  const store = storage();
  if (!store) return null;
  try {
    return parseStoredPreviewLicense(store.getItem(PAYWALL_PREVIEW_STORAGE_KEY));
  } catch {
    return null;
  }
}

function writeStoredLicense(license: PreviewLicense | null): void {
  const store = storage();
  if (!store) return;
  try {
    if (license === null) {
      store.removeItem(PAYWALL_PREVIEW_STORAGE_KEY);
    } else {
      const payload: StoredPreview = { version: 1, license };
      store.setItem(PAYWALL_PREVIEW_STORAGE_KEY, JSON.stringify(payload));
    }
  } catch {
    // A blocked storage only affects persistence across reloads, not the preview state.
  }
}

let cache: PreviewLicense | null | undefined;
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of Array.from(listeners)) listener();
}

export function subscribePreviewLicense(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getPreviewLicenseServerSnapshot(): PreviewLicense | null {
  return null;
}

export function getPreviewLicenseSnapshot(): PreviewLicense | null {
  if (cache === undefined) cache = readStoredLicense();
  return cache;
}

export function activatePreviewLicense(
  rawKey: string,
  now: Date = new Date(),
): { ok: true; license: PreviewLicense } | { ok: false; error: string } {
  const validation = validatePreviewLicenseKey(rawKey);
  if (!validation.ok) return validation;
  const license: PreviewLicense = { key: validation.key, activatedAt: now.toISOString() };
  cache = license;
  writeStoredLicense(license);
  emit();
  return { ok: true, license };
}

export function resetPreviewLicense(): void {
  cache = null;
  writeStoredLicense(null);
  emit();
}

/** Test helper: forgets the cached read so a fresh storage stub is honored. */
export function resetPreviewLicenseCache(): void {
  cache = undefined;
}
