import type { IExtensionContext } from 'heybox-mod-api'
import {
  resolveMultiPlatformGamePath,
  type ExtensionQueryPathContext,
} from '@heybox-mod-extensions/shared-utils/platform'
import { installPakArchive, testPakArchive } from './pak-installer'
import { hasRootLayout, installRoot, ROOT_MOD_TYPE, testRoot } from './root-installer'
export { installRoot, testRoot } from './root-installer'

const GAME_ID = 2138710
const MOD_TYPE = `${GAME_ID}-pak`
const MOD_PATH = 'Sifu/Content/Paks/~mods'
const PRIORITY = 25
const OPTIONS = { gameId: GAME_ID, gameName: 'Sifu', modType: MOD_TYPE, requirePatchSuffix: false }

export function testPak(files: string[], gameId: number | string) {
  if (hasRootLayout(files)) return { supported: false, requiredFiles: [] }
  return testPakArchive(files, gameId, OPTIONS)
}
export function installPak(files: string[]) { return installPakArchive(files, OPTIONS) }

export default function main(context: IExtensionContext): boolean {
  context.registerGame({
    id: GAME_ID, name: 'Sifu', executable: 'Sifu.exe',
    queryPath: (queryCtx?: ExtensionQueryPathContext) => resolveMultiPlatformGamePath(
      context,
      { steamAppIds: [String(GAME_ID)], epicCatalogNamespaces: ['b7b42e2078524ab386a8b2a9856ef557'] },
      queryCtx,
    ),
    requiredFiles: ['Sifu.exe'], environment: { SteamAPPId: String(GAME_ID) },
    details: { steamAppId: GAME_ID, nexusGameDomainName: 'sifu', customOpenModsPath: MOD_PATH },
  })
  context.registerModType(MOD_TYPE, PRIORITY, gameId => String(gameId) === String(GAME_ID), () => '{gamePath}/' + MOD_PATH,
    (input: unknown) => { const files = Array.isArray(input) ? input : (input as { files?: unknown } | null)?.files; return Array.isArray(files) && testPak(files.map(String), GAME_ID).supported },
    { name: 'Sifu Pak Mod' })
  context.registerInstaller(MOD_TYPE, PRIORITY, testPak, installPak)
  context.registerModType(ROOT_MOD_TYPE, 30, gameId => String(gameId) === String(GAME_ID), () => '{gamePath}',
    (input: unknown) => { const files = Array.isArray(input) ? input : (input as { files?: unknown } | null)?.files; return Array.isArray(files) && testRoot(files.map(String), GAME_ID).supported },
    { name: 'Sifu Root Mod' })
  context.registerInstaller(ROOT_MOD_TYPE, 30, testRoot, installRoot)
  return true
}
