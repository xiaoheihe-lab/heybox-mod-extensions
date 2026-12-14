import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import {
  registerFomodInstaller,
  type FomodFileState,
  type FomodOutputInstruction,
  type ResolvedFomodDependencies,
} from '@heybox-mod-extensions/fomod-utils'
import { isJunkArchiveEntry, normalizeArchiveEntryPath, normalizeSlash } from './files.js'
import { resolveMyGamesDir } from './paths.js'
import {
  detectInstalledScriptExtenderDlls,
  readInstalledScriptExtenderVersion,
  readPeFileVersion,
} from './peVersion.js'
import { isPluginFilename, readDiskPluginOrder, readNativePlugins } from './plugins.js'
import type { BethesdaGameProfile, BethesdaModTypeIds, BethesdaRuntime } from './types.js'

export interface BethesdaCopyInstruction {
  type: 'copy'
  source: string
  destination: string
  verification?: 'exists'
  conflictPolicy?: 'overwrite'
}

export interface BethesdaInstallerResult {
  instructions: Array<BethesdaCopyInstruction | Record<string, unknown>>
  modTypeId?: string
  modType?: string
}

export interface ArchiveEntry {
  source: string
  relative: string
  segments: string[]
  lowerSegments: string[]
  baseLower: string
  extLower: string
}

const DEFAULT_FOMM_VERSION = '0.65.21'
const INSTALL_CANCELLED = '用户取消安装'
const ARCHIVE_ROOT_CANCELLED_CODE = 'ARCHIVE_ROOT_CANCELLED'

export interface BethesdaStoredArchiveRoot {
  schemaVersion: 1
  filesFingerprint: string
  prefix: string
  targetId: 'data' | 'gameRoot'
  selectedFiles?: string[]
}

export interface BethesdaArchiveRootSelection {
  prefix: string
  targetId: 'data' | 'gameRoot'
  selectedFiles?: string[]
}

export interface BethesdaInstallOptions {
  mod?: { modKey?: string; name?: string; version?: string }
  storedArchiveRoot?: unknown
  [key: string]: unknown
}

function createInstallCancelledError(): Error & { code: string } {
  return Object.assign(new Error(INSTALL_CANCELLED), { code: ARCHIVE_ROOT_CANCELLED_CODE })
}

export const BETHESDA_STOP_FOLDERS = new Set([
  'meshes',
  'textures',
  'scripts',
  'interface',
  'sound',
  'music',
  'strings',
  'materials',
  'shaders',
  'shadersfx',
  'video',
  'fonts',
  'menus',
  'facegen',
  'distantlod',
  'lodsettings',
  'lsdata',
  'trees',
  'grass',
  'seq',
  'vis',
  'dialogueviews',
  'source',
  'tools',
  'calientetools',
  'skse',
  'f4se',
  'fose',
  'mcm',
  'netscriptframework',
  'nemesis_engine',
  'pandora_behaviour_engine',
  'skypatcher',
  'baseobjectswapper',
  'kid',
  'spid',
  'obody',
  'asi',
  'prisma',
  'lightplacer',
  'edit scripts',
  'f4se_plugins',
])

const DATA_ROOT_FILE_EXTENSIONS = new Set([
  '.esp',
  '.esm',
  '.esl',
  '.bsa',
  '.ba2',
  '.pex',
  '.psc',
  '.swf',
  '.nif',
  '.dds',
  '.hkx',
  '.bgsm',
  '.bgem',
  '.fuz',
  '.xwm',
  '.tri',
  '.egm',
  '.lod',
  '.bto',
  '.btr',
  '.seq',
])

const ENB_EXACT_FILENAMES = new Set([
  'enbseries.ini',
  'enblocal.ini',
  'd3dcompiler_46e.dll',
  'reshade.ini',
  'enbinjector.exe',
  'enbinjector.ini',
])

const ENB_FOLDERS = new Set([
  'enbseries',
  'enbcache',
  'reshade-shaders',
])

const ROOT_INJECTOR_FILENAMES = new Set([
  'd3dx9_42.dll',
  'tbb.dll',
  'tbbmalloc.dll',
  'tbb12.dll',
  'iphlpapi.dll',
  'xse pluginpreloader.xml',
  'bink2w64.dll',
  'binkw64.dll',
  'binkw32.dll',
  'dinput8.dll',
  'winhttp.dll',
  'version.dll',
  'dxgi.dll',
  'd3d11.dll',
  'd3d9.dll',
  'xinput1_3.dll',
  'steam_api64.dll',
  'steam_api.dll',
])

const XSE_COMPANION_EXTENSIONS = new Set([
  '.dll',
  '.ini',
  '.toml',
  '.json',
  '.yaml',
  '.yml',
  '.pdb',
  '.cfg',
  '.txt',
  '.bin',
  '.xml',
  '.log',
])

const STRIP_DOC_EXTENSIONS = new Set([
  '.txt',
  '.md',
  '.rtf',
  '.pdf',
  '.url',
  '.html',
  '.htm',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.gif',
])

const SPECIAL_DATA_INI_PATTERN = /(?:_distr|_kid|_swap|_flm|_spid|_bos|_obody|_skypatcher)\.ini$/i

export function parseArchiveEntries(files: string[]): ArchiveEntry[] {
  const entries: ArchiveEntry[] = []
  const seen = new Set<string>()
  for (const raw of files) {
    const relative = normalizeArchiveEntryPath(raw)
    if (!relative || isJunkArchiveEntry(relative)) continue
    const key = relative.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    const segments = relative.split('/')
    const lowerSegments = segments.map((segment) => segment.toLowerCase())
    const baseLower = lowerSegments[lowerSegments.length - 1] || ''
    const dot = baseLower.lastIndexOf('.')
    const extLower = dot >= 0 ? baseLower.slice(dot) : ''
    entries.push({ source: raw, relative, segments, lowerSegments, baseLower, extLower })
  }
  return entries
}

function getStopFolders(profile: BethesdaGameProfile): Set<string> {
  const set = new Set(BETHESDA_STOP_FOLDERS)
  set.add(profile.scriptExtender.dataFolder.toLowerCase())
  for (const extra of profile.extraStopFolders || []) {
    set.add(extra.toLowerCase())
  }
  return set
}

function getIgnoreConflictSet(profile: BethesdaGameProfile): Set<string> {
  return new Set((profile.ignoreConflictFilenames || []).map((name) => name.toLowerCase()))
}

function getMergeableIniSet(profile: BethesdaGameProfile): Set<string> {
  const names = profile.mergeableIniNames || [profile.archiveInvalidationIni, profile.prefsIni].filter(Boolean) as string[]
  return new Set(names.map((name) => name.toLowerCase()))
}

