import type {
  DeploymentOptions,
  FinalFileInstruction,
  IExtensionContext,
  InstallerInstall,
  InstallerTest,
} from 'heybox-mod-api'
import {
  DLLS_MANIFEST_NAME,
  DLLS_MANIFEST_RELPATH,
  MODPATHS_MANIFEST_NAME,
  MODPATHS_MANIFEST_RELPATH,
  mergeDllsFragments,
  mergeModPathsFragments,
  parseDllsManifest,
  parseModPathsManifest,
  serializeDllsFragment,
  serializeModPathsFragment,
} from './manifest'

export const GAME_ID = 686060
export const GAME_NAME = 'Mewgenics'
export const EXECUTABLE = 'Mewgenics.exe'
export const MODS_DIR = 'mods'
export const LOADER_DLL = 'version.dll'
export const LOADER_CONFIG = 'chainloader.ini'
/** Optional Heybox mod ID for Mewjector; left undefined until published on Heybox mod hub. */
export const MEWJECTOR_REQUIRED_MOD_ID: number | undefined = undefined

export const LOADER_TYPE_ID = `${GAME_ID}-loader`
export const HYBRID_TYPE_ID = `${GAME_ID}-hybrid`
export const DLL_TYPE_ID = `${GAME_ID}-dll`
export const RESOURCE_TYPE_ID = `${GAME_ID}-resource`
export const LAUNCH_TOOL_ID = `mewgenics-modded-launch-${GAME_ID}`

export const MULTI_MOD_ARCHIVE_ERROR = '检测到多模组合集压缩包，请解压后按单个模组分别导入'

const EXCLUDED_SYSTEM_DLLS = new Set([
  'version.dll',
  'steam_api64.dll',
  'steam_api.dll',
  'd3d9.dll',
  'd3d11.dll',
  'dxgi.dll',
  'dinput8.dll',
  'winmm.dll',
  'vcruntime140.dll',
  'vcruntime140_1.dll',
  'msvcp140.dll',
  'ucrtbase.dll',
  'zlib1.dll',
  'libcrypto-3.dll',
  'libssl-3.dll',
])

const RESOURCE_DIRS = new Set(['data', 'swfs', 'textures', 'item_pools', 'audio', 'shaders'])
const RESOURCE_EXACT_FILES = new Set(['modinfo.gon'])
const RESOURCE_EXT_RE = /\.(?:gon(?:\.(?:patch|merge|append))?|csv(?:\.append)?|swf)$/i
const FLAT_DLL_IGNORED_FILES = new Set([
  'description.json',
  'info.json',
  'manifest.json',
  'modinfo.gon',
])
const WINDOWS_RESERVED_NAMES = /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])$/i

interface ArchiveFile {
  source: string
  path: string
}

export interface ModToolRegistration {
  id: string
  title: string
  status?: (input: { gamePath: string; mods?: unknown[] }) => Promise<Record<string, unknown>>
  executable: (input: { gamePath: string }) => Promise<{ path: string; cwd?: string; args?: string[] }>
}

export interface FileMergeRegistration {
  id: string
  test: (targetPath: string, gamePath: string) => boolean
  merge: (ctx: { files: Array<{ path: string }> }) => Promise<{ data: string }>
}

function fileBasename(filePath: string): string {
  return filePath.slice(filePath.lastIndexOf('/') + 1)
}

function parentPrefix(filePath: string): string {
  const index = filePath.lastIndexOf('/')
  return index >= 0 ? filePath.slice(0, index + 1) : ''
}

