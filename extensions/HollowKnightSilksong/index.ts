import type { IExtensionContext } from 'heybox-mod-api'
import { GAME_ID, PLUGIN_TYPE, installPlugin, testPlugin } from './src/installer'

const executable = 'Hollow Knight Silksong.exe'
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
  context.registerInstaller(PLUGIN_TYPE, 30, testPlugin, installPlugin)
  context.registerExtensionAction(GAME_ID, 'getExtensionRequiredMods', async () => loaderStatus(await queryPath()))
  return true
}