function makeCopy(
  source: string,
  destination: string,
  ignoreConflictSet: ReadonlySet<string>,
  options?: { mutable?: boolean; overwrite?: boolean },
): BethesdaCopyInstruction {
  const baseLower = path.posix.basename(normalizeSlash(destination)).toLowerCase()
  const overwrite = options?.overwrite || ignoreConflictSet.has(baseLower)
  return {
    type: 'copy',
    source,
    destination,
    ...(options?.mutable ? { verification: 'exists' as const } : null),
    ...(overwrite ? { conflictPolicy: 'overwrite' as const } : null),
  }
}

function isKnownRootFilePath(relPath: string, profile: BethesdaGameProfile): boolean {
  const normalized = normalizeSlash(relPath).replace(/^\/+/, '')
  const segments = normalized.split('/').filter(Boolean)
  if (segments.length === 0) return false
  const firstLower = segments[0].toLowerCase()
  const baseLower = segments[segments.length - 1].toLowerCase()
  if (ENB_FOLDERS.has(firstLower)) return true
  if (segments.length === 1) {
    if (baseLower === profile.scriptExtender.loaderExe.toLowerCase()) return true
    if (baseLower.startsWith(profile.scriptExtender.dllPrefix.toLowerCase()) && baseLower.endsWith('.dll')) return true
    if (ENB_EXACT_FILENAMES.has(baseLower)) return true
    if (ROOT_INJECTOR_FILENAMES.has(baseLower)) return true
  }
  return false
}

function normalizeDataRelativePath(relPath: string): string {
  const clean = normalizeSlash(relPath).replace(/^(\.\/|\/)+/, '')
  if (/^data\//i.test(clean)) {
    return `Data/${clean.slice(5)}`
  }
  return `Data/${clean}`
}

function normalizeExtenderVersionForFomod(rawVersion: string | undefined, profile: BethesdaGameProfile): string | undefined {
  if (!rawVersion) return undefined
  // SKSE64 / SKSE loader PE FileVersion encodes 2.2.6 as 0.2.2.6 (leading 0 major).
  if (profile.scriptExtender.fomodTag === 'skse' && rawVersion.startsWith('0.')) {
    return rawVersion.slice(2)
  }
  return rawVersion
}

async function fileExistsCaseInsensitive(targetPath: string): Promise<boolean> {
  try {
    return (await fs.promises.stat(targetPath)).isFile()
  } catch {
    // Fallback for case-sensitive filesystems or differing casing in FOMOD XML
    try {
      const dir = path.dirname(targetPath)
      const expected = path.basename(targetPath).toLowerCase()
      const entries = await fs.promises.readdir(dir)
      return entries.some((name) => name.toLowerCase() === expected)
    } catch {
      return false
    }
  }
}

export async function resolveBethesdaFomodDependencies(
  profile: BethesdaGameProfile,
  gamePath: string | undefined,
  filePaths: string[],
): Promise<ResolvedFomodDependencies> {
  const files: Record<string, FomodFileState> = {}
  if (!gamePath) {
    for (const filePath of filePaths) files[filePath] = 'Missing'
    return { files, fommVersion: DEFAULT_FOMM_VERSION }
  }

  const [nativePlugins, diskOrder, gameVersion, rawExtenderVersion, extenderDlls] = await Promise.all([
    readNativePlugins(profile, gamePath),
    readDiskPluginOrder(profile, gamePath),
    readPeFileVersion(path.join(gamePath, profile.executable)),
    readInstalledScriptExtenderVersion(gamePath, profile.scriptExtender.loaderExe),
    detectInstalledScriptExtenderDlls(gamePath, profile.scriptExtender.dllPrefix),
  ])
  const nativeSet = new Set(nativePlugins)
  const dataDir = path.join(gamePath, 'Data')

  let dataEntriesLower: Set<string> | undefined
  try {
    const names = await fs.promises.readdir(dataDir)
    dataEntriesLower = new Set(names.map((name) => name.toLowerCase()))
  } catch {
    dataEntriesLower = new Set()
  }

  for (const requested of filePaths) {
    const clean = normalizeSlash(requested).replace(/^(\.\/|\/)+/, '')
    if (!clean) {
      files[requested] = 'Missing'
      continue
    }
    const strippedData = /^data\//i.test(clean) ? clean.slice(5) : clean
    const isTopLevelDataFile = !strippedData.includes('/')
    const lowerName = strippedData.toLowerCase()

    let existsInData = false
    if (isTopLevelDataFile) {
      existsInData = dataEntriesLower.has(lowerName)
    } else {
      existsInData = await fileExistsCaseInsensitive(path.join(dataDir, ...strippedData.split('/')))
    }

    if (existsInData) {
      if (isTopLevelDataFile && isPluginFilename(strippedData, profile.supportsEsl)) {
        if (nativeSet.has(lowerName)) {
          files[requested] = 'Active'
        } else if (diskOrder.enabledByKey.get(lowerName) === true) {
          files[requested] = 'Active'
        } else {
          files[requested] = 'Inactive'
        }
      } else {
        files[requested] = 'Active'
      }
      continue
    }

    // Fallback: check directly under game root (e.g. f4se_loader.exe / skse64_loader.exe / d3d11.dll)
    const existsInRoot = await fileExistsCaseInsensitive(path.join(gamePath, ...clean.split('/')))
    files[requested] = existsInRoot ? 'Active' : 'Missing'
  }

  let extenderVersion = normalizeExtenderVersionForFomod(rawExtenderVersion, profile)
  if (!extenderVersion) {
    const loaderExists = await fileExistsCaseInsensitive(path.join(gamePath, profile.scriptExtender.loaderExe))
    if (loaderExists || extenderDlls.length > 0) {
      extenderVersion = profile.scriptExtender.fomodTag === 'skse' ? '2.0.0' : '0.6.0'
    }
  }

  // Legacy FOMM schemas use <foseDependency> generically across Bethesda games; populate both tag and fose.
  // Always return an object (empty when not installed) so FOMOD extenderVersion checks evaluate to false when missing.
  const extenderVersions: Record<string, string> = extenderVersion
    ? { [profile.scriptExtender.fomodTag]: extenderVersion, fose: extenderVersion }
    : {}

  return {
    files,
    ...(gameVersion ? { gameVersion } : null),
    fommVersion: DEFAULT_FOMM_VERSION,
    extenderVersions,
  }
}

