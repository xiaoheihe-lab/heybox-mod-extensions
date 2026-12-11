import type { IExtensionContext } from 'heybox-mod-api'
import { backdateVanillaArchives, ensureBethesdaArchiveInvalidation, registerBethesdaIniMergers } from './ini.js'
import { registerBethesdaInstallers } from './installers.js'
import { registerBethesdaLoadOrder } from './loadOrder.js'
import { discoverBethesdaGamePath } from './paths.js'
import { createScriptExtenderRequirementSupport } from './requirements.js'
import { registerBethesdaTools } from './tools.js'
import {
  createBethesdaModTypeIds,
  type BethesdaGameProfile,
  type BethesdaRuntime,
} from './types.js'

function buildBethesdaExternalRoots(profile: BethesdaGameProfile) {
  const roots: Array<{ id: string; label: string; root: 'myGames' | 'localAppData'; subPath: string }> = []
  const seen = new Set<string>()
  const add = (id: string, label: string, root: 'myGames' | 'localAppData', subPath?: string) => {
    const clean = String(subPath || '').trim()
    if (!clean) return
    const key = `${root}:${clean.toLowerCase()}`
    if (seen.has(key)) return
    seen.add(key)
    roots.push({ id, label, root, subPath: clean })
  }
  add('my-games', `文档 (My Games/${profile.myGamesFolder})`, 'myGames', profile.myGamesFolder)
  add('local-app-data', `配置目录 (LocalAppData/${profile.localAppDataFolder})`, 'localAppData', profile.localAppDataFolder)
  for (const [store, override] of Object.entries(profile.storeFolderOverrides || {})) {
    if (!override) continue
    add(`my-games-${store}`, `文档 (My Games/${override.myGamesFolder})`, 'myGames', override.myGamesFolder)
    add(`local-app-data-${store}`, `配置目录 (LocalAppData/${override.localAppDataFolder})`, 'localAppData', override.localAppDataFolder)
  }
  return roots
}

export function registerBethesdaGame(
  context: IExtensionContext,
  profile: BethesdaGameProfile,
): boolean {
  const runtime = context as BethesdaRuntime
  const modTypes = createBethesdaModTypeIds(profile.steamAppId)
  let cachedGamePath: string | undefined

  const resolveGamePath = async (): Promise<string | undefined> => {
    if (cachedGamePath) return cachedGamePath
    cachedGamePath = await discoverBethesdaGamePath(context, profile)
    return cachedGamePath
  }

  const scriptExtenderReq = createScriptExtenderRequirementSupport(profile, modTypes, resolveGamePath)
  const localModFeatures = scriptExtenderReq.getLocalModFeatures()

  context.registerGame({
    id: profile.steamAppId,
    name: profile.name,
    executable: () => profile.executable,
    queryPath: async () => {
      cachedGamePath = await discoverBethesdaGamePath(context, profile)
      return cachedGamePath
    },
    setup: async (discovery: { path?: string; gamePath?: string }) => {
      const gamePath = discovery?.path || discovery?.gamePath || (await resolveGamePath())
      if (gamePath) {
        cachedGamePath = gamePath
        await ensureBethesdaArchiveInvalidation(profile, gamePath).catch(() => undefined)
        await backdateVanillaArchives(profile, gamePath).catch(() => undefined)
      }
    },
    requiredFiles: [profile.executable],
    externalRoots: buildBethesdaExternalRoots(profile),
    ...(localModFeatures.length > 0 ? { localModFeatures } : null),
    environment: {
      SteamAPPId: String(profile.steamAppId),
    },
    details: {
      steamAppId: profile.steamAppId,
      nexusGameDomainName: profile.nexusGameDomainName,
      customOpenModsPath: 'Data',
    },
  } as Parameters<IExtensionContext['registerGame']>[0])

  if (scriptExtenderReq.requirementConfigured) {
    runtime.registerExtensionAction(profile.steamAppId, 'getExtensionRequiredMods', () => (
      scriptExtenderReq.getRequiredMods()
    ))
  }

  registerBethesdaIniMergers(runtime, profile, resolveGamePath)
  registerBethesdaInstallers(runtime, profile, modTypes, resolveGamePath, {
    guardInstructions: scriptExtenderReq.assertInstalledForInstructions,
  })
  const loadOrderController = registerBethesdaLoadOrder(runtime, profile, modTypes, resolveGamePath)
  registerBethesdaTools(runtime, profile, resolveGamePath, loadOrderController)

  return true
}

export * from './types.js'
export * from './files.js'
export * from './paths.js'
export * from './peVersion.js'
export * from './archiveParser.js'
export * from './pluginParser.js'
export * from './ini.js'
export * from './plugins.js'
export * from './loadOrder.js'
export * from './installers.js'
export * from './requirements.js'
export * from './tools.js'
