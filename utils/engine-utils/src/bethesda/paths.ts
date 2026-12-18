import { execFile } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import type { IExtensionContext } from 'heybox-mod-api'
import { isDirectory, isRegularFile } from './files.js'
import type { BethesdaGameProfile, BethesdaStore } from './types.js'

export function normalizeBethesdaStore(platform?: string): BethesdaStore | undefined {
  const clean = String(platform || '').trim().toLowerCase()
  if (clean === 'steam' || clean === 'gog' || clean === 'epic' || clean === 'xbox') return clean
  return undefined
}

export async function detectBethesdaStore(
  gamePath?: string,
  activePlatform?: string,
): Promise<BethesdaStore> {
  const explicit = normalizeBethesdaStore(activePlatform)
  if (explicit) return explicit
  if (!gamePath) return 'steam'
  if (await isDirectory(path.join(gamePath, '.egstore'))) return 'epic'
  if (await isRegularFile(path.join(gamePath, 'appxmanifest.xml'))) return 'xbox'
  try {
    const entries = await fs.promises.readdir(gamePath)
    if (entries.some((name) => /^goggame-\d+\.info$/i.test(name))) return 'gog'
  } catch {
    // ignore missing or unreadable game directory
  }
  return 'steam'
}

const USER_SHELL_FOLDERS_KEY = 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\User Shell Folders'

let cachedWindowsShellFolders: { documents?: string; localAppData?: string } | null = null
let pendingWindowsShellFolders: Promise<{ documents?: string; localAppData?: string }> | null = null

export function clearBethesdaKnownFoldersCache(): void {
  cachedWindowsShellFolders = null
  pendingWindowsShellFolders = null
}

export function expandWindowsEnvVars(raw: string, env: NodeJS.ProcessEnv = process.env, homeDir = os.homedir()): string {
  return String(raw || '').replace(/%([^%]+)%/g, (match, varName: string) => {
    const key = String(varName || '').trim()
    if (!key) return match
    if (key.toUpperCase() === 'USERPROFILE') {
      const profile = env.USERPROFILE || homeDir
      if (profile) return profile
    }
    const exact = env[key]
    if (exact) return exact
    const ci = Object.keys(env).find((name) => name.toLowerCase() === key.toLowerCase())
    return ci && env[ci] ? String(env[ci]) : match
  })
}

function resolveRegistryFolderPath(raw: string | undefined): string | undefined {
  if (!raw) return undefined
  const expanded = expandWindowsEnvVars(raw.trim())
  if (!expanded || expanded.includes('%')) return undefined
  if (!path.win32.isAbsolute(expanded) && !path.posix.isAbsolute(expanded)) return undefined
  return path.normalize(expanded)
}

async function readWindowsUserShellFolders(): Promise<{ documents?: string; localAppData?: string }> {
  if (process.platform !== 'win32') return {}
  if (cachedWindowsShellFolders) return cachedWindowsShellFolders
  if (pendingWindowsShellFolders) return await pendingWindowsShellFolders

  pendingWindowsShellFolders = (async () => {
    const [regDocs, regLocal] = await Promise.all([
      readWindowsRegistryValue(USER_SHELL_FOLDERS_KEY, 'Personal').catch(() => undefined),
      readWindowsRegistryValue(USER_SHELL_FOLDERS_KEY, 'Local AppData').catch(() => undefined),
    ])
    const resolved = {
      ...(resolveRegistryFolderPath(regDocs) ? { documents: resolveRegistryFolderPath(regDocs) } : null),
      ...(resolveRegistryFolderPath(regLocal) ? { localAppData: resolveRegistryFolderPath(regLocal) } : null),
    }
    cachedWindowsShellFolders = resolved
    return resolved
  })()

  try {
    return await pendingWindowsShellFolders
  } finally {
    pendingWindowsShellFolders = null
  }
}

async function getDocumentsRoots(envKey?: string): Promise<string[]> {
  const specific = envKey ? String(process.env[envKey] || '').trim() : ''
  const shared = String(process.env.BETHESDA_DOCUMENTS_ROOT || '').trim()
  if (specific) return [path.resolve(specific)]
  if (shared) return [path.resolve(shared)]
  const shellFolders = await readWindowsUserShellFolders()
  if (shellFolders.documents) return [path.resolve(shellFolders.documents)]
  const candidates = [
    process.env.OneDrive ? path.join(process.env.OneDrive, 'Documents') : '',
    process.env.OneDriveCommercial ? path.join(process.env.OneDriveCommercial, 'Documents') : '',
    process.env.USERPROFILE ? path.join(process.env.USERPROFILE, 'Documents') : '',
    path.join(os.homedir(), 'Documents'),
  ]
  return Array.from(new Set(candidates.filter(Boolean).map((root) => path.resolve(root))))
}

