import type { IExtensionContext, InstallerInstall, InstallerTest } from 'heybox-mod-api'
import {
  DINPUT8_CHAIN_RELPATH,
  ME2_CONFIG,
  SOTFS_CONFIG,
  parseDinput8ChainFragment,
  parseExternalDllFragment,
  parseManagedMe2Config,
  renderDinput8Chain,
  renderMe2Config,
  serializeDinput8ChainFragment,
  serializeExternalDllFragment,
} from './loader-config'

declare const require: any

export interface SoulsGame {
  appid: number
  name: string
  executable: string
  directory: string
  nexusDomain: string
  resourceDirectories: readonly string[]
  resourceFiles: readonly string[]
  loader: 'me2' | 'sotfs'
  launchMode?: 'dinput8' | 'launcher'
  seamlessCoop?: boolean
  gameNativeDlls?: readonly string[]
}

export const OVERRIDE_DIRECTORY = 'heybox-mods'
export const DLL_MODS_DIRECTORY = 'heybox-dll-mods'
export const LOADER_MARKER = 'heybox-souls-loader.json'
export const SEAMLESS_COOP_LAUNCHER = 'ersc_launcher.exe'
export const ME2_LAUNCHER_RELPATH = '.heybox-souls-loader/modengine2_launcher.exe'

const NON_DINPUT8_PROXY_MARKERS = new Set(['dxgi.dll', 'd3d11.dll', 'd3d9.dll', 'winmm.dll', 'version.dll'])
const ROOT_PROXY_MARKERS = new Set(['dinput8.dll', ...NON_DINPUT8_PROXY_MARKERS])
const COMPETING_LOADER_MARKERS = new Set(['modengine.ini', 'modengine.toml', 'modengine2.dll', 'modengine2_launcher.exe'])
const LOADER_RUNTIME_DLLS = new Set(['modengine2.dll', 'lua.dll'])
const DEFAULT_NATIVE_DLLS = new Set([
  'amd_ags_x64.dll',
  'bink2w64.dll',
  'eossdk-win64-shipping.dll',
  'oo2core_6_win64.dll',
  'steam_api64.dll',
  'fmod_event64.dll',
  'fmodex64.dll',
  'binkw64.dll',
])

type ArchiveFile = { source: string; path: string }
type CopyInstruction = {
  type: 'copy'
  source: string
  destination: string
  conflictPolicy?: 'overwrite'
  verification?: 'exists'
}
type GenerateFileInstruction = {
  type: 'generatefile'
  source?: string
  destination: string
  data: string
  conflictPolicy?: 'overwrite'
  verification?: 'exists'
}
type Instruction = CopyInstruction | GenerateFileInstruction