export function transformBethesdaFomodInstructions(
  instructions: FomodOutputInstruction[],
  profile: BethesdaGameProfile,
  myGamesDir?: string,
): Array<BethesdaCopyInstruction | Record<string, unknown>> {
  const ignoreConflictSet = getIgnoreConflictSet(profile)
  const mergeableInis = getMergeableIniSet(profile)
  const output: Array<BethesdaCopyInstruction | Record<string, unknown>> = []

  for (const instruction of instructions) {
    if (instruction.type !== 'copy') {
      output.push(instruction)
      continue
    }
    const rawDest = normalizeSlash(instruction.destination).replace(/^(\.\/|\/)+/, '')
    if (!rawDest) continue

    // Explicit Root/ convention inside FOMOD -> game root
    if (/^root\//i.test(rawDest)) {
      const rootDest = rawDest.slice(5)
      if (rootDest) output.push(makeCopy(instruction.source, rootDest, ignoreConflictSet))
      continue
    }

    // Known game-root files (ENB, ReShade, Script Extender, proxy DLLs)
    if (isKnownRootFilePath(rawDest, profile)) {
      const mutable = /\.(?:ini|toml|xml)$/i.test(rawDest)
      output.push(makeCopy(instruction.source, rawDest, ignoreConflictSet, { mutable }))
      continue
    }

    // Standalone My Games INI (e.g. Fallout4Custom.ini / SkyrimCustom.ini)
    if (myGamesDir && !rawDest.includes('/') && mergeableInis.has(rawDest.toLowerCase())) {
      output.push(makeCopy(
        instruction.source,
        path.join(myGamesDir, rawDest),
        ignoreConflictSet,
        { mutable: true, overwrite: true },
      ))
      continue
    }

    // Standard Bethesda FOMOD targets Data/ (avoid double Data/Data/ prefix)
    output.push(makeCopy(instruction.source, normalizeDataRelativePath(rawDest), ignoreConflictSet))
  }

  return output
}

// --- 1. Script Extender Installer (F4SE / SKSE64 / SKSE) ---

export function isScriptExtenderArchive(files: string[], profile: BethesdaGameProfile): boolean {
  const loaderLower = profile.scriptExtender.loaderExe.toLowerCase()
  return parseArchiveEntries(files).some((entry) => entry.baseLower === loaderLower)
}

export function buildScriptExtenderInstructions(
  files: string[],
  profile: BethesdaGameProfile,
): BethesdaCopyInstruction[] {
  const entries = parseArchiveEntries(files)
  const loaderLower = profile.scriptExtender.loaderExe.toLowerCase()
  const loaders = entries
    .filter((entry) => entry.baseLower === loaderLower)
    .sort((a, b) => a.segments.length - b.segments.length)
  if (loaders.length === 0) return []

  const rootSegments = loaders[0].lowerSegments.slice(0, -1)
  const ignoreConflictSet = getIgnoreConflictSet(profile)
  const instructions: BethesdaCopyInstruction[] = []

  for (const entry of entries) {
    if (entry.lowerSegments.length <= rootSegments.length) continue
    if (!rootSegments.every((seg, idx) => entry.lowerSegments[idx] === seg)) continue

    const relSegments = entry.segments.slice(rootSegments.length)
    const firstLower = relSegments[0].toLowerCase()
    if (firstLower === 'src') continue

    if (firstLower === 'data') {
      const dest = `Data/${relSegments.slice(1).join('/')}`
      if (relSegments.length > 1) {
        instructions.push(makeCopy(entry.source, dest, ignoreConflictSet))
      }
      continue
    }

    // Keep runtime loader/DLL/config files at game root, skip bundled documentation .txt files.
    if (relSegments.length === 1 && /\.(?:exe|dll|ini|toml|xml)$/i.test(entry.baseLower)) {
      instructions.push(makeCopy(entry.source, relSegments[0], ignoreConflictSet))
    }
  }

  return instructions
}

// --- 2. ENB / ReShade Installer ---

export function isEnbArchive(files: string[]): boolean {
  const entries = parseArchiveEntries(files)
  return entries.some((entry) => (
    ENB_EXACT_FILENAMES.has(entry.baseLower)
    || entry.lowerSegments.slice(0, -1).some((seg) => ENB_FOLDERS.has(seg))
  ))
}

export function buildEnbInstructions(
  files: string[],
  profile: BethesdaGameProfile,
): BethesdaCopyInstruction[] {
  const entries = parseArchiveEntries(files)
  const ignoreConflictSet = getIgnoreConflictSet(profile)

  // Official ENBSeries archives ship both WrapperVersion/ and InjectorVersion/; prefer WrapperVersion/.
  const wrapperMarker = entries.find((entry) => entry.lowerSegments.includes('wrapperversion'))
  let selectedEntries = entries
  let stripPrefixLen = 0

  if (wrapperMarker) {
    const idx = wrapperMarker.lowerSegments.indexOf('wrapperversion')
    const wrapperPrefix = wrapperMarker.lowerSegments.slice(0, idx + 1)
    selectedEntries = entries.filter((entry) => (
      entry.lowerSegments.length > wrapperPrefix.length
      && wrapperPrefix.every((seg, i) => entry.lowerSegments[i] === seg)
    ))
    stripPrefixLen = wrapperPrefix.length
  } else {
    // Locate the shallowest directory containing enbseries.ini / enblocal.ini / ReShade.ini / enbseries/ / reshade-shaders/
    const markerRoots: string[][] = []
    for (const entry of entries) {
      if (ENB_EXACT_FILENAMES.has(entry.baseLower)) {
        markerRoots.push(entry.lowerSegments.slice(0, -1))
      } else {
        const folderIdx = entry.lowerSegments.findIndex((seg) => ENB_FOLDERS.has(seg))
        if (folderIdx >= 0) {
          markerRoots.push(entry.lowerSegments.slice(0, folderIdx))
        }
      }
    }
    markerRoots.sort((a, b) => a.length - b.length)
    const rootPrefix = markerRoots[0] || []
    stripPrefixLen = rootPrefix.length
    if (rootPrefix.length > 0) {
      selectedEntries = entries.filter((entry) => (
        entry.lowerSegments.length > rootPrefix.length
        && rootPrefix.every((seg, i) => entry.lowerSegments[i] === seg)
      ))
    }
  }

  const instructions: BethesdaCopyInstruction[] = []
  const seenDest = new Set<string>()
  for (const entry of selectedEntries) {
    const relSegments = entry.segments.slice(stripPrefixLen)
    if (relSegments.length === 0) continue
    if (relSegments.length === 1 && STRIP_DOC_EXTENSIONS.has(entry.extLower)) continue
    let dest = relSegments.join('/')
    if (relSegments[0].toLowerCase() === 'data' && relSegments.length > 1) {
      dest = `Data/${relSegments.slice(1).join('/')}`
    }
    const key = dest.toLowerCase()
    if (seenDest.has(key)) continue
    seenDest.add(key)
    const mutable = entry.extLower === '.ini' && !dest.toLowerCase().startsWith('data/')
    instructions.push(makeCopy(entry.source, dest, ignoreConflictSet, { mutable }))
  }

  return instructions
}

// --- 3. Root Engine Injector / Preloader / Root Builder Installer ---

function isInsideDataOrXseDir(entry: ArchiveEntry, profile: BethesdaGameProfile): boolean {
  const xseDir = profile.scriptExtender.dataFolder.toLowerCase()
  return entry.lowerSegments.slice(0, -1).some((seg) => seg === 'data' || seg === xseDir || seg === 'plugins')
}

