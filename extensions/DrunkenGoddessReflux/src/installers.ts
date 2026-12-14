import {
  BINARIES_PATH,
  CONTENT_ROOT_DIRECTORIES,
  DLL_EXTENSIONS,
  ENABLED_FILE,
  GAME_FOLDER,
  GAME_ID,
  LOGIC_MODS_PATH,
  LUA_EXTENSIONS,
  MOD_TYPE_BINARIES,
  MOD_TYPE_COMBO,
  MOD_TYPE_CONTENT,
  MOD_TYPE_DLL,
  MOD_TYPE_LOGIC,
  MOD_TYPE_PAK,
  MOD_TYPE_PAK_ALT,
  MOD_TYPE_ROOT,
  MOD_TYPE_SCRIPT,
  MOD_TYPE_UE4SS,
  MOD_TYPE_UE4SS_FOLDER,
  PAK_EXTENSIONS,
  PAK_MODS_PATH,
  PAK_ROOT_PATH,
  ROOT_DIRECTORIES,
  UE4SS_DLL,
  UE4SS_MODS_PATH,
  UE4SS_PROXY_DLLS,
  UE4SS_SETTINGS,
  UE_CONFIG_INI_NAMES,
  VERSION_PROXY_DLL,
} from './constants'
import {
  archiveBaseName,
  archiveExtName,
  archiveJoin,
  fallbackFolderId,
  findSegment,
  isArchiveFile,
  normalizeArchivePath,
  removeLeadingSegments,
  safeArchivePath,
  splitArchivePath,
} from './paths'

export type Instruction = Record<string, unknown>

const FOMOD_CONFIG = /(^|\/)fomod\/moduleconfig\.xml$/i
const CONTENT_MARKERS = new Set<string>(CONTENT_ROOT_DIRECTORIES.map((dir) => dir.toLowerCase()))
const ROOT_MARKERS = new Set<string>(ROOT_DIRECTORIES.map((dir) => dir.toLowerCase()))
const UE4SS_DATA_FOLDERS = new Set([
  'content',
  'data',
  'config',
  'configs',
  'binaries',
  'plugins',
  'paks',
  'icons',
  'menu',
  'assets',
])

const SCRIPT_MARKER = { segment: 'scripts', extensions: LUA_EXTENSIONS as readonly string[] }
const DLL_MARKER = { segment: 'dlls', extensions: DLL_EXTENSIONS as readonly string[] }

function isTargetGame(gameId: number | string): boolean {
  return Number(gameId) === GAME_ID
}

function testResult(supported: boolean) {
  return { supported, requiredFiles: [] }
}

function collectEntries(files: string[]): Array<{ source: string; file: string }> {
  return files.flatMap((source) => {
    const file = safeArchivePath(source)
    return file && isArchiveFile(file, files) ? [{ source, file }] : []
  })
}

function hasBaseName(files: string[], name: string): boolean {
  const lower = name.toLowerCase()
  return collectEntries(files).some(({ file }) => archiveBaseName(file).toLowerCase() === lower)
}

export function isFomodPackage(files: string[]): boolean {
  return collectEntries(files).some(({ file }) => FOMOD_CONFIG.test(file))
}

function isPakLike(file: string): boolean {
  return (PAK_EXTENSIONS as readonly string[]).includes(archiveExtName(file))
}

function isProxyDll(filePath: string): boolean {
  const base = archiveBaseName(filePath).toLowerCase()
  return (UE4SS_PROXY_DLLS as readonly string[]).some((proxy) => proxy.toLowerCase() === base)
}

function isSettingsFile(filePath: string): boolean {
  return archiveBaseName(filePath).toLowerCase() === UE4SS_SETTINGS.toLowerCase()
}

function isVersionProxyDll(filePath: string): boolean {
  return archiveBaseName(filePath).toLowerCase() === VERSION_PROXY_DLL.toLowerCase()
}

function isReShadeIni(filePath: string): boolean {
  return archiveBaseName(filePath).toLowerCase() === 'reshade.ini'
}

function isUeConfigIni(filePath: string): boolean {
  return (UE_CONFIG_INI_NAMES as readonly string[]).includes(archiveBaseName(filePath).toLowerCase())
}

function isLoosePresetIni(filePath: string): boolean {
  return archiveExtName(filePath) === '.ini' && !isReShadeIni(filePath) && !isUeConfigIni(filePath)
}

function isSaveFile(filePath: string): boolean {
  return archiveExtName(filePath) === '.sav'
}

function pushUnique(instructions: Instruction[], instruction: Instruction): void {
  const destination = String(instruction.destination).toLowerCase()
  const previous = instructions.find((item) => String(item.destination).toLowerCase() === destination)
  if (!previous) {
    instructions.push(instruction)
    return
  }
  if (previous.type === instruction.type && previous.source === instruction.source) return
  throw new Error(`Drunken Goddess Reflux: multiple archive files target ${instruction.destination}`)
}

function matchesPrefix(segments: string[], prefix: string[]): boolean {
  return prefix.every((segment, index) => segments[index]?.toLowerCase() === segment.toLowerCase())
}

function filesUnderRoot(files: string[], rootSegments: string[]): Array<{ source: string; relative: string }> {
  const result: Array<{ source: string; relative: string }> = []
  for (const { source, file } of collectEntries(files)) {
    const segments = splitArchivePath(file)
    if (!matchesPrefix(segments, rootSegments)) continue
    const relative = segments.slice(rootSegments.length).join('/')
    if (!relative) continue
    result.push({ source, relative })
  }
  return result
}

