import type { IExtensionContext } from 'heybox-mod-api'
import { GAME_ID, PLUGIN_TYPE, installPlugin, testPlugin } from './src/installer'

const executable = 'Hollow Knight Silksong.exe'
const configPreset = /^BepInEx\/config\/.+\.(?:cfg|conf|ini|json5?|toml|xml|ya?ml)$/i
const loaderFiles = ['winhttp.dll', 'doorstop_config.ini', 'BepInEx/core/BepInEx.dll']
const loaderRequirement = {
  key: 'silksong-bepinex-5-x64',
  name: 'BepInEx 5（Windows x64）',
  url: 'https://github.com/BepInEx/BepInEx/releases/tag/v5.4.23.4',
}

export default function main(context: IExtensionContext) {
  const { fs, path, GameStoreHelper } = context.api.util
  let selectedPath: string | undefined

  async function hasFile(root: string, relative: string) {
    try {
      return (await fs.stat(path.join(root, relative))).isFile
    } catch {
      return false
    }
  }

  async function queryPath() {
    if (selectedPath && await hasFile(selectedPath, executable)) return selectedPath
    const game = await GameStoreHelper.findByAppId(GAME_ID)
    return game && await hasFile(game.gamePath, executable) ? game.gamePath : undefined
  }

  async function loaderStatus(gamePath?: string) {
    const installed = !!gamePath && (await Promise.all(loaderFiles.map(file => hasFile(gamePath, file)))).every(Boolean)
    if (installed) return { installed, gamePath, requirements: [] }
    const code = 'EXTENSION_REQUIRED_MODS_MISSING'
    const requirements = [loaderRequirement]
    return { installed, gamePath, code, requirements, requirement: { code, requirements } }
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

  async function install(files: string[]) {
    const result = installPlugin(files)
    if (!result.instructions.some(instruction => configPreset.test(instruction.destination))) return result
    const gamePath = selectedPath ?? await queryPath()
    if (!gamePath || (selectedPath && !await hasFile(gamePath, executable))) {
      throw new Error('无法确定游戏目录，不能安全安装配置预设')
    }
    const instructions = []
    for (const instruction of result.instructions) {
      if (!configPreset.test(instruction.destination)) {
        instructions.push(instruction)
      } else if (await configIsMissing(gamePath, instruction.destination)) {
        instructions.push({ ...instruction, verification: 'exists', conflictPolicy: 'prompt' })
      }
    }
    return { ...result, instructions }
  }

  context.registerGame({
    id: GAME_ID,
    name: '空洞骑士：丝之歌',
    executable,
    requiredFiles: [executable],
    queryPath,
    modPath: '.',
    modPathIsRelative: true,
    queryModPath: () => '.',
    mergeMods: true,
    requiresCleanup: true,
    details: { steamAppId: GAME_ID, customOpenModsPath: 'BepInEx/plugins' },
    environment: { SteamAPPId: String(GAME_ID) },
    setup: async (discovery?: { path?: string; gamePath?: string }) => {
      const candidate = discovery?.path || discovery?.gamePath || await queryPath()
      if (!candidate || !await hasFile(candidate, executable)) {
        throw new Error(`请选择包含 ${executable} 的游戏安装目录。`)
      }
      selectedPath = candidate
      return loaderStatus(candidate)
    },
  })

  context.registerModType(
    PLUGIN_TYPE, 30, id => Number(id) === GAME_ID, () => '{gamePath}',
    input => {
      const files = Array.isArray(input) ? input : input && typeof input === 'object' && 'files' in input ? input.files : undefined
      return Array.isArray(files) && testPlugin(files, GAME_ID).supported
    },
    { name: 'BepInEx 插件' },
  )
  context.registerInstaller(PLUGIN_TYPE, 30, testPlugin, install)
  context.registerExtensionAction(GAME_ID, 'getExtensionRequiredMods', async () => loaderStatus(await queryPath()))
  return true
}