function findExplicitRootEntry(
  entries: ArchiveEntry[],
  profile: BethesdaGameProfile,
): { entry: ArchiveEntry; rootIdx: number } | null {
  const stopFolders = getStopFolders(profile)
  let best: { entry: ArchiveEntry; rootIdx: number } | null = null
  for (const entry of entries) {
    // Only recognize Root Builder convention at archive root (`Root/...`) or beneath one non-Data/non-stop wrapper (`<Mod>/Root/...`).
    const maxIdx = Math.min(1, entry.lowerSegments.length - 2)
    for (let idx = 0; idx <= maxIdx; idx += 1) {
      if (entry.lowerSegments[idx] !== 'root') continue
      if (idx === 1) {
        const parent = entry.lowerSegments[0]
        if (parent === 'data' || stopFolders.has(parent)) continue
      }
      if (!best || idx < best.rootIdx) {
        best = { entry, rootIdx: idx }
      }
      break
    }
  }
  return best
}

export function isRootInjectorArchive(files: string[], profile: BethesdaGameProfile): boolean {
  const entries = parseArchiveEntries(files)
  if (findExplicitRootEntry(entries, profile)) return true

  return entries.some((entry) => (
    !isInsideDataOrXseDir(entry, profile)
    && ROOT_INJECTOR_FILENAMES.has(entry.baseLower)
  ))
}

export function buildRootInjectorInstructions(
  files: string[],
  profile: BethesdaGameProfile,
): BethesdaCopyInstruction[] {
  const entries = parseArchiveEntries(files)
  const ignoreConflictSet = getIgnoreConflictSet(profile)
  const instructions: BethesdaCopyInstruction[] = []
  const seenDest = new Set<string>()

  const pushUnique = (source: string, dest: string, mutable = false) => {
    const key = dest.toLowerCase()
    if (seenDest.has(key)) return
    seenDest.add(key)
    instructions.push(makeCopy(source, dest, ignoreConflictSet, { mutable }))
  }

  const explicitRootMatch = findExplicitRootEntry(entries, profile)

  if (explicitRootMatch) {
    const { entry: explicitRootEntry, rootIdx } = explicitRootMatch
    const wrapperPrefix = explicitRootEntry.lowerSegments.slice(0, rootIdx)
    for (const entry of entries) {
      if (wrapperPrefix.length > 0 && !wrapperPrefix.every((seg, i) => entry.lowerSegments[i] === seg)) continue
      const rel = entry.segments.slice(wrapperPrefix.length)
      if (rel.length === 0) continue
      const firstLower = rel[0].toLowerCase()
      if (firstLower === 'root' && rel.length > 1) {
        const dest = rel.slice(1).join('/')
        pushUnique(entry.source, dest, /\.(?:ini|toml|xml)$/i.test(entry.baseLower))
      } else if (firstLower === 'data' && rel.length > 1) {
        pushUnique(entry.source, `Data/${rel.slice(1).join('/')}`)
      } else if (rel.length > 1 && getStopFolders(profile).has(firstLower)) {
        pushUnique(entry.source, `Data/${rel.join('/')}`)
      } else if (rel.length === 1 && isPluginFilename(rel[0], profile.supportsEsl)) {
        pushUnique(entry.source, `Data/${rel[0]}`)
      }
    }
    return instructions
  }

  // Locate shallowest proxy DLL / preloader file outside Data/
  const rootMarkers = entries
    .filter((entry) => !isInsideDataOrXseDir(entry, profile) && ROOT_INJECTOR_FILENAMES.has(entry.baseLower))
    .sort((a, b) => a.segments.length - b.segments.length)
  const rootPrefix = rootMarkers[0]?.lowerSegments.slice(0, -1) || []

  for (const entry of entries) {
    if (rootPrefix.length > 0 && !rootPrefix.every((seg, i) => entry.lowerSegments[i] === seg)) continue
    const rel = entry.segments.slice(rootPrefix.length)
    if (rel.length === 0) continue
    const firstLower = rel[0].toLowerCase()
    if (rel.length === 1 && STRIP_DOC_EXTENSIONS.has(entry.extLower)) continue
    if (firstLower === 'data' && rel.length > 1) {
      pushUnique(entry.source, `Data/${rel.slice(1).join('/')}`)
    } else if (rel.length > 1 && getStopFolders(profile).has(firstLower)) {
      pushUnique(entry.source, `Data/${rel.join('/')}`)
    } else if (rel.length === 1 && isPluginFilename(rel[0], profile.supportsEsl)) {
      pushUnique(entry.source, `Data/${rel[0]}`)
    } else {
      pushUnique(entry.source, rel.join('/'), /\.(?:ini|toml|xml)$/i.test(entry.baseLower))
    }
  }

  return instructions
}

// --- 4. Bare xSE Plugin Installer (Plugins/*.dll or bare *.dll without Data/SKSE|F4SE) ---

export function isBareXsePluginArchive(files: string[], profile: BethesdaGameProfile): boolean {
  const entries = parseArchiveEntries(files)
  if (entries.length === 0) return false
  const stopFolders = getStopFolders(profile)

  // If archive already contains Data/, SKSE/, F4SE/, any stop folder, or any plugin/archive file, let Data installer handle it.
  for (const entry of entries) {
    if (entry.lowerSegments.some((seg) => seg === 'data' || stopFolders.has(seg))) return false
    if (isPluginFilename(entry.baseLower, profile.supportsEsl)) return false
    if (entry.extLower === '.bsa' || entry.extLower === '.ba2') return false
    if (ROOT_INJECTOR_FILENAMES.has(entry.baseLower)) return false
    if (entry.baseLower === profile.scriptExtender.loaderExe.toLowerCase()) return false
  }

  const dlls = entries.filter((entry) => entry.extLower === '.dll')
  if (dlls.length === 0) return false

  // Case A: Explicit Plugins/ directory containing a DLL
  const hasPluginsDirDll = dlls.some((entry) => {
    const idx = entry.lowerSegments.indexOf('plugins')
    return idx >= 0 && idx < entry.lowerSegments.length - 1
  })
  if (hasPluginsDirDll) return true

  // Case B: All non-doc files sit at a single directory level (or wrapper + companion files) and only contain xSE plugin file types
  const nonDocEntries = entries.filter((entry) => !STRIP_DOC_EXTENSIONS.has(entry.extLower) || entry.extLower === '.txt')
  const allCompanionTypes = nonDocEntries.every((entry) => XSE_COMPANION_EXTENSIONS.has(entry.extLower))
  if (!allCompanionTypes) return false
  const dllDepths = new Set(dlls.map((entry) => entry.lowerSegments.slice(0, -1).join('/')))
  return dllDepths.size === 1
}