function deploySubtree(files: string[], rootSegments: string[], placeAt: string): Instruction[] {
  return filesUnderRoot(files, rootSegments).map(({ source, relative }) => ({
    type: 'copy',
    source,
    destination: archiveJoin(placeAt, relative),
  }))
}

// ============================================================
// UE4SS Runtime Detection
// ============================================================

interface LoaderAnchor {
  rootSegments: string[]
  proxyFiles: string[]
}

function findLoaderAnchors(files: string[]): LoaderAnchor[] {
  const entries = collectEntries(files)
  const anchors: LoaderAnchor[] = []
  const seenRoots = new Set<string>()

  for (const { file } of entries) {
    if (!isProxyDll(file) && !isSettingsFile(file)) continue
    const rootSegments = splitArchivePath(file).slice(0, -1)
    const rootKey = rootSegments.map((segment) => segment.toLowerCase()).join('/')
    if (seenRoots.has(rootKey)) continue

    const proxies: string[] = []
    let hasRuntime = false
    for (const candidate of entries) {
      const segments = splitArchivePath(candidate.file)
      if (!matchesPrefix(segments, rootSegments)) continue
      const relative = segments.slice(rootSegments.length)
      if (isProxyDll(candidate.file) && relative.length === 1) proxies.push(candidate.source)
      if (relative.length === 1 && archiveBaseName(candidate.file).toLowerCase() === UE4SS_DLL.toLowerCase()) {
        hasRuntime = true
      }
      if (
        relative.length === 2
        && relative[0].toLowerCase() === 'ue4ss'
        && archiveBaseName(candidate.file).toLowerCase() === UE4SS_DLL.toLowerCase()
      ) {
        hasRuntime = true
      }
    }

    if (hasRuntime) {
      seenRoots.add(rootKey)
      anchors.push({ rootSegments, proxyFiles: proxies })
    }
  }
  // An inner `ue4ss/UE4SS-settings.ini` beside `ue4ss/UE4SS.dll` belongs to its
  // outer proxy anchor (`dwmapi.dll`), not a second competing UE4SS runtime.
  return anchors.filter((candidate) => !anchors.some((other) => (
    other !== candidate
    && other.rootSegments.length < candidate.rootSegments.length
    && matchesPrefix(candidate.rootSegments, other.rootSegments)
  )))
}

function findLoaderAnchor(files: string[]): LoaderAnchor | null {
  const anchors = findLoaderAnchors(files)
  if (anchors.length === 0) return null
  if (anchors.length > 1) {
    throw new Error('Ambiguous package: multiple UE4SS runtime roots found in archive')
  }
  return anchors[0]
}

function isPureLoaderPackage(files: string[]): boolean {
  let anchor: LoaderAnchor | null
  try {
    anchor = findLoaderAnchor(files)
  } catch {
    // Reserve ambiguous UE4SS packages so installUe4ss rejects them explicitly.
    return true
  }
  if (!anchor) return false
  if (!isGameRelativeLayout(files)) return true

  // A game-relative archive whose files all reside inside the UE4SS anchor
  // (e.g. PUKEY_GODDESS_SHOT_TRICK/Binaries/Win64/dwmapi.dll + ue4ss/UE4SS.dll)
  // is still classified as MOD_TYPE_UE4SS; hybrid root archives go to Root.
  return collectEntries(files).every(({ file }) => matchesPrefix(splitArchivePath(file), anchor!.rootSegments))
}

function hasLoaderLayout(files: string[]): boolean {
  return findLoaderAnchors(files).length > 0
}

// ============================================================
// Game-Relative Root & Project Content Detection
// ============================================================

function findRootAnchor(file: string): { anchorIndex: number } | null {
  const segments = splitArchivePath(file)
  for (let index = 0; index < segments.length; index += 1) {
    if (ROOT_MARKERS.has(segments[index].toLowerCase()) && segments.length > index + 1) {
      return { anchorIndex: index }
    }
  }
  return null
}

function isGameRelativeLayout(files: string[]): boolean {
  return collectEntries(files).some(({ file }) => findRootAnchor(file) !== null)
}

function findContentAnchor(filePaths: string[]): number | null {
  const parsed = filePaths.map(splitArchivePath).filter((segments) => segments.length > 0)
  if (parsed.length === 0) return null
  const at = (segments: string[], index: number) => (
    segments.length > index + 1 && CONTENT_MARKERS.has(segments[index].toLowerCase())
  )
  if (
    parsed.some((segments) => at(segments, 0))
    && parsed.every((segments) => segments.length === 1 || CONTENT_MARKERS.has(segments[0].toLowerCase()))
  ) {
    return 0
  }
  const top = parsed[0][0].toLowerCase()
  if (
    parsed.every((segments) => segments[0].toLowerCase() === top)
    && parsed.every((segments) => segments.length >= 2)
    && parsed.some((segments) => at(segments, 1))
  ) {
    return 1
  }
  return null
}

// ============================================================
// PAK / IoStore & LogicMod Detection
// ============================================================

interface PakGroup {
  primary: string
  baseName: string
  stem: string
  logicRoot?: string[]
  companions: Array<{ source: string; extension: string }>
}