async function getLocalAppDataRoots(envKey?: string): Promise<string[]> {
  const specific = envKey ? String(process.env[envKey] || '').trim() : ''
  const shared = String(process.env.BETHESDA_LOCALAPPDATA_ROOT || '').trim()
  if (specific) return [path.resolve(specific)]
  if (shared) return [path.resolve(shared)]
  const shellFolders = await readWindowsUserShellFolders()
  if (shellFolders.localAppData) return [path.resolve(shellFolders.localAppData)]
  const candidates = [
    process.env.LOCALAPPDATA || '',
    process.env.USERPROFILE ? path.join(process.env.USERPROFILE, 'AppData', 'Local') : '',
    path.join(os.homedir(), 'AppData', 'Local'),
  ]
  return Array.from(new Set(candidates.filter(Boolean).map((root) => path.resolve(root))))
}

export async function resolveMyGamesDir(profile: BethesdaGameProfile, gamePath?: string): Promise<string> {
  const store = await detectBethesdaStore(gamePath, profile.activeStoreOverride)
  const folder = profile.storeFolderOverrides?.[store]?.myGamesFolder || profile.myGamesFolder
  const roots = await getDocumentsRoots(profile.envDocumentsKey)
  if (roots.length === 1) return path.join(roots[0], 'My Games', folder)
  for (const root of roots) {
    const candidate = path.join(root, 'My Games', folder)
    if (await isDirectory(candidate)) return candidate
  }
  return path.join(roots[0], 'My Games', folder)
}

export async function resolveLocalAppDataDir(profile: BethesdaGameProfile, gamePath?: string): Promise<string> {
  const store = await detectBethesdaStore(gamePath, profile.activeStoreOverride)
  const folder = profile.storeFolderOverrides?.[store]?.localAppDataFolder || profile.localAppDataFolder
  const roots = await getLocalAppDataRoots(profile.envLocalAppDataKey)
  if (roots.length === 1) return path.join(roots[0], folder)
  for (const root of roots) {
    const candidate = path.join(root, folder)
    if (await isDirectory(candidate)) return candidate
  }
  return path.join(roots[0], folder)
}

export async function resolveArchiveInvalidationIniPath(profile: BethesdaGameProfile, gamePath?: string): Promise<string> {
  return path.join(await resolveMyGamesDir(profile, gamePath), profile.archiveInvalidationIni)
}

export async function resolvePrefsIniPath(profile: BethesdaGameProfile, gamePath?: string): Promise<string | undefined> {
  if (!profile.prefsIni) return undefined
  return path.join(await resolveMyGamesDir(profile, gamePath), profile.prefsIni)
}

export async function resolvePluginsTxtPath(profile: BethesdaGameProfile, gamePath?: string): Promise<string> {
  return path.join(await resolveLocalAppDataDir(profile, gamePath), 'plugins.txt')
}

export async function resolveLoadOrderTxtPath(profile: BethesdaGameProfile, gamePath?: string): Promise<string> {
  return path.join(await resolveLocalAppDataDir(profile, gamePath), 'loadorder.txt')
}

function decodeRegOutput(buffer: Buffer): string {
  const utf8 = buffer.toString('utf8')
  if (!utf8.includes('\uFFFD')) return utf8
  try {
    return new TextDecoder('gb18030').decode(buffer)
  } catch {
    return utf8
  }
}