export function buildBareXsePluginInstructions(
  files: string[],
  profile: BethesdaGameProfile,
): BethesdaCopyInstruction[] {
  const entries = parseArchiveEntries(files)
  const ignoreConflictSet = getIgnoreConflictSet(profile)
  const targetBase = `Data/${profile.scriptExtender.dataFolder}/Plugins`

  const pluginsDirEntry = entries.find((entry) => {
    const idx = entry.lowerSegments.indexOf('plugins')
    return idx >= 0 && idx < entry.lowerSegments.length - 1
  })

  if (pluginsDirEntry) {
    const idx = pluginsDirEntry.lowerSegments.indexOf('plugins')
    const prefix = pluginsDirEntry.lowerSegments.slice(0, idx + 1)
    return entries
      .filter((entry) => (
        entry.lowerSegments.length > prefix.length
        && prefix.every((seg, i) => entry.lowerSegments[i] === seg)
      ))
      .map((entry) => makeCopy(
        entry.source,
        `${targetBase}/${entry.segments.slice(prefix.length).join('/')}`,
        ignoreConflictSet,
      ))
  }

  const dlls = entries
    .filter((entry) => entry.extLower === '.dll')
    .sort((a, b) => a.segments.length - b.segments.length)
  const prefix = dlls[0]?.lowerSegments.slice(0, -1) || []

  return entries
    .filter((entry) => (
      entry.lowerSegments.length > prefix.length
      && prefix.every((seg, i) => entry.lowerSegments[i] === seg)
      && !(entry.segments.length - prefix.length === 1 && STRIP_DOC_EXTENSIONS.has(entry.extLower) && entry.extLower !== '.txt')
    ))
    .map((entry) => makeCopy(
      entry.source,
      `${targetBase}/${entry.segments.slice(prefix.length).join('/')}`,
      ignoreConflictSet,
    ))
}

// --- 5. Standard Bethesda Data & Stop-Folder Installer ---

export interface BethesdaDataRootCandidate {
  /** Lowercase normalized prefix segments leading to the effective Data root (empty array = archive root). */
  prefixSegments: string[]
  /** Display label for multi-variant selection dialog. */
  label: string
  /** Whether this root was explicitly named `Data`. */
  explicitData: boolean
  /** Count of files underneath this root. */
  fileCount: number
}

function isDataRootFile(entry: ArchiveEntry, profile: BethesdaGameProfile): boolean {
  if (isPluginFilename(entry.baseLower, profile.supportsEsl)) return true
  if (entry.extLower === '.bsa' || entry.extLower === '.ba2') return true
  if (SPECIAL_DATA_INI_PATTERN.test(entry.baseLower)) return true
  if (DATA_ROOT_FILE_EXTENSIONS.has(entry.extLower) && entry.segments.length <= 2) return true
  return false
}

export function findBethesdaDataRoots(
  files: string[],
  profile: BethesdaGameProfile,
): BethesdaDataRootCandidate[] {
  const entries = parseArchiveEntries(files)
  const stopFolders = getStopFolders(profile)
  const explicitDataRoots = new Map<string, string[]>()

  for (const entry of entries) {
    const dataIdx = entry.lowerSegments.indexOf('data')
    if (dataIdx >= 0 && dataIdx < entry.lowerSegments.length - 1) {
      const prefix = entry.segments.slice(0, dataIdx + 1)
      const key = prefix.map((s) => s.toLowerCase()).join('/')
      if (!explicitDataRoots.has(key)) explicitDataRoots.set(key, prefix)
    }
  }

  if (explicitDataRoots.size > 0) {
    const candidates: BethesdaDataRootCandidate[] = []
    for (const [key, prefix] of explicitDataRoots) {
      const lowerPrefix = prefix.map((s) => s.toLowerCase())
      // Ignore nested `Data/.../Data` when an ancestor `Data` root already exists.
      const hasAncestor = Array.from(explicitDataRoots.keys()).some((other) => other !== key && key.startsWith(`${other}/`))
      if (hasAncestor) continue
      const fileCount = entries.filter((entry) => (
        entry.lowerSegments.length > lowerPrefix.length
        && lowerPrefix.every((seg, idx) => entry.lowerSegments[idx] === seg)
      )).length
      const labelSegments = prefix.slice(0, -1)
      candidates.push({
        prefixSegments: lowerPrefix,
        label: labelSegments.length > 0 ? labelSegments.join('/') : 'Data',
        explicitData: true,
        fileCount,
      })
    }
    return candidates.sort((a, b) => a.prefixSegments.length - b.prefixSegments.length || a.label.localeCompare(b.label, 'en'))
  }

  // Otherwise locate stop folders or top-level Bethesda plugin/archive files
  const inferredRoots = new Map<string, string[]>()
  for (const entry of entries) {
    const stopIdx = entry.lowerSegments.slice(0, -1).findIndex((seg) => stopFolders.has(seg))
    if (stopIdx >= 0) {
      const prefix = entry.segments.slice(0, stopIdx)
      const key = prefix.map((s) => s.toLowerCase()).join('/')
      if (!inferredRoots.has(key)) inferredRoots.set(key, prefix)
      continue
    }
    if (isDataRootFile(entry, profile)) {
      const prefix = entry.segments.slice(0, -1)
      const key = prefix.map((s) => s.toLowerCase()).join('/')
      if (!inferredRoots.has(key)) inferredRoots.set(key, prefix)
    }
  }

  if (inferredRoots.size === 0) return []

  // Drop descendant roots if a parent root already owns them (e.g. root has `MyMod.esp` and `meshes/foo.nif`).
  const keys = Array.from(inferredRoots.keys())
  const filtered: BethesdaDataRootCandidate[] = []
  for (const key of keys) {
    const hasAncestor = keys.some((other) => other !== key && (other === '' || key.startsWith(`${other}/`)))
    if (hasAncestor) continue
    const prefix = inferredRoots.get(key)!
    const lowerPrefix = prefix.map((s) => s.toLowerCase())
    const fileCount = entries.filter((entry) => (
      entry.lowerSegments.length > lowerPrefix.length
      && lowerPrefix.every((seg, idx) => entry.lowerSegments[idx] === seg)
    )).length
    filtered.push({
      prefixSegments: lowerPrefix,
      label: prefix.length > 0 ? prefix.join('/') : '根目录 (Data)',
      explicitData: false,
      fileCount,
    })
  }

  return filtered.sort((a, b) => a.prefixSegments.length - b.prefixSegments.length || a.label.localeCompare(b.label, 'en'))
}

export function isBethesdaDataArchive(files: string[], profile: BethesdaGameProfile): boolean {
  return findBethesdaDataRoots(files, profile).length > 0
}