function hasInstallablePak(files: string[]): boolean {
  const byStem = new Map<string, Set<string>>()
  for (const entry of collectEntries(files)) {
    const ext = archiveExtName(entry.file)
    if (!(PAK_EXTENSIONS as readonly string[]).includes(ext)) continue
    const stem = entry.file.slice(0, -ext.length).toLowerCase()
    const extensions = byStem.get(stem) || new Set<string>()
    extensions.add(ext)
    byStem.set(stem, extensions)
  }
  for (const extensions of byStem.values()) {
    if (extensions.has('.pak') || (extensions.has('.utoc') && extensions.has('.ucas'))) return true
  }
  return false
}

function groupPaks(files: string[]): PakGroup[] {
  const entries = collectEntries(files)
  const byStem = new Map<string, Array<{ source: string; file: string; extension: string }>>()
  for (const entry of entries) {
    const ext = archiveExtName(entry.file)
    if (!(PAK_EXTENSIONS as readonly string[]).includes(ext)) continue
    const stem = entry.file.slice(0, -ext.length).toLowerCase()
    const list = byStem.get(stem) || []
    list.push({ ...entry, extension: ext })
    byStem.set(stem, list)
  }

  const groups: PakGroup[] = []
  for (const items of byStem.values()) {
    const pak = items.find((item) => item.extension === '.pak')
    const utoc = items.find((item) => item.extension === '.utoc')
    const ucas = items.find((item) => item.extension === '.ucas')
    const primary = pak ?? utoc ?? ucas

    if (!primary) {
      throw new Error(
        `Drunken Goddess Reflux: ${normalizeArchivePath(items[0].file)} is a signature file without a .pak or IO Store chunk`,
      )
    }
    if (Boolean(utoc) !== Boolean(ucas)) {
      throw new Error(
        `Drunken Goddess Reflux: incomplete IO Store pair for ${normalizeArchivePath(primary.file)}`,
      )
    }

    const companions = items.filter((item) => item !== primary)
    const baseName = archiveBaseName(primary.file)
    const logicIndex = findSegment(primary.file, 'LogicMods')
    groups.push({
      primary: primary.source,
      baseName,
      stem: baseName.slice(0, -primary.extension.length),
      logicRoot: logicIndex >= 0 ? splitArchivePath(primary.file).slice(0, logicIndex) : undefined,
      companions: companions.map((item) => ({ source: item.source, extension: item.extension })),
    })
  }
  return groups
}

function pakInstructions(group: PakGroup): Instruction[] {
  const instructions: Instruction[] = []
  if (group.logicRoot) {
    const relative = removeLeadingSegments(group.primary, group.logicRoot.length + 1)
    instructions.push({
      type: 'copy',
      source: group.primary,
      destination: archiveJoin(LOGIC_MODS_PATH, relative),
    })
    for (const companion of group.companions) {
      const companionFile = safeArchivePath(companion.source) || ''
      const relativeCompanion = removeLeadingSegments(companionFile, group.logicRoot.length + 1)
      instructions.push({
        type: 'copy',
        source: companion.source,
        destination: archiveJoin(LOGIC_MODS_PATH, relativeCompanion),
      })
    }
    return instructions
  }

  instructions.push({
    type: 'copy',
    source: group.primary,
    destination: archiveJoin(PAK_MODS_PATH, group.baseName),
  })
  for (const companion of group.companions) {
    instructions.push({
      type: 'copy',
      source: companion.source,
      destination: archiveJoin(PAK_MODS_PATH, `${group.stem}${companion.extension}`),
    })
  }
  return instructions
}

function findLogicAnchor(files: string[]): string[] | null {
  for (const { file } of collectEntries(files)) {
    if (!isPakLike(file)) continue
    const idx = findSegment(file, 'LogicMods')
    if (idx >= 0) return splitArchivePath(file).slice(0, idx)
  }
  return null
}

function findPaksAnchor(files: string[]): number | null {
  for (const { file } of collectEntries(files)) {
    if (!isPakLike(file)) continue
    const idx = findSegment(file, 'Paks')
    if (idx < 0) continue
    const segments = splitArchivePath(file)
    if (segments.some((segment) => segment.toLowerCase() === '~mods')) continue
    if (segments.some((segment) => segment.toLowerCase() === 'logicmods')) continue
    return idx
  }
  return null
}

// ============================================================
// UE4SS Mod Root Detection (Scripts / dlls / enabled.txt / ue4ss/Mods / Mods)
// ============================================================

interface Ue4ssModRoot {
  prefix: string[]
  folderId: string
}

function isDataFolder(segment: string): boolean {
  return UE4SS_DATA_FOLDERS.has(segment.toLowerCase())
}

function splitModRoot(root: string[]): { prefixLength: number; folderId: string } {
  for (let index = root.length - 1; index >= 0; index -= 1) {
    if (isDataFolder(root[index])) continue
    return { prefixLength: index + 1, folderId: root[index] }
  }
  return { prefixLength: root.length, folderId: '' }
}

function findUe4ssModRoot(
  files: string[],
  marker?: { segment: string; extensions: readonly string[] },
): string[] | null {
  const markers = marker ? [marker] : [SCRIPT_MARKER, DLL_MARKER]
  for (const { segment, extensions } of markers) {
    for (const { file } of collectEntries(files)) {
      if (!extensions.includes(archiveExtName(file))) continue
      const segments = splitArchivePath(file)
      const markerIndex = segments.findIndex((part) => part.toLowerCase() === segment)
      if (markerIndex < 0) continue
      return segments.slice(0, markerIndex)
    }
  }
  return null
}