function archiveFiles(input: string[]): ArchiveFile[] {
  return input.filter(file => !/[\\/]$/.test(file)).map(source => {
    const path = source.replace(/\\/g, '/').replace(/^\.\//, '')
    const parts = path.split('/')
    if (!path || parts.some(part => !part || part === '.' || part === '..' || /[:\u0000-\u001f]/.test(part))) {
      throw new Error(`Unsafe archive path: ${source}`)
    }
    return { source, path }
  })
}

function parentPrefix(filePath: string): string {
  const index = filePath.lastIndexOf('/')
  return index >= 0 ? filePath.slice(0, index + 1) : ''
}

function fileBasename(filePath: string): string {
  return filePath.slice(filePath.lastIndexOf('/') + 1)
}

function seamlessCoopAnchor(files: ArchiveFile[], game: SoulsGame): string | undefined {
  if (!game.seamlessCoop) return undefined
  const launchers = files.filter(file => fileBasename(file.path).toLowerCase() === SEAMLESS_COOP_LAUNCHER)
  if (!launchers.length) return undefined
  const roots = [...new Set(launchers.map(file => parentPrefix(file.path)))]
  if (roots.length > 1) throw new Error('Multiple Seamless Co-op packages: select one package before installing')
  return roots[0]
}

function isCompetingLoaderArchive(files: ArchiveFile[]): boolean {
  return files.some(file => COMPETING_LOADER_MARKERS.has(fileBasename(file.path).toLowerCase()))
}

function hasLoaderMarker(files: ArchiveFile[]): boolean {
  return files.some(file => fileBasename(file.path).toLowerCase() === LOADER_MARKER)
}

function chainableDinput8Anchor(files: ArchiveFile[], game: SoulsGame): { prefix: string; dllFile: ArchiveFile } | undefined {
  if ((game.launchMode || 'dinput8') !== 'dinput8') return undefined
  if (hasLoaderMarker(files) || isCompetingLoaderArchive(files)) return undefined
  if (files.some(file => NON_DINPUT8_PROXY_MARKERS.has(fileBasename(file.path).toLowerCase()))) return undefined
  const dinputFiles = files.filter(file => fileBasename(file.path).toLowerCase() === 'dinput8.dll')
  if (!dinputFiles.length) return undefined
  const roots = [...new Set(dinputFiles.map(file => parentPrefix(file.path)))]
  if (roots.length > 1) throw new Error('Multiple dinput8.dll packages: select one package before installing')
  return { prefix: roots[0], dllFile: dinputFiles[0] }
}

function rootAnchor(files: ArchiveFile[], game?: SoulsGame): string | undefined {
  const loaderProfiles = files.filter(file => fileBasename(file.path).toLowerCase() === LOADER_MARKER)
  if (loaderProfiles.length) {
    const roots = [...new Set(loaderProfiles.map(file => parentPrefix(file.path)))]
    if (roots.length > 1) throw new Error('Multiple game-root packages: select one package before installing')
    return roots[0]
  }
  const markers = files.filter(file => ROOT_PROXY_MARKERS.has(fileBasename(file.path).toLowerCase()))
  const roots = [...new Set(markers.map(file => parentPrefix(file.path)))]
  if (roots.length > 1) throw new Error('Multiple game-root packages: select one package before installing')
  if (!roots.length) return undefined
  // Functional third-party dinput8.dll plugins on dinput8-mode games are isolated & chained instead of overwriting root dinput8.dll.
  if (game && chainableDinput8Anchor(files, game) !== undefined) return undefined
  return roots[0]
}

function resourceAnchor(files: ArchiveFile[], game: SoulsGame): string | undefined {
  const roots = new Set<string>()
  for (const file of files) {
    const parts = file.path.split('/')
    const index = parts.findIndex((part, i) => i < parts.length - 1
      ? game.resourceDirectories.includes(part.toLowerCase())
      : game.resourceFiles.includes(part.toLowerCase()))
    if (index >= 0) roots.add(parts.slice(0, index).join('/') + (index ? '/' : ''))
  }
  if (roots.size > 1) throw new Error('Multiple resource roots: select one variant before installing')
  return [...roots][0]
}

function isUserModDll(file: ArchiveFile, game: SoulsGame): boolean {
  const name = fileBasename(file.path).toLowerCase()
  if (!name.endsWith('.dll')) return false
  if (ROOT_PROXY_MARKERS.has(name) || LOADER_RUNTIME_DLLS.has(name) || DEFAULT_NATIVE_DLLS.has(name)) return false
  if (game.gameNativeDlls?.some(item => item.toLowerCase() === name)) return false
  return true
}

function commonDirectoryPrefix(paths: string[]): string {
  if (!paths.length) return ''
  const split = paths.map(p => p.split('/').filter(Boolean))
  const first = split[0]
  let len = 0
  while (len < first.length && split.every(parts => parts[len]?.toLowerCase() === first[len].toLowerCase())) {
    len++
  }
  return len ? `${first.slice(0, len).join('/')}/` : ''
}

function userDllAnchor(files: ArchiveFile[], game: SoulsGame): { prefix: string; entryDlls: ArchiveFile[] } | undefined {
  const dlls = files.filter(file => isUserModDll(file, game))
  if (!dlls.length) return undefined
  const byName = new Map<string, Set<string>>()
  for (const dll of dlls) {
    const key = fileBasename(dll.path).toLowerCase()
    const set = byName.get(key) || new Set<string>()
    set.add(parentPrefix(dll.path).toLowerCase())
    byName.set(key, set)
  }
  for (const dirs of byName.values()) {
    if (dirs.size > 1) throw new Error('Multiple DLL mod variants: select one variant before installing')
  }
  const dirPrefixes = [...new Set(dlls.map(dll => parentPrefix(dll.path)))]
  const prefix = commonDirectoryPrefix(dirPrefixes)
  const depths = dlls.map(dll => dll.path.slice(prefix.length).split('/').length)
  const minDepth = Math.min(...depths)
  const entryDlls = dlls.filter(dll => dll.path.slice(prefix.length).split('/').length === minDepth)
  return { prefix, entryDlls }
}

function sanitizeModSlug(input: string, fallback: string): string {
  const cleaned = String(input || '')
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/^[._-]+|[._-]+$/g, '')
    .slice(0, 48)
  return cleaned || fallback
}