export function buildBethesdaDataInstructions(
  files: string[],
  profile: BethesdaGameProfile,
  options?: { selectedPrefix?: string[]; myGamesDir?: string },
): BethesdaCopyInstruction[] {
  const entries = parseArchiveEntries(files)
  const roots = findBethesdaDataRoots(files, profile)
  if (roots.length === 0) return []

  const chosen = options?.selectedPrefix
    ? roots.find((r) => r.prefixSegments.join('/') === options.selectedPrefix!.map((s) => s.toLowerCase()).join('/')) || roots[0]
    : roots[0]

  const prefix = chosen.prefixSegments
  const ignoreConflictSet = getIgnoreConflictSet(profile)
  const mergeableInis = getMergeableIniSet(profile)
  const instructions: BethesdaCopyInstruction[] = []
  const seenDest = new Set<string>()

  const pushUnique = (inst: BethesdaCopyInstruction) => {
    const key = inst.destination.toLowerCase()
    if (seenDest.has(key)) return
    seenDest.add(key)
    instructions.push(inst)
  }

  // Include any standalone My Games INI shipped beside Data/ (at archive root or sibling to Data/)
  if (options?.myGamesDir) {
    const wrapperPrefix = chosen.explicitData ? prefix.slice(0, -1) : prefix
    for (const entry of entries) {
      if (entry.segments.length === wrapperPrefix.length + 1
        && wrapperPrefix.every((seg, idx) => entry.lowerSegments[idx] === seg)
        && mergeableInis.has(entry.baseLower)) {
        pushUnique(makeCopy(
          entry.source,
          path.join(options.myGamesDir, entry.segments[entry.segments.length - 1]),
          ignoreConflictSet,
          { mutable: true, overwrite: true },
        ))
      }
    }
  }

  for (const entry of entries) {
    if (entry.lowerSegments.length <= prefix.length) continue
    if (!prefix.every((seg, idx) => entry.lowerSegments[idx] === seg)) continue
    const relSegments = entry.segments.slice(prefix.length)
    if (relSegments.length === 0) continue

    // Skip top-level documentation files when stripping a wrapper folder unless inside an explicit Data/ folder
    if (!chosen.explicitData && relSegments.length === 1 && STRIP_DOC_EXTENSIONS.has(entry.extLower)) {
      continue
    }

    // If a My Games INI was already routed above (when prefix is empty), skip duplicating it into Data/
    if (options?.myGamesDir && relSegments.length === 1 && mergeableInis.has(entry.baseLower) && !chosen.explicitData) {
      continue
    }

    pushUnique(makeCopy(entry.source, `Data/${relSegments.join('/')}`, ignoreConflictSet))
  }

  return instructions
}

// --- 6. Fallback / Standalone INI Installer ---

export function isBethesdaFallbackArchive(files: string[], _profile: BethesdaGameProfile): boolean {
  return parseArchiveEntries(files).length > 0
}

export function buildBethesdaFallbackInstructions(
  files: string[],
  profile: BethesdaGameProfile,
  myGamesDir?: string,
): BethesdaCopyInstruction[] {
  const entries = parseArchiveEntries(files)
  const ignoreConflictSet = getIgnoreConflictSet(profile)
  const mergeableInis = getMergeableIniSet(profile)
  const instructions: BethesdaCopyInstruction[] = []

  // Strip a single shared wrapper folder if every file shares it
  let stripLen = 0
  if (entries.length > 0 && entries.every((entry) => entry.segments.length > 1)) {
    const first = entries[0].lowerSegments[0]
    if (entries.every((entry) => entry.lowerSegments[0] === first)) {
      stripLen = 1
    }
  }

  for (const entry of entries) {
    const rel = entry.segments.slice(stripLen)
    if (rel.length === 0) continue
    if (myGamesDir && rel.length === 1 && mergeableInis.has(entry.baseLower)) {
      instructions.push(makeCopy(
        entry.source,
        path.join(myGamesDir, rel[0]),
        ignoreConflictSet,
        { mutable: true, overwrite: true },
      ))
      continue
    }
    const dest = isKnownRootFilePath(rel.join('/'), profile)
      ? rel.join('/')
      : `Data/${rel.join('/')}`
    instructions.push(makeCopy(entry.source, dest, ignoreConflictSet))
  }

  return instructions
}

export function computeArchiveFilesFingerprint(files: string[]): string {
  const normalized = parseArchiveEntries(files)
    .map((entry) => entry.relative.toLowerCase())
    .sort()
  return crypto.createHash('sha1').update(normalized.join('\n')).digest('hex')
}

function detectSingleWrapperPrefix(entries: ArchiveEntry[]): string {
  if (entries.length === 0 || !entries.every((entry) => entry.segments.length > 1)) return ''
  const firstLower = entries[0].lowerSegments[0]
  if (entries.every((entry) => entry.lowerSegments[0] === firstLower)) {
    return entries[0].segments[0]
  }
  return ''
}

export function shouldPromptBethesdaArchiveRoot(
  files: string[],
  profile: BethesdaGameProfile,
  myGamesDir?: string,
): boolean {
  const entries = parseArchiveEntries(files)
  if (entries.length === 0) return false
  const mergeableInis = getMergeableIniSet(profile)
  const stripLen = detectSingleWrapperPrefix(entries) ? 1 : 0

  for (const entry of entries) {
    const rel = entry.segments.slice(stripLen)
    if (rel.length === 0) continue
    if (myGamesDir && rel.length === 1 && mergeableInis.has(entry.baseLower)) continue
    if (isKnownRootFilePath(rel.join('/'), profile)) continue
    return true
  }
  return false
}

function normalizeSelectedArchiveFiles(raw: unknown): string[] | undefined {
  if (!Array.isArray(raw)) return undefined
  const out: string[] = []
  const seen = new Set<string>()
  for (const item of raw) {
    if (typeof item !== 'string') continue
    const normalized = normalizeArchiveEntryPath(item)
    if (!normalized) continue
    const key = normalized.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    out.push(normalized)
  }
  return out
}

export function buildBethesdaCustomRootInstructions(
  files: string[],
  profile: BethesdaGameProfile,
  selection: BethesdaArchiveRootSelection,
  myGamesDir?: string,
): Array<BethesdaCopyInstruction | Record<string, unknown>> {
  const entries = parseArchiveEntries(files)
  const ignoreConflictSet = getIgnoreConflictSet(profile)
  const mergeableInis = getMergeableIniSet(profile)
  const normalizedPrefix = normalizeArchiveEntryPath(selection.prefix || '') || ''
  const prefixLower = normalizedPrefix ? `${normalizedPrefix.toLowerCase()}/` : ''
  const targetId: 'data' | 'gameRoot' = selection.targetId === 'gameRoot' ? 'gameRoot' : 'data'
  const normalizedSelected = normalizeSelectedArchiveFiles(selection.selectedFiles)
  const selectedLowerSet = normalizedSelected
    ? new Set(normalizedSelected.map((file) => file.toLowerCase()))
    : null
  const instructions: Array<BethesdaCopyInstruction | Record<string, unknown>> = []
  let prefixCandidateCount = 0
  const matchedSelectedFiles: string[] = []

  for (const entry of entries) {
    let relPath = entry.relative
    if (normalizedPrefix) {
      if (!entry.relative.toLowerCase().startsWith(prefixLower)) continue
      relPath = entry.relative.slice(normalizedPrefix.length + 1)
    }
    const relSegments = relPath.split('/').filter(Boolean)
    if (relSegments.length === 0) continue
    prefixCandidateCount += 1

    if (selectedLowerSet && !selectedLowerSet.has(entry.relative.toLowerCase())) {
      continue
    }
    matchedSelectedFiles.push(entry.relative)

    if (targetId === 'data' && myGamesDir && relSegments.length === 1 && mergeableInis.has(entry.baseLower)) {
      instructions.push(makeCopy(
        entry.source,
        path.join(myGamesDir, relSegments[0]),
        ignoreConflictSet,
        { mutable: true, overwrite: true },
      ))
      continue
    }

    const destination = targetId === 'gameRoot'
      ? relSegments.join('/')
      : `Data/${relSegments.join('/')}`
    instructions.push(makeCopy(entry.source, destination, ignoreConflictSet))
  }

  if (instructions.length > 0) {
    const isStrictSubset = Boolean(selectedLowerSet) && matchedSelectedFiles.length < prefixCandidateCount
    const stored: BethesdaStoredArchiveRoot = {
      schemaVersion: 1,
      filesFingerprint: computeArchiveFilesFingerprint(files),
      prefix: normalizedPrefix,
      targetId,
      ...(isStrictSubset ? { selectedFiles: matchedSelectedFiles } : null),
    }
    instructions.push({
      type: 'attribute',
      key: 'archiveRoot',
      value: stored,
    })
  }

  return instructions
}