/**
 * Collects every distinct UE4SS mod root in an archive.
 * Supports:
 * - `Scripts/**.lua` and `dlls/**.dll`
 * - Named folders containing `enabled.txt`
 * - Explicit `ue4ss/Mods/<ModName>/**` or `Mods/<ModName>/**` subtrees (aligned with Vortex)
 */
function collectUe4ssModRoots(files: string[]): Ue4ssModRoot[] {
  const found: Ue4ssModRoot[] = []
  const seen = new Set<string>()
  const entries = collectEntries(files)

  const pushPrefix = (prefix: string[], folderId: string) => {
    const key = prefix.map((part) => part.toLowerCase()).join('/')
    if (seen.has(key)) return
    seen.add(key)
    found.push({ prefix, folderId })
  }

  const pushMarker = (markerIndex: number, segments: string[]) => {
    const root = segments.slice(0, markerIndex)
    const { prefixLength, folderId } = splitModRoot(root)
    pushPrefix(root.slice(0, prefixLength), folderId)
  }

  // 1. Explicit `ue4ss/Mods/<ModName>/...` or `Mods/<ModName>/...` subtrees (non-pak).
  for (const { file } of entries) {
    if (isPakLike(file)) continue
    const segments = splitArchivePath(file)
    const lower = segments.map((segment) => segment.toLowerCase())
    const ue4ssIndex = lower.lastIndexOf('ue4ss')
    const modsIndex = lower.lastIndexOf('mods')

    if (modsIndex >= 0 && (ue4ssIndex === -1 || modsIndex > ue4ssIndex)) {
      // Must have `<ModName>/<payload>` beneath `Mods/` (ignore `Mods/mods.txt`).
      if (segments.length > modsIndex + 2) {
        const modName = segments[modsIndex + 1]
        if (modName && !isDataFolder(modName)) {
          pushPrefix(segments.slice(0, modsIndex + 2), modName)
        }
      }
      continue
    }

    if (ue4ssIndex >= 0 && segments.length > ue4ssIndex + 2) {
      const child = segments[ue4ssIndex + 1]
      if (child.toLowerCase() !== 'mods' && !isDataFolder(child)) {
        pushPrefix(segments.slice(0, ue4ssIndex + 2), child)
      }
    }
  }

  // 2. Payload markers: `Scripts/**.lua` and `dlls/**.dll`.
  for (const { segment, extensions } of [SCRIPT_MARKER, DLL_MARKER]) {
    for (const { file } of entries) {
      if (!extensions.includes(archiveExtName(file))) continue
      const segments = splitArchivePath(file)
      const markerIndex = segments.findIndex((part) => part.toLowerCase() === segment)
      if (markerIndex < 0) continue
      pushMarker(markerIndex, segments)
    }
  }

  // 3. Named folder keyed by `enabled.txt`.
  for (const { file } of entries) {
    if (archiveBaseName(file).toLowerCase() !== ENABLED_FILE.toLowerCase()) continue
    const segments = splitArchivePath(file)
    if (segments.length < 2) continue
    pushMarker(segments.length - 1, segments)
  }

  // Keep the shallowest root when one root is nested inside another.
  return found.filter((candidate) => !found.some((other) => (
    other !== candidate
    && other.prefix.length < candidate.prefix.length
    && matchesPrefix(candidate.prefix, other.prefix)
  )))
}

// ============================================================
// Binaries / Proxy DLL / ReShade Detection
// ============================================================

function findMarkerDir(files: string[], predicate: (filePath: string) => boolean): string[] | null {
  for (const { file } of collectEntries(files)) {
    if (predicate(file)) return splitArchivePath(file).slice(0, -1)
  }
  return null
}

function findVersionProxyDirs(files: string[]): string[][] {
  const dirs: string[][] = []
  const seen = new Set<string>()
  for (const { file } of collectEntries(files)) {
    if (!isVersionProxyDll(file)) continue
    const dir = splitArchivePath(file).slice(0, -1)
    const key = dir.map((part) => part.toLowerCase()).join('/')
    if (seen.has(key)) continue
    seen.add(key)
    dirs.push(dir)
  }
  return dirs
}

function hasVersionProxy(files: string[]): boolean {
  return findVersionProxyDirs(files).length > 0
}

function findWin64Dir(files: string[]): string[] | null {
  for (const { file } of collectEntries(files)) {
    if (isPakLike(file) || isUeConfigIni(file) || isSaveFile(file)) continue
    const idx = findSegment(file, 'Win64')
    if (idx >= 0) {
      const segments = splitArchivePath(file)
      if (segments.length > idx + 1) return segments.slice(0, idx + 1)
    }
  }
  return null
}

// ============================================================
// Testers
// ============================================================

export function testUe4ss(files: string[], gameId: number | string) {
  return testResult(
    isTargetGame(gameId)
    && !isFomodPackage(files)
    && hasLoaderLayout(files)
    && isPureLoaderPackage(files),
  )
}

