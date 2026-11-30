import type { IExtensionContext } from 'heybox-mod-api'
import { createInstallers, getRequiredMods, registerSoulsGame, type SoulsGame } from './src/adapter'

export const game: SoulsGame = {
  appid: 570940,
  name: 'Dark Souls Remastered',
  executable: 'DarkSoulsRemastered.exe',
  directory: '',
  nexusDomain: 'darksoulsremastered',
  loader: 'me2',
  launchMode: 'dinput8',
  requiredModId: 136732,
  resourceDirectories: ['chr', 'parts', 'map', 'param', 'menu', 'msg', 'event', 'script', 'sfx', 'sound', 'obj', 'font', 'mtd', 'shader', 'other', 'facegen', 'movie'],
  resourceFiles: [],
}
export const { testRoot, installRoot, testDinput8Chain, installDinput8Chain, testHybrid, installHybrid, testDll, installDll, testResources, installResources } = createInstallers(game)
export { ME2_CONFIG, SOTFS_CONFIG, renderMe2Config, parseManagedMe2Config, serializeExternalDllFragment, parseExternalDllFragment, renderDinput8Chain, serializeDinput8ChainFragment, parseDinput8ChainFragment } from './src/loader-config'
export const getExtensionRequiredMods = (context: IExtensionContext, gamePath?: string) => getRequiredMods(context, game, gamePath)
export default (context: IExtensionContext) => registerSoulsGame(context, game)
