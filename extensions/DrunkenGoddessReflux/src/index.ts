import type { IExtensionContext } from 'heybox-mod-api'
import {
  EXECUTABLE,
  GAME_FOLDER,
  GAME_ID,
  GAME_NAME,
  GAME_SHORT_NAME,
  NEXUS_GAME_DOMAIN,
  PAK_MODS_PATH,
  STEAM_APP_ID,
} from './constants'
import { registerDrunkenGoddessRefluxModTypes } from './modTypes'
import { findGamePath, getExtensionRequiredMods, getLocalModFeatures, setupExtension } from './requirements'

function extractGamePath(input: unknown): string | undefined {
  if (typeof input === 'string') return input
  if (input && typeof input === 'object') {
    const value = input as { path?: unknown; gamePath?: unknown }
    if (typeof value.path === 'string') return value.path
    if (typeof value.gamePath === 'string') return value.gamePath
  }
  return undefined
}

async function main(context: IExtensionContext): Promise<boolean> {
  let setupPath = ''
  const resolveGamePath = async (explicitPath?: string) => (
    String(explicitPath || setupPath || await findGamePath(context) || '')
  )

  context.registerGame({
    id: GAME_ID,
    name: GAME_NAME,
    shortName: GAME_SHORT_NAME,
    executable: EXECUTABLE,
    queryPath: (queryCtx?: { platform?: string; gamePath?: string }) => findGamePath(context, queryCtx),
    requiredFiles: [EXECUTABLE, `${GAME_FOLDER}/Content/Paks`],
    setup: async (discovery?: { path?: string; gamePath?: string }) => {
      setupPath = await resolveGamePath(extractGamePath(discovery))
      return setupExtension(context, setupPath)
    },
    localModFeatures: getLocalModFeatures(),
    environment: {
      SteamAPPId: STEAM_APP_ID,
    },
    details: {
      steamAppId: GAME_ID,
      nexusGameDomainName: NEXUS_GAME_DOMAIN,
      customOpenModsPath: PAK_MODS_PATH,
      // Game ships UE5 IoStore containers (global.utoc / global.ucas); symlinks break Zen loader reads.
      supportsSymlinks: false,
      ignoreConflicts: ['UE4SS-settings.ini', 'mods.txt', 'mods.json', 'enabled.txt'],
    },
  })

  registerDrunkenGoddessRefluxModTypes(context)

  context.registerExtensionAction(GAME_ID, 'getExtensionRequiredMods', async (input?: unknown) => (
    getExtensionRequiredMods(context, await resolveGamePath(extractGamePath(input)))
  ))

  return true
}

export default main