function deriveDllModSlug(fallbackName: string, options?: unknown): string {
  const mod = (options as { mod?: { name?: string; modKey?: string } } | undefined)?.mod
  const fallback = sanitizeModSlug(fallbackName, 'dllmod')
  if (!mod?.modKey) return fallback
  const crypto = require('crypto')
  const suffix = crypto.createHash('sha256').update(String(mod.modKey)).digest('hex').slice(0, 8)
  return `${sanitizeModSlug(String(mod.name || fallback), fallback)}-${suffix}`
}

function copyTree(
  files: ArchiveFile[],
  prefix: string,
  destination: string,
  transform?: (target: string, file: ArchiveFile) => Partial<CopyInstruction> | undefined,
): CopyInstruction[] {
  const destinations = new Set<string>()
  return files.filter(file => file.path.startsWith(prefix)).map(file => {
    const target = destination + file.path.slice(prefix.length)
    const key = target.toLowerCase()
    if (destinations.has(key)) throw new Error(`Duplicate Windows destination: ${target}`)
    destinations.add(key)
    const extra = transform?.(target, file)
    return { type: 'copy' as const, source: file.source, destination: target, ...extra }
  })
}

function isResourceFile(file: ArchiveFile, prefix: string, game: SoulsGame): boolean {
  if (!file.path.startsWith(prefix)) return false
  const rel = file.path.slice(prefix.length)
  const parts = rel.split('/')
  if (parts.length > 1) return game.resourceDirectories.includes(parts[0].toLowerCase())
  return game.resourceFiles.includes(parts[0].toLowerCase())
}