export function testCombo(files: string[], gameId: number | string) {
  if (!isTargetGame(gameId) || isFomodPackage(files) || hasLoaderLayout(files) || isGameRelativeLayout(files)) {
    return testResult(false)
  }
  const hasPak = hasInstallablePak(files)
  const hasUe4ss = collectUe4ssModRoots(files).length > 0
  const hasProxy = hasVersionProxy(files)
  const kinds = Number(hasPak) + Number(hasUe4ss) + Number(hasProxy)
  if (kinds < 2) return testResult(false)

  // If version.dll sits directly above `ue4ss/` (no pak), it is a single Binaries/Win64
  // proxy tree and is cleaner to deploy intact via Binaries instead of splitting.
  if (!hasPak && hasProxy && hasUe4ss) {
    const proxyDirs = findVersionProxyDirs(files)
    const ue4ssRoots = collectUe4ssModRoots(files)
    const allInsideProxyUe4ss = ue4ssRoots.every((root) => (
      proxyDirs.some((proxyDir) => (
        matchesPrefix(root.prefix, [...proxyDir, 'ue4ss'])
      ))
    ))
    if (allInsideProxyUe4ss) return testResult(false)
  }

  return testResult(true)
}

export function testLogic(files: string[], gameId: number | string) {
  return testResult(
    isTargetGame(gameId)
    && !isFomodPackage(files)
    && !hasLoaderLayout(files)
    && !isGameRelativeLayout(files)
    && !testCombo(files, gameId).supported
    && findLogicAnchor(files) !== null,
  )
}

export function testScript(files: string[], gameId: number | string) {
  return testResult(
    isTargetGame(gameId)
    && !isFomodPackage(files)
    && !hasLoaderLayout(files)
    && !isGameRelativeLayout(files)
    && !testCombo(files, gameId).supported
    && !hasVersionProxy(files)
    && findUe4ssModRoot(files, SCRIPT_MARKER) !== null,
  )
}

export function testDll(files: string[], gameId: number | string) {
  return testResult(
    isTargetGame(gameId)
    && !isFomodPackage(files)
    && !hasLoaderLayout(files)
    && !isGameRelativeLayout(files)
    && !testCombo(files, gameId).supported
    && !hasVersionProxy(files)
    && findUe4ssModRoot(files, DLL_MARKER) !== null,
  )
}

/** A UE4SS mod folder keyed by `ue4ss/Mods/<Mod>`, `Mods/<Mod>`, or `<Mod>/enabled.txt`. */
export function testUe4ssFolder(files: string[], gameId: number | string) {
  if (!isTargetGame(gameId) || isFomodPackage(files) || hasLoaderLayout(files) || isGameRelativeLayout(files)) {
    return testResult(false)
  }
  if (hasInstallablePak(files) || hasVersionProxy(files)) return testResult(false)
  if (findUe4ssModRoot(files) !== null) return testResult(false)
  const paths = collectEntries(files).map((entry) => entry.file)
  if (findContentAnchor(paths) !== null) return testResult(false)
  return testResult(collectUe4ssModRoots(files).length > 0)
}

/** A bare `.lua` mod without a `Scripts/` folder. */
export function testLua(files: string[], gameId: number | string) {
  if (!isTargetGame(gameId) || isFomodPackage(files) || hasLoaderLayout(files) || isGameRelativeLayout(files)) {
    return testResult(false)
  }
  if (findUe4ssModRoot(files) !== null || hasInstallablePak(files) || hasVersionProxy(files)) return testResult(false)
  if (collectUe4ssModRoots(files).length > 0 || hasBaseName(files, ENABLED_FILE)) return testResult(false)
  const paths = collectEntries(files).map((entry) => entry.file)
  if (findContentAnchor(paths) !== null) return testResult(false)
  return testResult(findMarkerDir(files, (filePath) => archiveExtName(filePath) === '.lua') !== null)
}

export function testUe4ssFolderOrLua(files: string[], gameId: number | string) {
  const folder = testUe4ssFolder(files, gameId)
  return folder.supported ? folder : testLua(files, gameId)
}

export function testContent(files: string[], gameId: number | string) {
  if (!isTargetGame(gameId) || isFomodPackage(files) || hasLoaderLayout(files) || isGameRelativeLayout(files)) {
    return testResult(false)
  }
  const paths = collectEntries(files).map((entry) => entry.file)
  return testResult(findContentAnchor(paths) !== null)
}

export function testPakAlt(files: string[], gameId: number | string) {
  if (!isTargetGame(gameId) || isFomodPackage(files) || hasLoaderLayout(files) || isGameRelativeLayout(files)) {
    return testResult(false)
  }
  if (!hasInstallablePak(files) || findLogicAnchor(files) !== null) return testResult(false)
  if (testCombo(files, gameId).supported) return testResult(false)
  return testResult(findPaksAnchor(files) !== null)
}

export function testPak(files: string[], gameId: number | string) {
  if (!isTargetGame(gameId) || isFomodPackage(files) || hasLoaderLayout(files) || isGameRelativeLayout(files)) {
    return testResult(false)
  }
  if (!hasInstallablePak(files) || findLogicAnchor(files) !== null || findPaksAnchor(files) !== null) {
    return testResult(false)
  }
  const paths = collectEntries(files).map((entry) => entry.file)
  if (findContentAnchor(paths) !== null) return testResult(false)
  if (collectUe4ssModRoots(files).length > 0 || hasBaseName(files, ENABLED_FILE)) return testResult(false)
  if (hasVersionProxy(files)) return testResult(false)
  return testResult(true)
}

