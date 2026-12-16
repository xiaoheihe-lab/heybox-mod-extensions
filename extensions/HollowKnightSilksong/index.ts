import type { DeploymentOptions, IExtensionContext, InstallerInstall, InstallerTest } from 'heybox-mod-api'
import {
  resolveMultiPlatformGamePath,
  type ExtensionQueryPathContext,
} from '@heybox-mod-extensions/shared-utils/platform'
import { registerFomodInstaller } from '@heybox-mod-extensions/fomod-utils'
import {
  BRIDGE_TYPE,
  FOMOD_TYPE,
  GAME_ID,
  INSTALLER_SPECS,
  type DllLoaderHint,
  type InstallerKind,
  type MelonTargetLayout,
  detectDllLoaderFromText,
  installKind,
  testKind,
} from './src/installer'

const EXECUTABLE = 'Hollow Knight Silksong.exe'
const BRIDGE_MOD_ID = '139363'
const CONFIG_PRESET = /^BepInEx\/config\/.+\.(?:cfg|conf|ini|json5?|toml|xml|ya?ml)$/i
const BRIDGE_REQUIRED_FILES = ['winhttp.dll', 'doorstop_config.ini', 'BepInEx/core/BepInEx.dll']
const BRIDGE_REQUIRED_DIRS = ['MLLoader']

function getBridgeRequirement() {
  return {
    key: 'silksong-melon-bepinex-bridge',
    name: 'BepInEx 5 + MelonLoader Bridge',
    modId: BRIDGE_MOD_ID,
    mod_id: BRIDGE_MOD_ID,
    modType: BRIDGE_TYPE,
    openModDetailDialog: false,
    requirement: 'enabled',
  }
}