export function createInstallers(game: SoulsGame) {
  const seamlessType = `${game.appid}-seamless-coop`
  const rootType = `${game.appid}-game-root`
  const dinput8ChainType = `${game.appid}-dinput8-chain`
  const hybridType = `${game.appid}-hybrid`
  const dllType = `${game.appid}-dll`
  const resourceType = `${game.appid}-resource`

  function classify(input: string[], gameId: number | string): 'seamless' | 'root' | 'dinput8-chain' | 'hybrid' | 'dll' | 'resource' | 'none' {
    if (Number(gameId) !== game.appid) return 'none'
    try {
      const files = archiveFiles(input)
      if (seamlessCoopAnchor(files, game) !== undefined) return 'seamless'
      if (rootAnchor(files, game) !== undefined) return 'root'
      const chain = chainableDinput8Anchor(files, game)
      const res = resourceAnchor(files, game)
      const dll = userDllAnchor(files, game)
      if (res !== undefined && (chain !== undefined || dll !== undefined)) return 'hybrid'
      if (chain !== undefined) return 'dinput8-chain'
      if (dll !== undefined) {
        const hasExe = files.some(file => fileBasename(file.path).toLowerCase().endsWith('.exe'))
        return hasExe ? 'none' : 'dll'
      }
      if (res !== undefined) return 'resource'
      return 'none'
    } catch {
      return 'none'
    }
  }

  const testSeamless: InstallerTest = (files, gameId) => ({ supported: classify(files, gameId) === 'seamless' })
  const testRoot: InstallerTest = (files, gameId) => ({ supported: classify(files, gameId) === 'root' })
  const testDinput8Chain: InstallerTest = (files, gameId) => ({ supported: classify(files, gameId) === 'dinput8-chain' })
  const testHybrid: InstallerTest = (files, gameId) => ({ supported: classify(files, gameId) === 'hybrid' })
  const testDll: InstallerTest = (files, gameId) => ({ supported: classify(files, gameId) === 'dll' })
  const testResources: InstallerTest = (files, gameId) => ({ supported: classify(files, gameId) === 'resource' })

  const installSeamless: InstallerInstall = input => {
    const files = archiveFiles(input)
    const prefix = seamlessCoopAnchor(files, game)
    if (prefix === undefined) throw new Error('No Seamless Co-op launcher found')
    const instructions: Instruction[] = copyTree(files, prefix, '', target => {
      if (/\.(?:ini|json|cfg|log)$/i.test(target)) return { verification: 'exists' }
      return undefined
    })
    const coopDll = instructions.find(item => item.type === 'copy' && item.destination.toLowerCase().endsWith('ersc.dll'))
    if (coopDll) {
      instructions.push({
        type: 'generatefile',
        source: '__heybox_me2_external_dlls__',
        destination: 'modengine.toml',
        data: serializeExternalDllFragment([coopDll.destination]),
        conflictPolicy: 'overwrite',
        verification: 'exists',
      })
    }
    return { instructions, modType: seamlessType }
  }

  const installRoot: InstallerInstall = input => {
    const files = archiveFiles(input)
    const prefix = rootAnchor(files, game)
    if (prefix === undefined) throw new Error('No game-root loader or proxy found')
    const instructions = copyTree(files, prefix, '', target => {
      const lower = target.toLowerCase()
      if (lower === 'modengine.toml' || lower === DINPUT8_CHAIN_RELPATH) {
        return { conflictPolicy: 'overwrite', verification: 'exists' }
      }
      return undefined
    })
    return { instructions, modType: rootType }
  }

  const installDinput8Chain: InstallerInstall = (input, _staging, options) => {
    const files = archiveFiles(input)
    const chain = chainableDinput8Anchor(files, game)
    if (!chain) throw new Error('No chainable third-party dinput8.dll plugin found')
    const folderHint = chain.prefix.replace(/\/$/, '').split('/').at(-1) || 'dinput8-plugin'
    const slug = deriveDllModSlug(folderHint, options)
    const baseDir = `${DLL_MODS_DIRECTORY}/${slug}/`
    const instructions: Instruction[] = copyTree(files, chain.prefix, baseDir, target => {
      if (/\.(?:ini|toml|json|cfg|txt|log)$/i.test(target)) return { verification: 'exists' }
      return undefined
    })
    const chainedDllRel = baseDir + chain.dllFile.path.slice(chain.prefix.length)
    instructions.push({
      type: 'generatefile',
      source: '__heybox_dinput8_chain__',
      destination: DINPUT8_CHAIN_RELPATH,
      data: serializeDinput8ChainFragment([chainedDllRel]),
      conflictPolicy: 'overwrite',
      verification: 'exists',
    })
    return { instructions, modType: dinput8ChainType }
  }

  const installDll: InstallerInstall = (input, _staging, options) => {
    const files = archiveFiles(input)
    if (rootAnchor(files, game) !== undefined) throw new Error('Install loader bundles with the game-root installer')
    const dllInfo = userDllAnchor(files, game)
    if (!dllInfo) throw new Error('No supported DLL mod layout found')
    const stem = fileBasename(dllInfo.entryDlls[0]?.path || 'dllmod').replace(/\.dll$/i, '')
    const slug = deriveDllModSlug(stem, options)
    const baseDir = `${DLL_MODS_DIRECTORY}/${slug}/`
    const instructions: Instruction[] = copyTree(files, dllInfo.prefix, baseDir, target => {
      if (/\.(?:ini|toml|json|cfg)$/i.test(target)) return { verification: 'exists' }
      return undefined
    })
    const externalDllPaths = dllInfo.entryDlls.map(dll => baseDir + dll.path.slice(dllInfo.prefix.length))
    instructions.push({
      type: 'generatefile',
      source: '__heybox_me2_external_dlls__',
      destination: 'modengine.toml',
      data: serializeExternalDllFragment(externalDllPaths),
      conflictPolicy: 'overwrite',
      verification: 'exists',
    })
    return { instructions, modType: dllType }
  }

  const installHybrid: InstallerInstall = (input, _staging, options) => {
    const files = archiveFiles(input)
    if (rootAnchor(files, game) !== undefined) throw new Error('Install loader bundles with the game-root installer')
    const resPrefix = resourceAnchor(files, game)
    const chain = chainableDinput8Anchor(files, game)
    const dllInfo = userDllAnchor(files, game)
    if (resPrefix === undefined || (!chain && !dllInfo)) {
      throw new Error('No supported hybrid Souls resource + DLL layout found')
    }
    const fallbackStem = chain
      ? (chain.prefix.replace(/\/$/, '').split('/').at(-1) || 'dinput8-hybrid')
      : fileBasename(dllInfo!.entryDlls[0]?.path || 'dllmod').replace(/\.dll$/i, '')
    const slug = deriveDllModSlug(fallbackStem, options)
    const dllBaseDir = `${DLL_MODS_DIRECTORY}/${slug}/`
    const resourceFiles = files.filter(file => isResourceFile(file, resPrefix, game))
    const resourceSourceSet = new Set(resourceFiles.map(file => file.source))
    const nonResourcePrefix = chain && dllInfo
      ? commonDirectoryPrefix([chain.prefix, dllInfo.prefix])
      : (chain ? chain.prefix : dllInfo!.prefix)
    const dllFiles = files.filter(file => !resourceSourceSet.has(file.source) && file.path.startsWith(nonResourcePrefix))
    const instructions: Instruction[] = [
      ...copyTree(resourceFiles, resPrefix, `${OVERRIDE_DIRECTORY}/`),
      ...copyTree(dllFiles, nonResourcePrefix, dllBaseDir, target => {
        if (/\.(?:ini|toml|json|cfg|txt|log)$/i.test(target)) return { verification: 'exists' }
        return undefined
      }),
    ]
    if (chain) {
      const chainedDllRel = dllBaseDir + chain.dllFile.path.slice(nonResourcePrefix.length)
      instructions.push({
        type: 'generatefile',
        source: '__heybox_dinput8_chain__',
        destination: DINPUT8_CHAIN_RELPATH,
        data: serializeDinput8ChainFragment([chainedDllRel]),
        conflictPolicy: 'overwrite',
        verification: 'exists',
      })
    }
    if (dllInfo) {
      const externalDllPaths = dllInfo.entryDlls.map(dll => dllBaseDir + dll.path.slice(nonResourcePrefix.length))
      instructions.push({
        type: 'generatefile',
        source: '__heybox_me2_external_dlls__',
        destination: 'modengine.toml',
        data: serializeExternalDllFragment(externalDllPaths),
        conflictPolicy: 'overwrite',
        verification: 'exists',
      })
    }
    return { instructions, modType: hybridType }
  }

  const installResources: InstallerInstall = input => {
    const files = archiveFiles(input)
    if (rootAnchor(files, game) !== undefined) throw new Error('Install loader bundles with the game-root installer')
    const prefix = resourceAnchor(files, game)
    if (prefix === undefined) throw new Error('No supported Souls resource layout found')
    return { instructions: copyTree(files, prefix, ''), modType: resourceType }
  }

  return {
    seamlessType,
    rootType,
    dinput8ChainType,
    hybridType,
    dllType,
    resourceType,
    testSeamless,
    testRoot,
    testDinput8Chain,
    testHybrid,
    testDll,
    testResources,
    installSeamless,
    installRoot,
    installDinput8Chain,
    installHybrid,
    installDll,
    installResources,
  }
}