export function testProxy(files: string[], gameId: number | string) {
  if (!isTargetGame(gameId) || isFomodPackage(files) || hasLoaderLayout(files) || isGameRelativeLayout(files)) {
    return testResult(false)
  }
  if (hasInstallablePak(files)) return testResult(false)
  if (testCombo(files, gameId).supported) return testResult(false)
  const paths = collectEntries(files).map((entry) => entry.file)
  if (findContentAnchor(paths) !== null) return testResult(false)
  return testResult(hasVersionProxy(files))
}

export function testReshade(files: string[], gameId: number | string) {
  if (!isTargetGame(gameId) || isFomodPackage(files) || hasLoaderLayout(files) || isGameRelativeLayout(files)) {
    return testResult(false)
  }
  if (hasInstallablePak(files)) return testResult(false)
  return testResult(hasBaseName(files, 'ReShade.ini'))
}

export function testPreset(files: string[], gameId: number | string) {
  if (!isTargetGame(gameId) || isFomodPackage(files) || hasLoaderLayout(files) || isGameRelativeLayout(files)) {
    return testResult(false)
  }
  if (hasInstallablePak(files) || hasBaseName(files, ENABLED_FILE) || hasBaseName(files, 'ReShade.ini')) {
    return testResult(false)
  }
  if (collectUe4ssModRoots(files).length > 0) return testResult(false)
  return testResult(findMarkerDir(files, isLoosePresetIni) !== null)
}

export function testBinaryDll(files: string[], gameId: number | string) {
  if (!isTargetGame(gameId) || isFomodPackage(files) || hasLoaderLayout(files) || isGameRelativeLayout(files)) {
    return testResult(false)
  }
  if (hasInstallablePak(files) || hasBaseName(files, ENABLED_FILE) || hasBaseName(files, 'ReShade.ini')) {
    return testResult(false)
  }
  if (collectUe4ssModRoots(files).length > 0) return testResult(false)
  const paths = collectEntries(files).map((entry) => entry.file)
  if (findContentAnchor(paths) !== null) return testResult(false)
  return testResult(
    findMarkerDir(files, (filePath) => archiveExtName(filePath) === '.dll') !== null
    || findWin64Dir(files) !== null,
  )
}

export function testBinaries(files: string[], gameId: number | string) {
  const proxy = testProxy(files, gameId)
  if (proxy.supported) return proxy
  const reshade = testReshade(files, gameId)
  if (reshade.supported) return reshade
  const preset = testPreset(files, gameId)
  if (preset.supported) return preset
  return testBinaryDll(files, gameId)
}

export function testRoot(files: string[], gameId: number | string) {
  if (!isTargetGame(gameId) || isFomodPackage(files)) return testResult(false)
  return testResult(isGameRelativeLayout(files))
}

// ============================================================
// Installers
// ============================================================

export function installUe4ss(files: string[]) {
  const anchor = findLoaderAnchor(files)
  if (!anchor) return { instructions: [] as Instruction[], modType: MOD_TYPE_UE4SS }

  const instructions: Instruction[] = []
  for (const { source, relative } of filesUnderRoot(files, anchor.rootSegments)) {
    pushUnique(instructions, {
      type: 'copy',
      source,
      destination: archiveJoin(BINARIES_PATH, relative),
    })
  }
  return { instructions, modType: MOD_TYPE_UE4SS }
}

export function installLogic(files: string[]) {
  const instructions: Instruction[] = []
  for (const { source, file } of collectEntries(files)) {
    const idx = findSegment(file, 'LogicMods')
    if (idx < 0) continue
    const relative = splitArchivePath(file).slice(idx + 1).join('/')
    if (!relative) continue
    pushUnique(instructions, {
      type: 'copy',
      source,
      destination: archiveJoin(LOGIC_MODS_PATH, relative),
    })
  }
  return { instructions, modType: MOD_TYPE_LOGIC }
}

