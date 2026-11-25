// Shared Mod Engine 2 config rendering & validation for Souls / Elden Ring.
// Enabled resource mods share one VFS-managed heybox-mods directory; external
// DLL mods contribute safe relative paths merged into external_dlls via VFS.
export const ME2_EXTERNAL_DLL_FRAGMENT_KEY = 'heyboxMe2ExternalDlls'

export function normalizeExternalDllPath(input: string): string | undefined {
  const normalized = String(input || '').replace(/\\/g, '/').replace(/^\.\//, '').trim()
  if (!normalized || normalized.startsWith('/') || /^[a-z]:/i.test(normalized)) return undefined
  const parts = normalized.split('/')
  if (parts.some(part => !part || part === '.' || part === '..' || /[:\u0000-\u001f]/.test(part))) return undefined
  if (!normalized.toLowerCase().endsWith('.dll')) return undefined
  return parts.join('\\')
}

export function renderMe2Config(externalDlls: readonly string[] = []): string {
  const seen = new Set<string>()
  const normalized: string[] = []
  for (const entry of externalDlls) {
    const valid = normalizeExternalDllPath(entry)
    if (!valid) continue
    const key = valid.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    normalized.push(valid)
  }
  const formatted = normalized.map(entry => JSON.stringify(entry)).join(', ')
  return `[modengine]
debug = false
crash_reporting = false
external_dll_discovery = false
external_dlls = [${formatted}]
script_roots = []

[extension.mod_loader]
enabled = true
load_loose_params = false
mods = [{ enabled = true, name = "heybox", path = "heybox-mods" }]

[extension.scylla_hide]
enabled = false
`
}

export function parseManagedMe2Config(rawConfig: string): { valid: boolean; externalDlls: string[] } {
  const normalized = String(rawConfig || '').replace(/\r/g, '').trim()
  const match = normalized.match(/^external_dlls = (\[[^\n]*\])$/m)
  if (!match) return { valid: false, externalDlls: [] }
  let parsed: unknown
  try {
    parsed = JSON.parse(match[1])
  } catch {
    return { valid: false, externalDlls: [] }
  }
  if (!Array.isArray(parsed)) return { valid: false, externalDlls: [] }
  const externalDlls: string[] = []
  for (const item of parsed) {
    if (typeof item !== 'string') return { valid: false, externalDlls: [] }
    const valid = normalizeExternalDllPath(item)
    if (!valid) return { valid: false, externalDlls: [] }
    externalDlls.push(valid)
  }
  const expected = renderMe2Config(externalDlls).trim()
  return { valid: normalized === expected, externalDlls }
}

export function serializeExternalDllFragment(externalDlls: readonly string[]): string {
  const valid = externalDlls.map(normalizeExternalDllPath).filter((item): item is string => Boolean(item))
  return `${JSON.stringify({ [ME2_EXTERNAL_DLL_FRAGMENT_KEY]: valid }, null, 2)}\n`
}

export function parseExternalDllFragment(raw: string): string[] | undefined {
  try {
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || !Array.isArray((parsed as Record<string, unknown>)[ME2_EXTERNAL_DLL_FRAGMENT_KEY])) {
      return undefined
    }
    return ((parsed as Record<string, unknown>)[ME2_EXTERNAL_DLL_FRAGMENT_KEY] as unknown[])
      .filter((item): item is string => typeof item === 'string')
      .map(normalizeExternalDllPath)
      .filter((item): item is string => Boolean(item))
  } catch {
    return undefined
  }
}

export const ME2_CONFIG = renderMe2Config([])

export const SOTFS_CONFIG = `[files]
loadLooseParams=0
loadUXMFiles=0
useModOverrideDirectory=1
cacheFilePaths=1
modOverrideDirectory=\\heybox-mods

[savefile]
useAlternateSaveFile=0

[misc]
chainDInput8DLLPath=
`