export function requiredLoaderFiles(game: SoulsGame): string[] {
  if (game.loader !== 'me2') return ['dinput8.dll', LOADER_MARKER, 'modengine.ini']
  if (game.launchMode === 'launcher') {
    return [
      LOADER_MARKER,
      'modengine.toml',
      '.heybox-souls-loader/modengine2.dll',
      '.heybox-souls-loader/lua.dll',
      ME2_LAUNCHER_RELPATH,
    ]
  }
  return [
    'dinput8.dll',
    LOADER_MARKER,
    'modengine.toml',
    '.heybox-souls-loader/modengine2.dll',
    '.heybox-souls-loader/lua.dll',
  ]
}

export async function getLoaderStatus(context: IExtensionContext, game: SoulsGame, gamePath?: string) {
  const resolved = String(gamePath || (await context.api.util.GameStoreHelper.findByAppId(game.appid))?.gamePath || '')
  const join = context.api.util.path.join
  const directory = resolved ? join(resolved, game.directory) : ''
  const files = requiredLoaderFiles(game)
  const expectedLaunchMode = game.launchMode || 'dinput8'
  const checks = await Promise.all(files.map(async file => {
    if (!directory) return false
    try { return Boolean((await context.api.util.fs.stat(join(directory, file))).isFile) } catch { return false }
  }))
  let profileMatches = false
  let externalDlls: string[] = []
  if (directory && checks.every(Boolean)) {
    try {
      const [rawProfile, rawConfig] = await Promise.all([
        context.api.util.fs.readFile(join(directory, LOADER_MARKER), 'utf8'),
        context.api.util.fs.readFile(join(directory, game.loader === 'me2' ? 'modengine.toml' : 'modengine.ini'), 'utf8'),
      ])
      const profile = JSON.parse(String(rawProfile))
      const launchModeMatches = expectedLaunchMode === 'launcher'
        ? profile.launchMode === 'launcher'
        : (!profile.launchMode || profile.launchMode === 'dinput8')
      const configCheck = game.loader === 'me2'
        ? parseManagedMe2Config(String(rawConfig))
        : { valid: String(rawConfig).replace(/\r/g, '').trim() === SOTFS_CONFIG.trim(), externalDlls: [] }
      externalDlls = configCheck.externalDlls
      profileMatches = profile.schemaVersion === 1 && profile.appid === game.appid
        && profile.loader === game.loader && launchModeMatches
        && profile.overrideDirectory === OVERRIDE_DIRECTORY && configCheck.valid
      if (profileMatches) {
        const crypto = require('crypto')
        const binaries = files.filter(file => /\.(?:dll|exe)$/i.test(file))
        const hashes = await Promise.all(binaries.map(async file => {
          const expected = profile.payloadHashes?.[file]
          if (typeof expected !== 'string' || !/^[a-f0-9]{64}$/.test(expected)) return false
          const bytes = await context.api.util.fs.readFile(join(directory, file))
          return crypto.createHash('sha256').update(bytes).digest('hex') === expected
        }))
        profileMatches = hashes.every(Boolean)
      }
    } catch { /* A different loader/profile must not satisfy this deployment layout. */ }
  }
  const requirements = profileMatches ? [] : [{
    key: `souls-resource-loader-${game.appid}`,
    name: `${game.name} 资源加载前置（小黑盒配置）`,
    requirement: 'enabled',
    modType: `${game.appid}-game-root`,
    // No published Heybox Mod id exists yet. Keep the existing manual prerequisite flow.
    url: game.loader === 'me2' ? 'https://github.com/Cloudef/ModEngine2' : 'https://github.com/rainergeis/ModEngine-DS2-Compatible',
  }]
  return { installed: profileMatches, gamePath: resolved, externalDlls, requirements }
}