export default function main(context: IExtensionContext) {
  const { fs, path, GameStoreHelper } = context.api.util
  let selectedPath: string | undefined

  async function hasFile(root: string, relative: string): Promise<boolean> {
    if (!root || !fs || !path) return false
    try {
      return Boolean((await fs.stat(path.join(root, ...relative.split('/')))).isFile)
    } catch {
      return false
    }
  }

  async function hasDirectory(root: string, relative: string): Promise<boolean> {
    if (!root || !fs || !path) return false
    try {
      return Boolean((await fs.stat(path.join(root, ...relative.split('/')))).isDirectory)
    } catch {
      return false
    }
  }

  async function queryPath(queryCtx?: ExtensionQueryPathContext): Promise<string | undefined> {
    const injected = typeof queryCtx?.gamePath === 'string' ? queryCtx.gamePath.trim() : ''
    if (injected && await hasFile(injected, EXECUTABLE)) return injected
    if (selectedPath && await hasFile(selectedPath, EXECUTABLE)) return selectedPath
    const resolved = await resolveMultiPlatformGamePath(context, { steamAppIds: [GAME_ID] }, queryCtx)
    return resolved && await hasFile(resolved, EXECUTABLE) ? resolved : undefined
  }

  async function getRequirementStatus(gamePath?: string) {
    const resolvedGamePath = String(gamePath || await queryPath() || '')
    const [filesOk, dirsOk] = await Promise.all([
      Promise.all(BRIDGE_REQUIRED_FILES.map(file => hasFile(resolvedGamePath, file))),
      Promise.all(BRIDGE_REQUIRED_DIRS.map(dir => hasDirectory(resolvedGamePath, dir))),
    ])
    const installed = Boolean(resolvedGamePath) && filesOk.every(Boolean) && dirsOk.every(Boolean)
    const requirements = installed ? [] : [getBridgeRequirement()]
    return {
      installed,
      gamePath: resolvedGamePath,
      requirements,
    }
  }

  async function getExtensionRequiredMods(gamePath?: string) {
    const status = await getRequirementStatus(gamePath)
    if (status.installed) return status
    const code = 'EXTENSION_REQUIRED_MODS_MISSING'
    return {
      ...status,
      code,
      requirement: {
        code,
        requirements: status.requirements,
      },
    }
  }

  async function resolveMelonLayout(): Promise<MelonTargetLayout> {
    const gamePath = selectedPath ?? await queryPath()
    if (!gamePath) return 'mlloader'
    const [hasMLLoader, hasStandaloneMelon] = await Promise.all([
      hasDirectory(gamePath, 'MLLoader'),
      hasDirectory(gamePath, 'MelonLoader'),
    ])
    if (!hasMLLoader && hasStandaloneMelon) return 'standalone'
    return 'mlloader'
  }

  async function inspectDllLoader(
    files: string[],
    destinationPath?: string,
    options?: DeploymentOptions,
  ): Promise<DllLoaderHint> {
    const dllFiles = files.filter(file => /\.dll$/i.test(file))
    if (!dllFiles.length) return 'unknown'
    const sourceMap = options?.sourcePathByFile
    if (!sourceMap && !destinationPath) return 'unknown'

    if (!fs?.readFile) return 'unknown'
    const contents: string[] = []
    for (const file of dllFiles) {
      const normalized = file.replaceAll('\\', '/').replace(/^(?:\.\/)+/, '')
      const physicalPath = sourceMap?.[file]
        ?? sourceMap?.[normalized]
        ?? (destinationPath && path ? path.join(destinationPath, ...normalized.split('/')) : undefined)
      if (!physicalPath) continue
      try {
        const raw = await fs.readFile(physicalPath, 'latin1')
        contents.push(typeof raw === 'string' ? raw : raw.toString('latin1'))
      } catch {
        // Unreadable or virtual test path: safely fall back without dual copying.
      }
    }
    return contents.length ? detectDllLoaderFromText(contents) : 'unknown'
  }

  async function configIsMissing(gamePath: string, destination: string) {
    const parts = destination.split('/')
    let current = gamePath
    for (const [index, part] of parts.entries()) {
      current = path.join(current, part)
      let stat
      try {
        stat = await fs.stat(current)
      } catch (error) {
        const code = error && typeof error === 'object' && 'code' in error ? error.code : undefined
        const message = error && typeof error === 'object' && 'message' in error ? String(error.message) : String(error)
        if (code === 'ENOENT' || (code === undefined && /^ENOENT\b/.test(message))) return true
        throw new Error(`无法检查配置路径 ${current}：${message}`)
      }
      const leaf = index === parts.length - 1
      if (stat.isSymbolicLink || !(leaf ? stat.isFile : stat.isDirectory)) {
        throw new Error(`配置路径不是${leaf ? '普通文件' : '目录'}：${current}`)
      }
    }
    return false
  }

  async function installForKind(
    kind: InstallerKind,
    files: string[],
    destinationPath?: string,
    options?: DeploymentOptions,
  ) {
    if (kind === 'melonloader-mod') {
      const melonLayout = await resolveMelonLayout()
      return installKind(kind, files, { melonLayout })
    }
    if (kind !== 'bepinex-plugin') {
      return installKind(kind, files)
    }

    const dllHint = await inspectDllLoader(files, destinationPath, options)
    const melonLayout = (dllHint === 'melon-mod' || dllHint === 'melon-plugin')
      ? await resolveMelonLayout()
      : 'mlloader'
    const result = installKind(kind, files, { dllHint, melonLayout })
    if (!result.instructions.some(instruction => instruction.type === 'copy' && CONFIG_PRESET.test(instruction.destination))) {
      return result
    }

    const gamePath = selectedPath ?? await queryPath()
    if (!gamePath || (selectedPath && !await hasFile(gamePath, EXECUTABLE))) {
      throw new Error('无法确定游戏目录，不能安全安装配置预设')
    }

    const instructions = []
    for (const instruction of result.instructions) {
      if (instruction.type !== 'copy' || !CONFIG_PRESET.test(instruction.destination)) {
        instructions.push(instruction)
      } else if (await configIsMissing(gamePath, instruction.destination)) {
        instructions.push({ ...instruction, verification: 'exists' as const, conflictPolicy: 'prompt' as const })
      }
    }
    return { ...result, instructions }
  }

  context.registerGame({
    id: GAME_ID,
    name: '空洞骑士：丝之歌',
    executable: EXECUTABLE,
    requiredFiles: [EXECUTABLE],
    queryPath,
    modPath: '.',
    modPathIsRelative: true,
    queryModPath: () => '.',
    mergeMods: true,
    requiresCleanup: true,
    localModFeatures: [
      {
        modId: Number(BRIDGE_MOD_ID),
        marked: true,
        mark: { type: 'prerequisite', label: '前置模组' },
      },
    ],
    details: {
      steamAppId: GAME_ID,
      nexusGameDomainName: 'hollowknightsilksong',
      customOpenModsPath: 'BepInEx/plugins',
      ignoreConflicts: ['README.md', 'README.txt', 'CHANGELOG.md', 'LICENSE', 'manifest.json', 'icon.png'],
    },
    environment: { SteamAPPId: String(GAME_ID) },
    setup: async (discovery?: { path?: string; gamePath?: string }) => {
      const candidate = discovery?.path || discovery?.gamePath || await queryPath()
      if (!candidate || !await hasFile(candidate, EXECUTABLE)) {
        throw new Error(`请选择包含 ${EXECUTABLE} 的游戏安装目录。`)
      }
      selectedPath = candidate
      return getExtensionRequiredMods(candidate)
    },
  })

  const fomodContext = Object.create(context) as IExtensionContext
  fomodContext.registerInstaller = (id: string, priority: number, test: InstallerTest, install: InstallerInstall) => {
    context.registerInstaller(id, priority, (files, gameId) => {
      try {
        return test(files, gameId)
      } catch {
        return { supported: false }
      }
    }, install)
  }
  registerFomodInstaller(fomodContext, {
    gameId: GAME_ID,
    typeId: FOMOD_TYPE,
    priority: 200,
    name: 'FOMOD 安装包',
  })

  for (const { kind, modType, priority, name } of INSTALLER_SPECS) {
    const test = (files: string[], id: number | string) => testKind(kind, files, id)
    context.registerModType(
      modType,
      priority,
      id => Number(id) === GAME_ID,
      () => '{gamePath}',
      input => {
        const files = Array.isArray(input) ? input : input && typeof input === 'object' && 'files' in input ? input.files : undefined
        return Array.isArray(files) && test(files, GAME_ID).supported
      },
      { name },
    )
    context.registerInstaller(
      modType,
      priority,
      test,
      (files, destinationPath, options) => installForKind(kind, files, destinationPath, options),
    )
  }

  context.registerExtensionAction(GAME_ID, 'getExtensionRequiredMods', async (gamePath?: unknown) =>
    getExtensionRequiredMods(typeof gamePath === 'string' ? gamePath : undefined))
  return true
}