function parseStoredArchiveRoot(
  raw: unknown,
  expectedFingerprint: string,
): BethesdaArchiveRootSelection | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const obj = raw as Record<string, unknown>
  if (obj.schemaVersion !== 1) return null
  if (String(obj.filesFingerprint || '') !== expectedFingerprint) return null
  const targetId = obj.targetId === 'gameRoot' ? 'gameRoot' : obj.targetId === 'data' ? 'data' : null
  if (!targetId) return null
  let selectedFiles: string[] | undefined
  if (obj.selectedFiles !== undefined) {
    const parsed = normalizeSelectedArchiveFiles(obj.selectedFiles)
    if (!parsed || parsed.length === 0) return null
    selectedFiles = parsed
  }
  return {
    prefix: normalizeArchiveEntryPath(String(obj.prefix || '')) || '',
    targetId,
    ...(selectedFiles ? { selectedFiles } : null),
  }
}

async function chooseBethesdaArchiveRoot(
  runtime: BethesdaRuntime,
  profile: BethesdaGameProfile,
  files: string[],
  installOptions?: BethesdaInstallOptions,
): Promise<BethesdaArchiveRootSelection | null> {
  const entries = parseArchiveEntries(files)
  if (entries.length === 0) return null

  const fingerprint = computeArchiveFilesFingerprint(files)
  const stored = parseStoredArchiveRoot(installOptions?.storedArchiveRoot, fingerprint)
  if (stored) {
    const testPrefixLower = stored.prefix ? `${stored.prefix.toLowerCase()}/` : ''
    const selectedSet = stored.selectedFiles
      ? new Set(stored.selectedFiles.map((file) => file.toLowerCase()))
      : null
    const hasMatch = entries.some((entry) => {
      const underPrefix = !stored.prefix || entry.relative.toLowerCase().startsWith(testPrefixLower)
      if (!underPrefix) return false
      return !selectedSet || selectedSet.has(entry.relative.toLowerCase())
    })
    if (hasMatch) return stored
  }

  const uiRequest = runtime.api?.util?.ui?.request
  if (typeof uiRequest !== 'function') return null

  const suggestedPrefix = detectSingleWrapperPrefix(entries)
  const stopFolders = Array.from(new Set([...BETHESDA_STOP_FOLDERS, ...(profile.extraStopFolders || []), 'data']))
  const rootFilenames = [
    profile.executable,
    ...(profile.cccFile ? [profile.cccFile] : []),
    ...ROOT_INJECTOR_FILENAMES,
  ].filter(Boolean)

  try {
    const response = await uiRequest({
      type: 'archive_root_select',
      appid: profile.steamAppId,
      title: `指定 ${profile.shortName} 模组安装根目录`,
      description: '该压缩包未按标准 Data 目录结构打包。请在左侧勾选要安装的文件或文件夹（点击文件夹可设为安装起点），并在右侧确认安装目标目录。',
      modName: String(installOptions?.mod?.name || ''),
      files: entries.map((entry) => entry.relative),
      suggestedPrefix,
      // 游戏根目录由弹窗内置默认提供，适配器仅需注册额外目录（Bethesda 注册 Data 目录并设为默认）
      targets: [
        {
          id: 'data',
          label: 'Data 目录（推荐）',
          description: '绝大多数模组资源、插件（ESP/ESM/ESL）、贴图与脚本应安装到此目录',
          destPrefix: 'Data',
        },
      ],
      defaultTargetId: 'data',
      knownMarkers: {
        folders: stopFolders,
        extensions: Array.from(DATA_ROOT_FILE_EXTENSIONS),
        rootFilenames,
      },
    }, { timeoutMs: 10 * 60 * 1000 })

    if (!response || response.action === 'unavailable') return null
    if (!response.confirmed) throw createInstallCancelledError()

    const payload = response.payload && typeof response.payload === 'object'
      ? response.payload as Record<string, unknown>
      : {}
    const selectedFiles = normalizeSelectedArchiveFiles(payload.selectedFiles)
    return {
      prefix: normalizeArchiveEntryPath(String(payload.prefix ?? suggestedPrefix)) || '',
      targetId: payload.targetId === 'gameRoot' ? 'gameRoot' : 'data',
      ...(selectedFiles && selectedFiles.length > 0 ? { selectedFiles } : null),
    }
  } catch (error: any) {
    if (
      error?.code === ARCHIVE_ROOT_CANCELLED_CODE ||
      error?.code === 'MOD_CONFIGURATION_REQUIRED' ||
      error?.message === INSTALL_CANCELLED
    ) {
      throw error
    }
    return null
  }
}