export async function getRequiredMods(context: IExtensionContext, game: SoulsGame, gamePath?: string) {
  const status = await getLoaderStatus(context, game, gamePath)
  return status.installed ? status : {
    ...status,
    code: 'EXTENSION_REQUIRED_MODS_MISSING',
    requirement: { code: 'EXTENSION_REQUIRED_MODS_MISSING', requirements: status.requirements },
  }
}

function normalizePathForCompare(value: string): string {
  return String(value || '').replace(/\\/g, '/').replace(/\/+/g, '/').replace(/^\.\//, '').toLowerCase()
}

function isTargetRelativeFile(
  targetPath: string,
  gamePath: string,
  game: SoulsGame,
  relFile: string,
  join: (...parts: string[]) => string,
): boolean {
  const normalizedTarget = normalizePathForCompare(targetPath)
  const expectedRel = normalizePathForCompare(game.directory ? `${game.directory}/${relFile}` : relFile)
  const expectedAbs = normalizePathForCompare(join(gamePath, game.directory, relFile))
  return normalizedTarget === expectedAbs || normalizedTarget === expectedRel
}

export function registerSoulsGame(context: IExtensionContext, game: SoulsGame): boolean {
  const installers = createInstallers(game)
  const target = `{gamePath}${game.directory ? `/${game.directory}` : ''}`
  const join = context.api.util.path.join
  const isLauncherMode = game.launchMode === 'launcher'

  context.registerGame({
    id: game.appid,
    name: game.name,
    executable: game.executable,
    requiredFiles: [game.executable],
    queryPath: async () => (await context.api.util.GameStoreHelper.findByAppId(game.appid))?.gamePath,
    environment: { SteamAPPId: String(game.appid) },
    details: { steamAppId: game.appid, nexusGameDomainName: game.nexusDomain },
    setup: (discovery: { path?: string }) => getRequiredMods(context, game, discovery?.path),
  })

  const register = (
    id: string,
    modTypePriority: number,
    installerPriority: number,
    destPath: string,
    test: InstallerTest,
    install: InstallerInstall,
    name: string,
  ) => {
    context.registerModType(
      id,
      modTypePriority,
      idArg => Number(idArg) === game.appid,
      () => destPath,
      input => Array.isArray(input) && (test(input.map(String), game.appid) as { supported: boolean }).supported,
      { name },
    )
    context.registerInstaller(id, installerPriority, test, install)
  }

  const guardWithPrerequisite = (install: InstallerInstall): InstallerInstall => async (files, staging, options) => {
    const status = await getRequiredMods(context, game)
    if (!status.installed) throw Object.assign(new Error('Souls resource loader prerequisite missing'), { result: status })
    return install(files, staging, options)
  }

  if (game.seamlessCoop) {
    register(installers.seamlessType, 40, 10, target, installers.testSeamless, installers.installSeamless, `${game.name} Seamless Co-op`)
  }
  register(installers.rootType, 30, 15, target, installers.testRoot, installers.installRoot, `${game.name} Loader / Root`)
  if (!isLauncherMode) {
    register(installers.dinput8ChainType, 28, 17, target, installers.testDinput8Chain, guardWithPrerequisite(installers.installDinput8Chain), `${game.name} Chained dinput8 Plugin`)
  }
  register(installers.hybridType, 25, 18, target, installers.testHybrid, guardWithPrerequisite(installers.installHybrid), `${game.name} Resources & DLL`)
  register(installers.dllType, 22, 19, target, installers.testDll, guardWithPrerequisite(installers.installDll), `${game.name} External DLL`)
  register(installers.resourceType, 20, 20, `${target}/${OVERRIDE_DIRECTORY}`, installers.testResources, guardWithPrerequisite(installers.installResources), `${game.name} Resources`)

  // Merge base modengine.toml + external DLL fragments, and dinput8-chain.txt fragments inside VFS transactions.
  const registerFileMerge = (context as unknown as {
    registerFileMerge?: (registration: {
      id: string
      test: (targetPath: string, gamePath: string) => boolean
      merge: (ctx: { files: Array<{ path: string }> }) => Promise<{ data: string }>
    }) => void
  }).registerFileMerge
  if (game.loader === 'me2' && typeof registerFileMerge === 'function') {
    registerFileMerge({
      id: `souls-me2-config-${game.appid}`,
      test: (targetPath, gamePath) => isTargetRelativeFile(targetPath, gamePath, game, 'modengine.toml', join),
      merge: async mergeContext => {
        const externalDlls: string[] = []
        for (const item of mergeContext.files) {
          const text = String(await context.api.util.fs.readFile(item.path, 'utf8'))
          const fragment = parseExternalDllFragment(text)
          if (fragment) externalDlls.push(...fragment)
        }
        return { data: renderMe2Config(externalDlls) }
      },
    })
    if (!isLauncherMode) {
      registerFileMerge({
        id: `souls-dinput8-chain-${game.appid}`,
        test: (targetPath, gamePath) => isTargetRelativeFile(targetPath, gamePath, game, DINPUT8_CHAIN_RELPATH, join),
        merge: async mergeContext => {
          const chainedDlls: string[] = []
          for (const item of mergeContext.files) {
            const text = String(await context.api.util.fs.readFile(item.path, 'utf8'))
            const fragment = parseDinput8ChainFragment(text)
            if (fragment) chainedDlls.push(...fragment)
          }
          return { data: renderDinput8Chain(chainedDlls) }
        },
      })
    }
  }

  // Register EAC-safe offline ModEngine 2 launcher & Seamless Co-op launcher tools when supported.
  const registerModTool = (context as unknown as {
    registerModTool?: (tool: {
      id: string
      title: string
      status?: (input: { gamePath: string; mods?: unknown[] }) => Promise<Record<string, unknown>>
      executable: (input: { gamePath: string }) => Promise<{ path: string; cwd?: string; args?: string[] }>
    }) => void
  }).registerModTool
  if (typeof registerModTool === 'function' && isLauncherMode) {
    registerModTool({
      id: `me2-offline-launch-${game.appid}`,
      title: 'ModEngine 2 离线启动',
      status: async input => {
        const status = await getLoaderStatus(context, game, input.gamePath)
        const gameDir = input.gamePath ? join(input.gamePath, game.directory) : ''
        let hasUnexpectedDinput8 = false
        if (gameDir) {
          try { hasUnexpectedDinput8 = Boolean((await context.api.util.fs.stat(join(gameDir, 'dinput8.dll'))).isFile) } catch { /* absent */ }
        }
        const dllSummary = status.externalDlls.length ? `已挂载 ${status.externalDlls.length} 个外部 DLL` : '仅启用结构化资源覆盖'
        const parts = status.installed
          ? [`离线模式启动（不修改 Steam EAC，${dllSummary}）`]
          : [`请先安装并启用 ${game.name} 资源加载前置`]
        if (hasUnexpectedDinput8) {
          parts.push('警告：游戏目录存在 dinput8.dll，通过 Steam 正常联网启动时可能触发 EAC 拦截')
        }
        return {
          installed: status.installed,
          attention: !status.installed || hasUnexpectedDinput8,
          message: parts.join('；'),
          outputs: status.externalDlls.map(name => ({ name, missing: false })),
        }
      },
      executable: async input => {
        const status = await getLoaderStatus(context, game, input.gamePath)
        if (!status.installed || !status.gamePath) {
          throw new Error(`请先安装并启用 ${game.name} 资源加载前置后再离线启动。`)
        }
        const gameDir = join(status.gamePath, game.directory)
        return {
          path: join(gameDir, ME2_LAUNCHER_RELPATH),
          cwd: gameDir,
          args: [
            '-t', 'er',
            '-p', join(status.gamePath, game.executable),
            '-c', join(gameDir, 'modengine.toml'),
            '--modengine-dll', join(gameDir, '.heybox-souls-loader/modengine2.dll'),
          ],
        }
      },
    })
  }

  if (typeof registerModTool === 'function' && game.seamlessCoop) {
    registerModTool({
      id: `seamless-coop-${game.appid}`,
      title: 'Seamless Co-op 启动器',
      status: async input => {
        const gameDir = input.gamePath ? join(input.gamePath, game.directory) : ''
        let installed = false
        if (gameDir) {
          try { installed = Boolean((await context.api.util.fs.stat(join(gameDir, SEAMLESS_COOP_LAUNCHER))).isFile) } catch { /* absent */ }
        }
        return {
          installed,
          attention: false,
          message: installed
            ? '可直接启动无缝联机（独立存档）；如需同时加载其他资源 Mod，请改用「ModEngine 2 离线启动」'
            : '尚未安装 Seamless Co-op Mod',
        }
      },
      executable: async input => {
        const gameDir = join(input.gamePath, game.directory)
        const launcherPath = join(gameDir, SEAMLESS_COOP_LAUNCHER)
        try {
          if (!(await context.api.util.fs.stat(launcherPath)).isFile) throw new Error('missing')
        } catch {
          throw new Error('尚未安装 Seamless Co-op，请先安装并启用无缝联机 Mod。')
        }
        return { path: launcherPath, cwd: gameDir, args: [] }
      },
    })
  }

  context.registerExtensionAction(game.appid, 'getExtensionRequiredMods', () => getRequiredMods(context, game))
  return true
}