export function installUe4ssMod(files: string[], stagingPath: string | undefined, modType: string) {
  const roots = collectUe4ssModRoots(files)
  if (roots.length === 0) return { instructions: [] as Instruction[], modType }

  const fallbackId = fallbackFolderId(stagingPath)
  const resolved = roots.map((root) => ({
    prefix: root.prefix,
    folderId: root.folderId || fallbackId,
  }))

  const claimed = new Map<string, string>()
  for (const root of resolved) {
    const key = root.folderId.toLowerCase()
    const prefixKey = root.prefix.join('/').toLowerCase()
    const previous = claimed.get(key)
    if (previous !== undefined && previous !== prefixKey) {
      throw new Error(
        `Drunken Goddess Reflux: two UE4SS mods in this archive are named "${root.folderId}" (${previous || '<archive root>'} and ${prefixKey || '<archive root>'}); rename one so the folders stay separate`,
      )
    }
    claimed.set(key, prefixKey)
  }

  const ordered = [...resolved].sort((a, b) => b.prefix.length - a.prefix.length)
  const instructions: Instruction[] = [
    { type: 'attribute', key: 'drunkenGoddessRefluxUe4ssFolderId', value: resolved[0].folderId },
  ]
  if (resolved.length > 1) {
    instructions.push({
      type: 'attribute',
      key: 'drunkenGoddessRefluxUe4ssFolderIds',
      value: resolved.map((root) => root.folderId),
    })
  }

  const enabledFolders = new Set<string>()
  for (const { source, file } of collectEntries(files)) {
    if (isPakLike(file)) continue
    const segments = splitArchivePath(file)
    const owner = ordered.find((root) => matchesPrefix(segments, root.prefix))
    if (!owner) continue

    let destination: string | null = null
    const ue4ssModsIndex = segments.findIndex((segment, index) => (
      segment.toLowerCase() === 'ue4ss' && segments[index + 1]?.toLowerCase() === 'mods'
    ))
    if (ue4ssModsIndex >= 0 && segments.length > ue4ssModsIndex + 2) {
      const relativePath = segments.slice(ue4ssModsIndex + 2).join('/')
      if (relativePath) destination = archiveJoin(UE4SS_MODS_PATH, relativePath)
    }
    if (!destination) {
      const relativePath = segments.slice(owner.prefix.length).join('/')
      if (!relativePath) continue
      destination = archiveJoin(UE4SS_MODS_PATH, owner.folderId, relativePath)
    }

    if (archiveBaseName(file).toLowerCase() === ENABLED_FILE.toLowerCase()) {
      enabledFolders.add(destination.split('/').slice(0, -1).join('/').toLowerCase())
    }
    pushUnique(instructions, { type: 'copy', source, destination })
  }

  for (const root of resolved) {
    const folderPath = archiveJoin(UE4SS_MODS_PATH, root.folderId)
    const deployed = instructions.some((instruction) => (
      instruction.type === 'copy'
      && String(instruction.destination).toLowerCase().startsWith(`${folderPath.toLowerCase()}/`)
    ))
    if (!deployed || enabledFolders.has(folderPath.toLowerCase())) continue
    instructions.push({
      type: 'generatefile',
      data: '',
      destination: archiveJoin(folderPath, ENABLED_FILE),
    })
  }

  return { instructions, modType }
}

export function installScript(files: string[], stagingPath?: string) {
  return installUe4ssMod(files, stagingPath, MOD_TYPE_SCRIPT)
}

export function installDll(files: string[], stagingPath?: string) {
  return installUe4ssMod(files, stagingPath, MOD_TYPE_DLL)
}

export function installUe4ssFolder(files: string[], stagingPath?: string) {
  return installUe4ssMod(files, stagingPath, MOD_TYPE_UE4SS_FOLDER)
}

export function installLua(files: string[], stagingPath?: string) {
  const anchor = findMarkerDir(files, (filePath) => archiveExtName(filePath) === '.lua')
  if (!anchor) return { instructions: [] as Instruction[], modType: MOD_TYPE_UE4SS_FOLDER }
  const folderId = anchor.length > 0 ? anchor[anchor.length - 1] : fallbackFolderId(stagingPath)
  const rootSegments = anchor.length > 0 ? anchor : []
  const instructions: Instruction[] = [
    { type: 'attribute', key: 'drunkenGoddessRefluxUe4ssFolderId', value: folderId },
    ...deploySubtree(files, rootSegments, archiveJoin(UE4SS_MODS_PATH, folderId)),
    {
      type: 'generatefile',
      data: '',
      destination: archiveJoin(UE4SS_MODS_PATH, folderId, ENABLED_FILE),
    },
  ]
  return { instructions, modType: MOD_TYPE_UE4SS_FOLDER }
}

export function installUe4ssFolderOrLua(files: string[], stagingPath?: string) {
  return testUe4ssFolder(files, GAME_ID).supported
    ? installUe4ssFolder(files, stagingPath)
    : installLua(files, stagingPath)
}

export function installContent(files: string[]) {
  const paths = collectEntries(files).map((entry) => entry.file)
  const anchor = findContentAnchor(paths)
  if (anchor === null) return { instructions: [] as Instruction[], modType: MOD_TYPE_CONTENT }
  const instructions: Instruction[] = []
  for (const { source, file } of collectEntries(files)) {
    const segments = splitArchivePath(file)
    const relativePath = segments.slice(anchor).join('/')
    if (!relativePath) continue
    pushUnique(instructions, {
      type: 'copy',
      source,
      destination: archiveJoin(GAME_FOLDER, relativePath),
    })
  }
  return { instructions, modType: MOD_TYPE_CONTENT }
}

export function installPakAlt(files: string[]) {
  const anchor = findPaksAnchor(files)
  if (anchor === null) return { instructions: [] as Instruction[], modType: MOD_TYPE_PAK_ALT }
  const instructions: Instruction[] = []
  for (const { source, file } of collectEntries(files)) {
    const segments = splitArchivePath(file)
    if (segments.length <= anchor) continue
    const relativePath = segments.slice(anchor).join('/')
    pushUnique(instructions, {
      type: 'copy',
      source,
      destination: archiveJoin(GAME_FOLDER, 'Content', relativePath),
    })
  }
  return { instructions, modType: MOD_TYPE_PAK_ALT }
}

export function installPak(files: string[]) {
  const groups = groupPaks(files)
  const instructions: Instruction[] = []
  for (const group of groups) {
    for (const instruction of pakInstructions(group)) pushUnique(instructions, instruction)
  }
  if (instructions.length > 0) {
    instructions.unshift({
      type: 'attribute',
      key: 'drunkenGoddessRefluxPakFiles',
      value: groups.map((group) => group.baseName),
    })
  }
  return { instructions, modType: MOD_TYPE_PAK }
}

