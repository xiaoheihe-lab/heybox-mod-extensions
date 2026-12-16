import type { IExtensionContext } from 'heybox-mod-api'
import {
  EXECUTABLE,
  GAME_ID,
  GAME_NAME,
  NEXUS_DOMAIN,
  PATHS,
} from './constants'
import { prepareRedmodDirectories } from './redmodDeployment'
import { createRedmodSteamPrerequisite, getRedmodStatus } from './requirements/redmod'

export { getRedmodStatus } from './requirements/redmod'

const EPIC_CATALOG_NAMESPACES = ['77f2b98e2cef40c8a7437518bfac20e7'] as const
const EPIC_APP_NAMES = ['Ginger'] as const

function getActivePlatform(context: IExtensionContext): string {
  const platform = (context as { platform?: { platform?: string } }).platform?.platform
  return typeof platform === 'string' && platform.trim() ? platform.trim().toLowerCase() : 'steam'
}

export async function findGamePath(
  context: IExtensionContext,
  queryCtx?: { platform?: string; gamePath?: string },
): Promise<string | undefined> {
  const injectedQueryPath = typeof queryCtx?.gamePath === 'string' ? queryCtx.gamePath.trim() : ''
  if (injectedQueryPath) return injectedQueryPath
  const activeCtx = (context as { platform?: { platform?: string; gamePath?: string } }).platform
  if (typeof activeCtx?.gamePath === 'string' && activeCtx.gamePath.trim()) {
    return activeCtx.gamePath.trim()
  }
  const helper = context.api?.util?.GameStoreHelper as
    | (IExtensionContext['api']['util']['GameStoreHelper'] & {
        findByStore?: (queries: Array<Record<string, unknown>>) => Promise<{ gamePath?: string } | null | undefined>
      })
    | undefined
  const preferredPlatform = String(queryCtx?.platform || activeCtx?.platform || '').trim().toLowerCase()
  if (typeof helper?.findByStore === 'function') {
    const steamQueries = [{ store: 'steam', appId: GAME_ID }]
    const epicQueries = [
      ...EPIC_CATALOG_NAMESPACES.map((catalogNamespace) => ({ store: 'epic', catalogNamespace })),
      ...EPIC_APP_NAMES.map((appName) => ({ store: 'epic', appName })),
    ]
    const ordered = preferredPlatform === 'epic' ? [...epicQueries, ...steamQueries] : [...steamQueries, ...epicQueries]
    try {
      const found = await helper.findByStore(ordered)
      if (found?.gamePath) return found.gamePath
    } catch {
      // fall back to legacy Steam lookup
    }
  }
  if (preferredPlatform === 'epic') return undefined
  return (await context.api.util.GameStoreHelper.findByAppId(GAME_ID))?.gamePath
}

async function setup(context: IExtensionContext, gamePath: string): Promise<void> {
  await prepareRedmodDirectories(gamePath)
}

export function registerCyberpunkGame(context: IExtensionContext): void {
  const activePlatform = getActivePlatform(context)
  const isSteam = activePlatform === 'steam'
  context.registerGame({
    id: GAME_ID,
    name: GAME_NAME,
    shortName: GAME_NAME,
    executable: EXECUTABLE,
    queryPath: (queryCtx?: { platform?: string; gamePath?: string }) => findGamePath(context, queryCtx),
    requiredFiles: [EXECUTABLE],
    ...(isSteam ? { steamPrerequisites: [createRedmodSteamPrerequisite(context)] } : {}),
    setup: async (discovery: any) => setup(context, String(discovery?.path || discovery?.gamePath || '')),
    environment: { SteamAPPId: String(GAME_ID) },
    details: {
      steamAppId: GAME_ID,
      nexusGameDomainName: NEXUS_DOMAIN,
      customOpenModsPath: PATHS.archive,
      supportsSymlinks: false,
      mergeMods: true,
    },
  } as Parameters<IExtensionContext['registerGame']>[0])

  context.registerExtensionAction(GAME_ID, 'getRedmodStatus', (gamePath) => getRedmodStatus(context, String(gamePath || '')))
}
