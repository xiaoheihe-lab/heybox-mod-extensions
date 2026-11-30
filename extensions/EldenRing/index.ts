import type { IExtensionContext } from 'heybox-mod-api'
import { createInstallers, getRequiredMods, registerSoulsGame, type SoulsGame } from './src/adapter'

export const game: SoulsGame = {
  appid: 1245620,
  name: 'ELDEN RING',
  executable: 'Game/eldenring.exe',
  directory: 'Game',
  nexusDomain: 'eldenring',
  loader: 'me2',
  launchMode: 'launcher',
  requiredModId: 136749,
  seamlessCoop: true,
  resourceDirectories: [
    'action', 'asset', 'chr', 'cutscene', 'event', 'expression', 'facegen', 'font',
    'map', 'material', 'menu', 'movie', 'movie_dlc', 'msg', 'mtd', 'other',
    'param', 'parts', 'script', 'sd', 'sfx', 'shader', 'sound',
  ],
  resourceFiles: ['regulation.bin'],
  gameNativeDlls: [
    'amd_ags_x64.dll',
    'bink2w64.dll',
    'eossdk-win64-shipping.dll',
    'oo2core_6_win64.dll',
    'steam_api64.dll',
  ],
}

export const {
  testSeamless,
  installSeamless,
  testRoot,
  installRoot,
  testHybrid,
  installHybrid,
  testDll,
  installDll,
  testResources,
  installResources,
} = createInstallers(game)

export {
  ME2_CONFIG,
  SOTFS_CONFIG,
  renderMe2Config,
  parseManagedMe2Config,
  serializeExternalDllFragment,
  parseExternalDllFragment,
  renderDinput8Chain,
  serializeDinput8ChainFragment,
  parseDinput8ChainFragment,
} from './src/loader-config'

export const getExtensionRequiredMods = (context: IExtensionContext, gamePath?: string) => getRequiredMods(context, game, gamePath)
export default (context: IExtensionContext) => registerSoulsGame(context, game)