async function chooseDataRootVariant(
  runtime: BethesdaRuntime,
  profile: BethesdaGameProfile,
  candidates: BethesdaDataRootCandidate[],
): Promise<BethesdaDataRootCandidate> {
  if (candidates.length <= 1) return candidates[0]
  const uiRequest = runtime.api?.util?.ui?.request
  if (typeof uiRequest !== 'function') return candidates[0]

  const choices = candidates.map((candidate, index) => ({
    id: `variant-${index}`,
    text: candidate.label,
    description: `包含 ${candidate.fileCount} 个文件`,
    value: index === 0,
    payload: { index },
  }))

  try {
    const response = await uiRequest({
      type: `bethesda_${profile.steamAppId}_variant_selection`,
      title: `选择要安装的 ${profile.shortName} Mod 版本`,
      content: `该压缩包包含 ${candidates.length} 个独立目录版本，请选择要安装的一项：`,
      choiceMode: 'single',
      defaultChoiceId: choices[0].id,
      selectedChoiceIds: [choices[0].id],
      choices,
      confirm: { text: '安装所选版本', type: 'primary', visible: true },
      cancel: { text: '取消', type: 'cancel', visible: true },
    }, { timeoutMs: 10 * 60 * 1000 })

    if (!response) return candidates[0]
    if (response.action === 'unavailable') return candidates[0]
    if (!response.confirmed) throw createInstallCancelledError()

    const payload = (response.payload && typeof response.payload === 'object')
      ? response.payload as Record<string, unknown>
      : {}
    const selectedIds = Array.isArray(payload.choiceIds)
      ? payload.choiceIds.map(String)
      : Array.isArray(payload.selectedChoiceIds)
        ? payload.selectedChoiceIds.map(String)
        : payload.choiceId
          ? [String(payload.choiceId)]
          : payload.selected
            ? [String(payload.selected)]
            : []
    const matchedIdx = choices.findIndex((choice) => selectedIds.includes(choice.id))
    return matchedIdx >= 0 ? candidates[matchedIdx] : candidates[0]
  } catch (error: any) {
    if (error?.code === ARCHIVE_ROOT_CANCELLED_CODE || error?.message === INSTALL_CANCELLED) throw error
    return candidates[0]
  }
}

export function registerBethesdaInstallers(
  runtime: BethesdaRuntime,
  profile: BethesdaGameProfile,
  modTypes: BethesdaModTypeIds,
  resolveGamePath: () => Promise<string | undefined>,
  options?: {
    guardInstructions?: (instructions: ReadonlyArray<{ type?: string; destination?: string }>) => Promise<void>
  },
): void {
  const isTargetGame = (gameId: number | string) => Number(gameId) === profile.steamAppId
  const guardInstructions = options?.guardInstructions

  // 1. FOMOD Installer (priority 10)
  registerFomodInstaller(runtime, {
    gameId: profile.steamAppId,
    typeId: modTypes.fomod,
    priority: 10,
    modTypePriority: 1000,
    name: `${profile.shortName} FOMOD Installer`,
    targetPath: '{gamePath}',
    allowExtendedDependencies: true,
    resolveDependencies: async ({ filePaths }) => (
      resolveBethesdaFomodDependencies(profile, await resolveGamePath(), filePaths)
    ),
    transformInstructions: async (instructions) => {
      const gamePath = await resolveGamePath()
      const myGamesDir = await resolveMyGamesDir(profile, gamePath)
      const transformed = transformBethesdaFomodInstructions(instructions, profile, myGamesDir) as Array<Record<string, unknown>>
      if (guardInstructions) {
        await guardInstructions(transformed as ReadonlyArray<{ type?: string; destination?: string }>)
      }
      return transformed
    },
  })

  const registerTypedInstaller = (
    typeId: string,
    modTypePriority: number,
    installerPriority: number,
    name: string,
    predicate: (files: string[]) => boolean,
    install: (files: string[], installOptions?: BethesdaInstallOptions) => Promise<BethesdaInstallerResult> | BethesdaInstallerResult,
    installerOptions?: { skipGuard?: boolean },
  ) => {
    runtime.registerModType(
      typeId,
      modTypePriority,
      isTargetGame,
      () => '{gamePath}',
      () => false,
      { name },
    )
    runtime.registerInstaller(
      typeId,
      installerPriority,
      (files, gameId) => ({
        supported: isTargetGame(gameId) && predicate(files),
        requiredFiles: [],
      }),
      async (files, _destinationPath, installOptions) => {
        const result = await install(files, installOptions as BethesdaInstallOptions | undefined)
        if (!installerOptions?.skipGuard && guardInstructions) {
          await guardInstructions(result.instructions)
        }
        return result
      },
    )
  }

  // 2. Script Extender (priority 20) — never guarded against itself
  registerTypedInstaller(
    modTypes.scriptExtender,
    900,
    20,
    `${profile.scriptExtender.shortName} Script Extender`,
    (files) => isScriptExtenderArchive(files, profile),
    (files) => ({
      instructions: buildScriptExtenderInstructions(files, profile),
      modTypeId: modTypes.scriptExtender,
    }),
    { skipGuard: true },
  )

  // 3. ENB / ReShade (priority 30)
  registerTypedInstaller(
    modTypes.enb,
    850,
    30,
    `${profile.shortName} ENB / ReShade`,
    (files) => isEnbArchive(files),
    (files) => ({
      instructions: buildEnbInstructions(files, profile),
      modTypeId: modTypes.enb,
    }),
  )

  // 4. Root Engine Injector / Preloader / Root Builder (priority 40)
  registerTypedInstaller(
    modTypes.rootInjector,
    800,
    40,
    `${profile.shortName} Root Injector`,
    (files) => isRootInjectorArchive(files, profile),
    (files) => ({
      instructions: buildRootInjectorInstructions(files, profile),
      modTypeId: modTypes.rootInjector,
    }),
  )

  // 5. Bare xSE Plugin (priority 50)
  registerTypedInstaller(
    modTypes.xsePlugin,
    750,
    50,
    `${profile.scriptExtender.shortName} Plugin`,
    (files) => isBareXsePluginArchive(files, profile),
    (files) => ({
      instructions: buildBareXsePluginInstructions(files, profile),
      modTypeId: modTypes.xsePlugin,
    }),
  )

  // 6. Standard Data & Stop-Folder Installer (priority 60)
  registerTypedInstaller(
    modTypes.data,
    700,
    60,
    `${profile.shortName} Data Mod`,
    (files) => isBethesdaDataArchive(files, profile),
    async (files) => {
      const candidates = findBethesdaDataRoots(files, profile)
      const chosen = await chooseDataRootVariant(runtime, profile, candidates)
      const gamePath = await resolveGamePath()
      const myGamesDir = await resolveMyGamesDir(profile, gamePath)
      return {
        instructions: buildBethesdaDataInstructions(files, profile, {
          selectedPrefix: chosen.prefixSegments,
          myGamesDir,
        }),
        modTypeId: modTypes.data,
      }
    },
  )

  // 7. Fallback / INI & Loose Files Installer (priority 90)
  registerTypedInstaller(
    modTypes.root,
    100,
    90,
    `${profile.shortName} Loose / INI Mod`,
    (files) => isBethesdaFallbackArchive(files, profile),
    async (files, installOptions) => {
      const gamePath = await resolveGamePath()
      const myGamesDir = await resolveMyGamesDir(profile, gamePath)
      if (shouldPromptBethesdaArchiveRoot(files, profile, myGamesDir)) {
        const chosen = await chooseBethesdaArchiveRoot(runtime, profile, files, installOptions)
        if (chosen) {
          const customInstructions = buildBethesdaCustomRootInstructions(files, profile, chosen, myGamesDir)
          if (customInstructions.length > 0) {
            return {
              instructions: customInstructions,
              modTypeId: modTypes.root,
            }
          }
        }
      }
      return {
        instructions: buildBethesdaFallbackInstructions(files, profile, myGamesDir),
        modTypeId: modTypes.root,
      }
    },
  )
}