export async function readWindowsRegistryValue(subKey: string, valueName: string): Promise<string | undefined> {
  if (process.platform !== 'win32' || !subKey || !valueName) return undefined
  const systemRoot = process.env.SystemRoot || process.env.windir || 'C:\\Windows'
  const regExe = path.win32.join(systemRoot, 'System32', 'reg.exe')
  const fullKey = subKey.startsWith('HKLM\\') || subKey.startsWith('HKCU\\')
    ? subKey
    : `HKLM\\${subKey.replace(/^\\+/, '')}`
  return await new Promise<string | undefined>((resolve) => {
    execFile(
      regExe,
      ['query', fullKey, '/v', valueName],
      { windowsHide: true, timeout: 5000, maxBuffer: 128 * 1024, encoding: 'buffer' },
      (error, stdout) => {
        if (error || !stdout) {
          resolve(undefined)
          return
        }
        const text = decodeRegOutput(Buffer.isBuffer(stdout) ? stdout : Buffer.from(stdout))
        const escaped = valueName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
        const pattern = new RegExp(`^\\s*${escaped}\\s+REG_(?:SZ|EXPAND_SZ)\\s+(.*?)\\s*$`, 'im')
        const match = pattern.exec(text)
        const value = match?.[1]?.trim().replace(/^"(.*)"$/, '$1')
        resolve(value || undefined)
      },
    )
  })
}

export async function discoverBethesdaGamePath(
  context: IExtensionContext,
  profile: BethesdaGameProfile,
  queryContext?: { platform?: string; gamePath?: string },
): Promise<string | undefined> {
  const injectedQueryPath = typeof queryContext?.gamePath === 'string' ? queryContext.gamePath.trim() : ''
  if (injectedQueryPath && await isDirectory(injectedQueryPath)) {
    return injectedQueryPath
  }

  const activePlatformCtx = (context as { platform?: { platform?: string; gamePath?: string } }).platform
  const injectedCtxPath = typeof activePlatformCtx?.gamePath === 'string' ? activePlatformCtx.gamePath.trim() : ''
  if (injectedCtxPath && await isDirectory(injectedCtxPath)) {
    return injectedCtxPath
  }

  const preferredPlatform = normalizeBethesdaStore(
    queryContext?.platform || activePlatformCtx?.platform || profile.activeStoreOverride,
  )

  const storeHelper = context.api?.util?.GameStoreHelper as
    | (IExtensionContext['api']['util']['GameStoreHelper'] & {
        findByStore?: (
          query: Array<
            | { store: 'steam'; appId: string | number }
            | { store: 'epic'; catalogNamespace?: string; appName?: string }
          >,
        ) => Promise<{ gamePath?: string } | null | undefined>
      })
    | undefined

  if (typeof storeHelper?.findByStore === 'function') {
    const steamQueries = [{ store: 'steam' as const, appId: profile.steamAppId }]
    const epicQueries = [
      ...(profile.epicCatalogNamespaces ?? []).map((catalogNamespace) => ({
        store: 'epic' as const,
        catalogNamespace,
      })),
      ...(profile.epicAppNames ?? []).map((appName) => ({
        store: 'epic' as const,
        appName,
      })),
    ]
    const orderedQueries = preferredPlatform === 'epic'
      ? [...epicQueries, ...steamQueries]
      : [...steamQueries, ...epicQueries]
    try {
      const found = await storeHelper.findByStore(orderedQueries)
      if (found?.gamePath && await isDirectory(found.gamePath)) {
        return found.gamePath
      }
    } catch {
      // Fall through to legacy lookup
    }
  }

  if (preferredPlatform !== 'epic') {
    try {
      const found = await context.api.util.GameStoreHelper.findByAppId(profile.steamAppId)
      if (found?.gamePath && await isDirectory(found.gamePath)) {
        return found.gamePath
      }
    } catch {
      // Fall through to registry lookup
    }
  }

  if (profile.registrySubKey && preferredPlatform !== 'epic') {
    const regPath = await readWindowsRegistryValue(
      profile.registrySubKey,
      profile.registryValueName || 'Installed Path',
    )
    if (regPath && await isRegularFile(path.join(regPath, profile.executable))) {
      return regPath
    }
  }
  return undefined
}

export function expandPathTemplate(template: string, gamePath: string): string {
  const expanded = template
    .replace(/%LOCALAPPDATA%/gi, process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local'))
    .replace(/%APPDATA%/gi, process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming'))
    .replace(/%PROGRAMFILES%/gi, process.env.ProgramFiles || 'C:\\Program Files')
    .replace(/%PROGRAMFILES\(X86\)%/gi, process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)')
  if (path.win32.isAbsolute(expanded) || path.posix.isAbsolute(expanded)) {
    return path.normalize(expanded)
  }
  return path.join(gamePath, expanded)
}
