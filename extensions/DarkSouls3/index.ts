import type { IExtensionContext } from 'heybox-mod-api'
import { createInstallers, getRequiredMods, registerSoulsGame, type SoulsGame } from './src/adapter'

export const game: SoulsGame = {
  appid: 374320,
  name: 'Dark Souls III',
  executable: 'Game/DarkSoulsIII.exe',
  directory: 'Game',
  nexusDomain: 'darksouls3',
  loader: 'me2',
  launchMode: 'dinput8',
  requiredModId: 136742,
  seamlessCoop: { launcher: 'ds3sc_launcher.exe', dll: 'ds3sc.dll' },
  resourceDirectories: ['chr', 'parts', 'map', 'param', 'menu', 'msg', 'event', 'script', 'sfx', 'sound', 'obj', 'font', 'mtd', 'material', 'shader', 'other', 'facegen', 'movie', 'action'],
  resourceFiles: ['Data0.bdt', 'Data0.bhd', 'regulation.bin'],
}
export const { testSeamless, installSeamless, testRoot, installRoot, testDinput8Chain, installDinput8Chain, testHybrid, installHybrid, testDll, installDll, testResources, installResources } = createInstallers(game)
export { ME2_CONFIG, SOTFS_CONFIG, renderMe2Config, parseManagedMe2Config, serializeExternalDllFragment, parseExternalDllFragment, renderDinput8Chain, serializeDinput8ChainFragment, parseDinput8ChainFragment } from './src/loader-config'
export const getExtensionRequiredMods = (context: IExtensionContext, gamePath?: string) => getRequiredMods(context, game, gamePath)
export default (context: IExtensionContext) => registerSoulsGame(context, game)
