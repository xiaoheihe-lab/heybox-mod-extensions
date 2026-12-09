export const MODPATHS_MANIFEST_NAME = '.heybox-mewgenics-modpaths.json'
export const DLLS_MANIFEST_NAME = '.heybox-mewgenics-dlls.json'
export const MODPATHS_MANIFEST_RELPATH = `mods/${MODPATHS_MANIFEST_NAME}`
export const DLLS_MANIFEST_RELPATH = `mods/${DLLS_MANIFEST_NAME}`

export interface ModPathEntry {
  name: string
  hasModInfo: boolean
}

export interface ModPathsManifest {
  schemaVersion: 1
  mods: ModPathEntry[]
}

export interface DllsManifest {
  schemaVersion: 1
  dlls: string[]
}

/** Natural string comparison supporting Chinese numeric prefixes like `3npc类` before `10家具类`. */
export function naturalCompare(a: string, b: string): number {
  return a.localeCompare(b, 'zh-CN', { numeric: true, sensitivity: 'base' }) || a.localeCompare(b)
}

function isSafeSingleSegment(name: unknown): name is string {
  if (typeof name !== 'string' || !name || name === '.' || name === '..') return false
  return !/[\\/:*?"<>|\u0000-\u001f]/.test(name)
}

/** Serializes a fragment of `-modpaths` folder entries for VFS merge. */
export function serializeModPathsFragment(mods: readonly ModPathEntry[]): string {
  const payload: ModPathsManifest = {
    schemaVersion: 1,
    mods: mods
      .filter(entry => isSafeSingleSegment(entry.name))
      .map(entry => ({ name: entry.name, hasModInfo: Boolean(entry.hasModInfo) })),
  }
  return `${JSON.stringify(payload, null, 2)}\n`
}

/** Parses a modpaths manifest or fragment safely, returning valid entries. */
export function parseModPathsManifest(raw: string): ModPathEntry[] {
  try {
    const parsed = JSON.parse(raw) as Partial<ModPathsManifest>
    if (parsed?.schemaVersion !== 1 || !Array.isArray(parsed.mods)) return []
    const result: ModPathEntry[] = []
    for (const item of parsed.mods) {
      if (item && typeof item === 'object' && isSafeSingleSegment((item as ModPathEntry).name)) {
        result.push({
          name: (item as ModPathEntry).name,
          hasModInfo: Boolean((item as ModPathEntry).hasModInfo),
        })
      }
    }
    return result
  } catch {
    return []
  }
}

/** Merges multiple modpaths manifest fragments into a deduplicated, naturally sorted manifest. */
export function mergeModPathsFragments(fragments: readonly string[]): string {
  const byKey = new Map<string, ModPathEntry>()
  for (const raw of fragments) {
    for (const entry of parseModPathsManifest(raw)) {
      const key = entry.name.toLowerCase()
      const existing = byKey.get(key)
      if (existing) {
        existing.hasModInfo = existing.hasModInfo || entry.hasModInfo
      } else {
        byKey.set(key, { ...entry })
      }
    }
  }
  const merged = [...byKey.values()].sort((a, b) => naturalCompare(a.name, b.name))
  return serializeModPathsFragment(merged)
}

/** Serializes a fragment of DLL mod filenames for VFS merge. */
export function serializeDllsFragment(dlls: readonly string[]): string {
  const payload: DllsManifest = {
    schemaVersion: 1,
    dlls: dlls.filter(isSafeSingleSegment),
  }
  return `${JSON.stringify(payload, null, 2)}\n`
}

/** Parses a DLL manifest or fragment safely, returning valid filenames. */
export function parseDllsManifest(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw) as Partial<DllsManifest>
    if (parsed?.schemaVersion !== 1 || !Array.isArray(parsed.dlls)) return []
    return parsed.dlls.filter(isSafeSingleSegment)
  } catch {
    return []
  }
}

/** Merges multiple DLL manifest fragments into a deduplicated, naturally sorted manifest. */
export function mergeDllsFragments(fragments: readonly string[]): string {
  const byKey = new Map<string, string>()
  for (const raw of fragments) {
    for (const dll of parseDllsManifest(raw)) {
      const key = dll.toLowerCase()
      if (!byKey.has(key)) byKey.set(key, dll)
    }
  }
  const merged = [...byKey.values()].sort(naturalCompare)
  return serializeDllsFragment(merged)
}