function archiveFiles(input: readonly string[]): ArchiveFile[] {
  return input
    .filter(file => !/[\\/]$/.test(file))
    .map(source => {
      const normalized = source.replace(/\\/g, '/').replace(/^\.\//, '')
      const parts = normalized.split('/')
      if (
        !normalized ||
        parts.some(part => !part || part === '.' || part === '..' || /[:\u0000-\u001f]/.test(part))
      ) {
        throw new Error(`Unsafe archive path: ${source}`)
      }
      return { source, path: normalized }
    })
}

function isIgnoredMetaFile(file: ArchiveFile): boolean {
  const parts = file.path.split('/')
  const baseLower = fileBasename(file.path).toLowerCase()
  if (parts.some(part => {
    const lower = part.toLowerCase()
    return lower === 'fomod' || lower === '__macosx' || lower === '.git'
  })) {
    return true
  }
  return (
    baseLower === 'vortex_override_instructions.json' ||
    baseLower === '.ds_store' ||
    baseLower === 'thumbs.db' ||
    baseLower === '.gitignore' ||
    baseLower === '.gitattributes'
  )
}

function isFlatDocFile(filePath: string): boolean {
  return /^(?:readme|license|changelog|notice|third_party_notices)(?:\.[^.]+)?$/i.test(fileBasename(filePath))
}

function isExcludedSystemDll(fileNameLower: string): boolean {
  return EXCLUDED_SYSTEM_DLLS.has(fileNameLower) || fileNameLower.startsWith('api-ms-win-')
}

function isUserModDll(file: ArchiveFile): boolean {
  const name = fileBasename(file.path).toLowerCase()
  if (!name.endsWith('.dll')) return false
  return !isExcludedSystemDll(name)
}

function commonDirectoryPrefix(paths: readonly string[]): string {
  if (!paths.length) return ''
  const split = paths.map(p => p.split('/').filter(Boolean))
  const first = split[0]
  let len = 0
  while (len < first.length && split.every(parts => parts[len]?.toLowerCase() === first[len].toLowerCase())) {
    len++
  }
  return len ? `${first.slice(0, len).join('/')}/` : ''
}

function loaderAnchor(files: readonly ArchiveFile[]): string | undefined {
  const loaders = files.filter(file => fileBasename(file.path).toLowerCase() === LOADER_DLL)
  if (!loaders.length) return undefined
  const roots = [...new Set(loaders.map(file => parentPrefix(file.path)))]
  if (roots.length > 1) {
    throw new Error('Multiple Mewjector packages: select one package before installing')
  }
  return roots[0]
}

function userDllAnchor(files: readonly ArchiveFile[]): { prefix: string; entryDlls: ArchiveFile[] } | undefined {
  const dlls = files.filter(isUserModDll)
  if (!dlls.length) return undefined

  const byName = new Map<string, Set<string>>()
  for (const dll of dlls) {
    const key = fileBasename(dll.path).toLowerCase()
    const set = byName.get(key) || new Set<string>()
    set.add(parentPrefix(dll.path).toLowerCase())
    byName.set(key, set)
  }
  for (const dirs of byName.values()) {
    if (dirs.size > 1) {
      throw new Error('Multiple DLL mod variants: select one variant before installing')
    }
  }

  const dirPrefixes = [...new Set(dlls.map(dll => parentPrefix(dll.path)))]
  const prefix = commonDirectoryPrefix(dirPrefixes)
  const depths = dlls.map(dll => dll.path.slice(prefix.length).split('/').length)
  const minDepth = Math.min(...depths)
  const entryDlls = dlls.filter(dll => dll.path.slice(prefix.length).split('/').length === minDepth)
  return { prefix, entryDlls }
}

function resourceAnchor(files: readonly ArchiveFile[]): string | undefined {
  const roots = new Set<string>()
  for (const file of files) {
    const parts = file.path.split('/')
    const index = parts.findIndex((part, i) => {
      const lower = part.toLowerCase()
      return i < parts.length - 1
        ? RESOURCE_DIRS.has(lower)
        : RESOURCE_EXACT_FILES.has(lower) || RESOURCE_EXT_RE.test(lower)
    })
    if (index >= 0) {
      roots.add(parts.slice(0, index).join('/') + (index > 0 ? '/' : ''))
    }
  }
  if (roots.size > 1) {
    throw new Error(MULTI_MOD_ARCHIVE_ERROR)
  }
  return [...roots][0]
}

export function sanitizeModFolderName(input: string, fallback: string): string {
  const cleaned = String(input || '')
    .replace(/[<>:"/\\|?*\u0000-\u001f]+/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^[.\s]+|[.\s]+$/g, '')
    .slice(0, 80)
  if (!cleaned || WINDOWS_RESERVED_NAMES.test(cleaned)) {
    return fallback
  }
  return cleaned
}

async function readMetadataTitle(
  context: IExtensionContext | undefined,
  files: readonly ArchiveFile[],
  prefix: string,
  options?: DeploymentOptions,
): Promise<string | undefined> {
  const sourceMap = options?.sourcePathByFile
  if (!context?.api?.util?.fs?.readFile || !sourceMap) return undefined

  for (const metaName of ['description.json', 'info.json']) {
    const match = files.find(f => f.path.toLowerCase() === `${prefix.toLowerCase()}${metaName}`)
    if (!match) continue
    const physical = sourceMap[match.source]
    if (!physical) continue
    try {
      const raw = String(await context.api.util.fs.readFile(physical, 'utf8'))
      const parsed = JSON.parse(raw) as { title?: unknown }
      if (typeof parsed?.title === 'string' && parsed.title.trim()) {
        return parsed.title.trim()
      }
    } catch {
      // Ignore malformed metadata and fall back to folder/mod name
    }
  }
  return undefined
}

async function resolveModFolderName(
  context: IExtensionContext | undefined,
  files: readonly ArchiveFile[],
  resPrefix: string,
  fallbackBase: string,
  options?: DeploymentOptions,
): Promise<string> {
  if (resPrefix) {
    const folderSeg = resPrefix.replace(/\/$/, '').split('/').at(-1)
    if (folderSeg) {
      return sanitizeModFolderName(folderSeg, fallbackBase)
    }
  }

  const metaTitle = await readMetadataTitle(context, files, resPrefix, options)
  if (metaTitle) {
    return sanitizeModFolderName(metaTitle, fallbackBase)
  }

  const optionMod = (options as { mod?: { name?: string } } | undefined)?.mod
  if (typeof optionMod?.name === 'string' && optionMod.name.trim()) {
    return sanitizeModFolderName(optionMod.name, fallbackBase)
  }

  return sanitizeModFolderName(fallbackBase, 'mewgenics_mod')
}

function buildCopyInstructions(
  entries: ReadonlyArray<{ source: string; destination: string }>,
): FinalFileInstruction[] {
  const seen = new Set<string>()
  return entries.map(({ source, destination }) => {
    const key = destination.toLowerCase()
    if (seen.has(key)) {
      throw new Error(`Duplicate Windows destination: ${destination}`)
    }
    seen.add(key)
    const verification = /\.(?:ini|toml|json|cfg|txt|gon)$/i.test(destination) ? ('exists' as const) : undefined
    return verification
      ? { type: 'copy' as const, source, destination, verification }
      : { type: 'copy' as const, source, destination }
  })
}

function hasPrefixModInfo(files: readonly ArchiveFile[], prefix: string): boolean {
  const target = `${prefix.toLowerCase()}modinfo.gon`
  return files.some(f => f.path.toLowerCase() === target)
}

function isTargetRelativeFile(
  targetPath: string,
  gamePath: string,
  relativePath: string,
  join: (...segments: unknown[]) => string,
): boolean {
  const expected = join(gamePath, relativePath).replace(/\\/g, '/').toLowerCase()
  const actual = String(targetPath || '').replace(/\\/g, '/').toLowerCase()
  return actual === expected
}

async function isFilePresent(context: IExtensionContext, filePath: string): Promise<boolean> {
  try {
    return Boolean((await context.api.util.fs.stat(filePath)).isFile)
  } catch {
    return false
  }
}

async function isDirectoryPresent(context: IExtensionContext, dirPath: string): Promise<boolean> {
  try {
    return Boolean((await context.api.util.fs.stat(dirPath)).isDirectory)
  } catch {
    return false
  }
}

async function readManagedManifests(
  context: IExtensionContext,
  gamePath: string,
): Promise<{
  modEntries: ReturnType<typeof parseModPathsManifest>
  dlls: string[]
}> {
  const join = context.api.util.path.join
  const readSafe = async (rel: string): Promise<string> => {
    try {
      return String(await context.api.util.fs.readFile(join(gamePath, rel), 'utf8'))
    } catch {
      return ''
    }
  }
  const [modRaw, dllRaw] = await Promise.all([
    readSafe(MODPATHS_MANIFEST_RELPATH),
    readSafe(DLLS_MANIFEST_RELPATH),
  ])
  return {
    modEntries: parseModPathsManifest(modRaw),
    dlls: parseDllsManifest(dllRaw),
  }
}

/** Creates the Mewgenics installers and classification helpers. */
export function createInstallers(context?: IExtensionContext) {
  function classify(
    input: readonly string[],
    gameId: number | string,
  ): 'loader' | 'hybrid' | 'dll' | 'resource' | 'none' {
    if (Number(gameId) !== GAME_ID) return 'none'
    try {
      const files = archiveFiles(input).filter(file => !isIgnoredMetaFile(file))
      if (files.some(file => fileBasename(file.path).toLowerCase() === EXECUTABLE.toLowerCase())) {
        return 'none'
      }
      if (loaderAnchor(files) !== undefined) return 'loader'
      const dll = userDllAnchor(files)
      const res = resourceAnchor(files)
      if (dll !== undefined && res !== undefined) return 'hybrid'
      if (dll !== undefined) return 'dll'
      if (res !== undefined) return 'resource'
      return 'none'
    } catch {
      return 'none'
    }
  }

  const testLoader: InstallerTest = (files, gameId) => ({ supported: classify(files, gameId) === 'loader' })
  const testHybrid: InstallerTest = (files, gameId) => ({ supported: classify(files, gameId) === 'hybrid' })
  const testDll: InstallerTest = (files, gameId) => ({ supported: classify(files, gameId) === 'dll' })
  const testResources: InstallerTest = (files, gameId) => ({ supported: classify(files, gameId) === 'resource' })

  const installLoader: InstallerInstall = input => {
    const files = archiveFiles(input).filter(file => !isIgnoredMetaFile(file))
    const prefix = loaderAnchor(files)
    if (prefix === undefined) {
      throw new Error('未检测到 Mewjector 核心文件（version.dll）')
    }
    const entries = files
      .filter(file => file.path.startsWith(prefix))
      .map(file => ({
        source: file.source,
        destination: file.path.slice(prefix.length),
      }))
    return {
      instructions: buildCopyInstructions(entries),
      modType: LOADER_TYPE_ID,
    }
  }

  const installHybrid: InstallerInstall = async (input, _dest, options) => {
    const files = archiveFiles(input).filter(file => !isIgnoredMetaFile(file))
    if (loaderAnchor(files) !== undefined) {
      throw new Error('请使用前置加载器安装器安装 Mewjector')
    }
    const dllInfo = userDllAnchor(files)
    const resPrefix = resourceAnchor(files)
    if (!dllInfo || resPrefix === undefined) {
      throw new Error('未检测到有效的 Mewgenics 混合型（DLL + 资源）模组结构')
    }

    const fallbackStem = fileBasename(dllInfo.entryDlls[0]?.path || 'mewgenics_mod').replace(/\.dll$/i, '')
    const modFolderName = await resolveModFolderName(context, files, resPrefix, fallbackStem, options)

    const dllDirSet = new Set(dllInfo.entryDlls.map(d => parentPrefix(d.path).toLowerCase()))
    const movedSources = new Set<string>()
    const copyEntries: Array<{ source: string; destination: string }> = []
    const installedDllNames: string[] = []

    for (const file of files) {
      const base = fileBasename(file.path)
      const baseLower = base.toLowerCase()
      const dirLower = parentPrefix(file.path).toLowerCase()

      if (isUserModDll(file)) {
        movedSources.add(file.source)
        copyEntries.push({ source: file.source, destination: base })
        installedDllNames.push(base)
      } else if (dllDirSet.has(dirLower) && /\.(?:ini|toml)$/i.test(baseLower)) {
        movedSources.add(file.source)
        copyEntries.push({ source: file.source, destination: base })
      }
    }

    for (const file of files) {
      if (movedSources.has(file.source) || !file.path.startsWith(resPrefix)) continue
      const rel = file.path.slice(resPrefix.length)
      copyEntries.push({
        source: file.source,
        destination: `${modFolderName}/${rel}`,
      })
    }

    const hasModInfo = hasPrefixModInfo(files, resPrefix)
    const instructions: FinalFileInstruction[] = [
      ...buildCopyInstructions(copyEntries),
      {
        type: 'generatefile',
        source: '__heybox_mewgenics_modpaths__',
        destination: MODPATHS_MANIFEST_NAME,
        data: serializeModPathsFragment([{ name: modFolderName, hasModInfo }]),
        conflictPolicy: 'overwrite',
        verification: 'exists',
      },
      {
        type: 'generatefile',
        source: '__heybox_mewgenics_dlls__',
        destination: DLLS_MANIFEST_NAME,
        data: serializeDllsFragment(installedDllNames),
        conflictPolicy: 'overwrite',
        verification: 'exists',
      },
    ]

    return {
      instructions,
      modType: HYBRID_TYPE_ID,
    }
  }

  const installDll: InstallerInstall = input => {
    const files = archiveFiles(input).filter(file => !isIgnoredMetaFile(file))
    if (loaderAnchor(files) !== undefined) {
      throw new Error('请使用前置加载器安装器安装 Mewjector')
    }
    const dllInfo = userDllAnchor(files)
    if (!dllInfo) {
      throw new Error('未检测到有效的 Mewgenics DLL 模组结构')
    }

    const installedDllNames: string[] = []
    const copyEntries: Array<{ source: string; destination: string }> = []
    for (const file of files) {
      if (!file.path.startsWith(dllInfo.prefix)) continue
      const rel = file.path.slice(dllInfo.prefix.length)
      if (!rel.includes('/')) {
        const lower = rel.toLowerCase()
        if (isFlatDocFile(rel) || FLAT_DLL_IGNORED_FILES.has(lower)) continue
      }
      if (isUserModDll(file)) {
        installedDllNames.push(fileBasename(file.path))
      }
      copyEntries.push({ source: file.source, destination: rel })
    }

    const instructions: FinalFileInstruction[] = [
      ...buildCopyInstructions(copyEntries),
      {
        type: 'generatefile',
        source: '__heybox_mewgenics_dlls__',
        destination: DLLS_MANIFEST_NAME,
        data: serializeDllsFragment(installedDllNames),
        conflictPolicy: 'overwrite',
        verification: 'exists',
      },
    ]

    return {
      instructions,
      modType: DLL_TYPE_ID,
    }
  }

  const installResources: InstallerInstall = async (input, _dest, options) => {
    const files = archiveFiles(input).filter(file => !isIgnoredMetaFile(file))
    if (loaderAnchor(files) !== undefined) {
      throw new Error('请使用前置加载器安装器安装 Mewjector')
    }
    const resPrefix = resourceAnchor(files)
    if (resPrefix === undefined) {
      throw new Error('未检测到有效的 Mewgenics 资源或补丁模组结构')
    }

    const modFolderName = await resolveModFolderName(context, files, resPrefix, 'mewgenics_mod', options)
    const copyEntries = files
      .filter(file => file.path.startsWith(resPrefix))
      .map(file => ({
        source: file.source,
        destination: `${modFolderName}/${file.path.slice(resPrefix.length)}`,
      }))

    const hasModInfo = hasPrefixModInfo(files, resPrefix)
    const instructions: FinalFileInstruction[] = [
      ...buildCopyInstructions(copyEntries),
      {
        type: 'generatefile',
        source: '__heybox_mewgenics_modpaths__',
        destination: MODPATHS_MANIFEST_NAME,
        data: serializeModPathsFragment([{ name: modFolderName, hasModInfo }]),
        conflictPolicy: 'overwrite',
        verification: 'exists',
      },
    ]

    return {
      instructions,
      modType: RESOURCE_TYPE_ID,
    }
  }

  return {
    testLoader,
    testHybrid,
    testDll,
    testResources,
    installLoader,
    installHybrid,
    installDll,
    installResources,
  }
}

/** Registers Mewgenics game spec, mod types, installers, manifest mergers, and launch tool. */
export function registerMewgenics(context: IExtensionContext): boolean {
  const join = context.api.util.path.join
  const installers = createInstallers(context)

  context.registerGame({
    id: GAME_ID,
    name: GAME_NAME,
    shortName: GAME_NAME,
    executable: EXECUTABLE,
    requiredFiles: [EXECUTABLE],
    mergeMods: true,
    requiresCleanup: true,
    modPath: MODS_DIR,
    modPathIsRelative: true,
    queryPath: async () => {
      const game = await context.api.util.GameStoreHelper.findByAppId(GAME_ID)
      return game?.gamePath
    },
    environment: {
      SteamAPPId: String(GAME_ID),
    },
    details: {
      steamAppId: GAME_ID,
      supportsSymlinks: true,
      ignoreConflicts: ['**/readme*', '**/changelog*', '**/license*'],
      ignoreDeploy: ['**/fomod/**', '**/vortex_override_instructions.json'],
    },
    ...(MEWJECTOR_REQUIRED_MOD_ID !== undefined
      ? {
          localModFeatures: [
            {
              modId: MEWJECTOR_REQUIRED_MOD_ID,
              pinned: true,
              marked: true,
              mark: { type: 'prerequisite' as const, label: '前置加载器' },
            },
          ],
        }
      : {}),
  })

  const registerTypeAndInstaller = (
    typeId: string,
    modTypePriority: number,
    installerPriority: number,
    targetTemplate: string,
    test: InstallerTest,
    install: InstallerInstall,
    displayName: string,
  ) => {
    context.registerModType(
      typeId,
      modTypePriority,
      gameId => Number(gameId) === GAME_ID,
      () => targetTemplate,
      input => {
        if (!Array.isArray(input)) return false
        const res = test(input.map(String), GAME_ID)
        return typeof res === 'boolean' ? res : Boolean((res as { supported?: boolean })?.supported)
      },
      { name: displayName },
    )
    context.registerInstaller(typeId, installerPriority, test, install)
  }

  registerTypeAndInstaller(
    LOADER_TYPE_ID,
    50,
    50,
    '{gamePath}',
    installers.testLoader,
    installers.installLoader,
    'Mewjector DLL 前置加载器',
  )
  registerTypeAndInstaller(
    HYBRID_TYPE_ID,
    40,
    40,
    `{gamePath}/${MODS_DIR}`,
    installers.testHybrid,
    installers.installHybrid,
    'Mewgenics 混合型模组 (DLL + 资源)',
  )
  registerTypeAndInstaller(
    DLL_TYPE_ID,
    30,
    30,
    `{gamePath}/${MODS_DIR}`,
    installers.testDll,
    installers.installDll,
    'Mewgenics DLL 插件模组',
  )
  registerTypeAndInstaller(
    RESOURCE_TYPE_ID,
    20,
    20,
    `{gamePath}/${MODS_DIR}`,
    installers.testResources,
    installers.installResources,
    'Mewgenics 数据/资源补丁模组',
  )

  const registerFileMerge = (context as unknown as {
    registerFileMerge?: (registration: FileMergeRegistration) => void
  }).registerFileMerge

  if (typeof registerFileMerge === 'function') {
    registerFileMerge({
      id: `mewgenics-modpaths-${GAME_ID}`,
      test: (targetPath, gamePath) => isTargetRelativeFile(targetPath, gamePath, MODPATHS_MANIFEST_RELPATH, join),
      merge: async mergeContext => {
        const fragments: string[] = []
        for (const item of mergeContext.files) {
          fragments.push(String(await context.api.util.fs.readFile(item.path, 'utf8')))
        }
        return { data: mergeModPathsFragments(fragments) }
      },
    })

    registerFileMerge({
      id: `mewgenics-dlls-${GAME_ID}`,
      test: (targetPath, gamePath) => isTargetRelativeFile(targetPath, gamePath, DLLS_MANIFEST_RELPATH, join),
      merge: async mergeContext => {
        const fragments: string[] = []
        for (const item of mergeContext.files) {
          fragments.push(String(await context.api.util.fs.readFile(item.path, 'utf8')))
        }
        return { data: mergeDllsFragments(fragments) }
      },
    })
  }

  const registerModTool = (context as unknown as {
    registerModTool?: (tool: ModToolRegistration) => void
  }).registerModTool

  if (typeof registerModTool === 'function') {
    registerModTool({
      id: LAUNCH_TOOL_ID,
      title: '启动《喵喵的结合》（加载已启用 Mod）',
      status: async input => {
        const gamePath = input.gamePath
        if (!gamePath) {
          return {
            installed: false,
            attention: true,
            message: '未找到《喵喵的结合》安装目录',
          }
        }

        const [hasExe, hasLoader, manifests] = await Promise.all([
          isFilePresent(context, join(gamePath, EXECUTABLE)),
          isFilePresent(context, join(gamePath, LOADER_DLL)),
          readManagedManifests(context, gamePath),
        ])

        if (!hasExe) {
          return {
            installed: false,
            attention: true,
            message: `未检测到 ${EXECUTABLE}，请核对游戏安装路径`,
          }
        }

        const existingMods: Array<{ name: string; hasModInfo: boolean }> = []
        for (const entry of manifests.modEntries) {
          const dirPath = join(gamePath, MODS_DIR, entry.name)
          if (!(await isDirectoryPresent(context, dirPath))) continue
          const hasModInfo = entry.hasModInfo || (await isFilePresent(context, join(dirPath, 'modinfo.gon')))
          existingMods.push({ name: entry.name, hasModInfo })
        }

        const missingLoaderForDll = manifests.dlls.length > 0 && !hasLoader
        const missingModInfoCount = existingMods.filter(m => !m.hasModInfo).length

        const parts: string[] = []
        if (existingMods.length === 0 && manifests.dlls.length === 0) {
          parts.push('当前未启用任何受管 Mod，将以原版参数启动')
        } else {
          const segments: string[] = []
          if (existingMods.length > 0) segments.push(`${existingMods.length} 个资源/补丁 Mod (-modpaths)`)
          if (manifests.dlls.length > 0) segments.push(`${manifests.dlls.length} 个 DLL Mod`)
          parts.push(`就绪：将加载 ${segments.join('、')}`)
        }

        if (missingLoaderForDll) {
          parts.push(`警告：已启用 DLL Mod，但游戏根目录缺少 Mewjector (${LOADER_DLL})，请先安装前置加载器`)
        } else if (missingModInfoCount > 0) {
          parts.push(`提示：有 ${missingModInfoCount} 个 Mod 缺少 modinfo.gon（1.1 可正常加载，升级至 1.2 后需补齐）`)
        }

        return {
          installed: hasExe,
          attention: missingLoaderForDll,
          message: parts.join('；'),
          outputs: [
            ...existingMods.map(m => ({ name: `${MODS_DIR}/${m.name}`, missing: false })),
            ...manifests.dlls.map(dll => ({ name: `${MODS_DIR}/${dll}`, missing: !hasLoader })),
          ],
        }
      },
      executable: async input => {
        const gamePath = input.gamePath
        if (!gamePath || !(await isFilePresent(context, join(gamePath, EXECUTABLE)))) {
          throw new Error(`未找到 ${EXECUTABLE}，无法启动游戏。`)
        }

        const [hasLoader, manifests] = await Promise.all([
          isFilePresent(context, join(gamePath, LOADER_DLL)),
          readManagedManifests(context, gamePath),
        ])

        if (manifests.dlls.length > 0 && !hasLoader) {
          throw new Error(`已启用 ${manifests.dlls.length} 个 DLL Mod，请先安装并启用 Mewjector（${LOADER_DLL}）后再启动。`)
        }

        const activeDirs: string[] = []
        for (const entry of manifests.modEntries) {
          const dirPath = join(gamePath, MODS_DIR, entry.name)
          if (await isDirectoryPresent(context, dirPath)) {
            activeDirs.push(dirPath)
          }
        }

        const args = activeDirs.length > 0 ? ['-modpaths', ...activeDirs] : []
        return {
          path: join(gamePath, EXECUTABLE),
          cwd: gamePath,
          args,
        }
      },
    })
  }

  return true
}