function installIntoBinaries(files: string[], anchor: string[] | null, modType: string) {
  if (!anchor) return { instructions: [] as Instruction[], modType }
  const instructions: Instruction[] = []
  for (const instruction of deploySubtree(files, anchor, BINARIES_PATH)) {
    pushUnique(instructions, instruction)
  }
  return { instructions, modType }
}

export function installProxy(files: string[], excludedSources = new Set<string>()) {
  const dirs = findVersionProxyDirs(files)
  const instructions: Instruction[] = []
  for (const dir of dirs) {
    for (const { source, relative } of filesUnderRoot(files, dir)) {
      if (excludedSources.has(source)) continue
      pushUnique(instructions, {
        type: 'copy',
        source,
        destination: archiveJoin(BINARIES_PATH, relative),
      })
    }
  }
  return { instructions, modType: MOD_TYPE_BINARIES }
}

export function installReshade(files: string[]) {
  return installIntoBinaries(files, findMarkerDir(files, isReShadeIni), MOD_TYPE_BINARIES)
}

export function installPreset(files: string[]) {
  return installIntoBinaries(files, findMarkerDir(files, isLoosePresetIni), MOD_TYPE_BINARIES)
}

export function installBinaryDll(files: string[]) {
  const anchors: string[][] = []
  const seen = new Set<string>()
  for (const { file } of collectEntries(files)) {
    if (archiveExtName(file) !== '.dll') continue
    const dir = splitArchivePath(file).slice(0, -1)
    const key = dir.map((part) => part.toLowerCase()).join('/')
    if (seen.has(key)) continue
    seen.add(key)
    anchors.push(dir)
  }
  if (anchors.length === 0) {
    const win64 = findWin64Dir(files)
    return installIntoBinaries(files, win64, MOD_TYPE_BINARIES)
  }
  const instructions: Instruction[] = []
  for (const anchor of anchors) {
    for (const instruction of deploySubtree(files, anchor, BINARIES_PATH)) {
      pushUnique(instructions, instruction)
    }
  }
  return { instructions, modType: MOD_TYPE_BINARIES }
}

export function installBinaries(files: string[]) {
  if (testProxy(files, GAME_ID).supported) return installProxy(files)
  if (testReshade(files, GAME_ID).supported) return installReshade(files)
  if (testPreset(files, GAME_ID).supported) return installPreset(files)
  return installBinaryDll(files)
}

export function installCombo(files: string[], stagingPath?: string) {
  const instructions: Instruction[] = []
  const claimedSources = new Set<string>()

  const pakGroups = hasInstallablePak(files) ? groupPaks(files) : []
  if (pakGroups.length > 0) {
    for (const instruction of installLogic(files).instructions) {
      pushUnique(instructions, instruction)
      if (typeof instruction.source === 'string') claimedSources.add(instruction.source)
    }
    for (const group of pakGroups) {
      if (group.logicRoot) continue
      for (const instruction of pakInstructions(group)) {
        pushUnique(instructions, instruction)
        if (typeof instruction.source === 'string') claimedSources.add(instruction.source)
      }
    }
  }

  const modInstall = installUe4ssMod(files, stagingPath, MOD_TYPE_COMBO)
  for (const instruction of modInstall.instructions) {
    if (instruction.type === 'attribute') continue
    pushUnique(instructions, instruction)
    if (typeof instruction.source === 'string') claimedSources.add(instruction.source)
  }

  if (hasVersionProxy(files)) {
    const proxyInstall = installProxy(files, claimedSources)
    for (const instruction of proxyInstall.instructions) {
      pushUnique(instructions, instruction)
    }
  }

  if (pakGroups.length > 0 && instructions.length > 0) {
    instructions.unshift({
      type: 'attribute',
      key: 'drunkenGoddessRefluxPakFiles',
      value: pakGroups.map((group) => group.baseName),
    })
  }

  return { instructions, modType: MOD_TYPE_COMBO }
}

export function installRoot(files: string[]) {
  const instructions: Instruction[] = []
  for (const { source, file } of collectEntries(files)) {
    const anchor = findRootAnchor(file)
    if (!anchor) continue
    const destination = splitArchivePath(file).slice(anchor.anchorIndex).join('/')
    pushUnique(instructions, { type: 'copy', source, destination })
  }
  return { instructions, modType: MOD_TYPE_ROOT }
}

/**
 * Normalizes a FOMOD output destination to a game-root-relative path.
 */
export function normalizeFomodDestination(destination: string): string {
  const normalized = normalizeArchivePath(destination).replace(/^(\.\/)+/, '')
  if (!normalized) return normalized
  const segments = splitArchivePath(normalized)
  const first = segments[0]?.toLowerCase() || ''

  if (ROOT_MARKERS.has(first)) return segments.join('/')
  if (CONTENT_MARKERS.has(first)) return archiveJoin(GAME_FOLDER, ...segments)
  if (first === '~mods' || first === 'logicmods') return archiveJoin(PAK_ROOT_PATH, ...segments)
  if (first === 'paks') return archiveJoin(GAME_FOLDER, 'Content', ...segments)
  if (first === 'ue4ss') return archiveJoin(BINARIES_PATH, ...segments)
  if (isPakLike(normalized)) return archiveJoin(PAK_MODS_PATH, ...segments)
  return segments.join('/')
}
