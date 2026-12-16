import { resolveMultiPlatformGamePath, type ExtensionQueryPathContext } from '@heybox-mod-extensions/shared-utils/platform'
import type { IExtensionContext, LocalModFeature } from 'heybox-mod-api'
import {
  BINARIES_PATH,
  GAME_ID,
  LOGIC_MODS_PATH,
  MOD_TYPE_UE4SS,
  PAK_MODS_PATH,
  UE4SS_DLL,
  UE4SS_DWMAPI,
  UE4SS_MODS_PATH,
  UE4SS_REQUIREMENT_MOD_ID,
  UE4SS_SOURCE_URL,
} from './constants'

declare const require: any

export interface RequirementStatus {
  installed: boolean
  gamePath: string
  requirements: Array<Record<string, unknown>>
}

async function fileExists(context: IExtensionContext, filePath: string): Promise<boolean> {
  try {
    const stat = await context.api.util.fs.stat(filePath)
    return Boolean(stat?.isFile)
  } catch {
    return false
  }
}

export async function findGamePath(context: IExtensionContext, queryCtx?: ExtensionQueryPathContext): Promise<string | undefined> {
  return resolveMultiPlatformGamePath(context, { steamAppIds: [GAME_ID] }, queryCtx)
}

export function getRequirementItems() {
  return [
    {
      key: 'drunken-goddess-reflux-ue4ss',
      name: 'UE4SS for Drunken Goddess Reflux',
      modId: UE4SS_REQUIREMENT_MOD_ID,
      mod_id: UE4SS_REQUIREMENT_MOD_ID,
      modType: MOD_TYPE_UE4SS,
      openModDetailDialog: false,
      requirement: 'enabled',
      sourceUrl: UE4SS_SOURCE_URL,
      url: UE4SS_SOURCE_URL,
    },
  ]
}

export function getLocalModFeatures(): LocalModFeature[] {
  return getRequirementItems()
    .filter((item) => /^[1-9]\d*$/.test(String(item.modId)))
    .map<LocalModFeature>((item) => ({
      modId: Number(item.modId),
      marked: true,
      mark: { type: 'prerequisite', label: '前置模组' },
    }))
}

export function getUe4ssPaths(context: IExtensionContext, gamePath: string) {
  const join = context.api.util.path.join
  const binaries = gamePath ? join(gamePath, ...BINARIES_PATH.split('/')) : ''
  return {
    binaries,
    dwmapi: binaries ? join(binaries, UE4SS_DWMAPI) : '',
    ue4ssDll: binaries ? join(binaries, 'ue4ss', UE4SS_DLL) : '',
  }
}

export function getSetupDirectories(context: IExtensionContext, gamePath: string): string[] {
  if (!gamePath) return []
  const join = context.api.util.path.join
  return [PAK_MODS_PATH, LOGIC_MODS_PATH, UE4SS_MODS_PATH].map(
    (relative) => join(gamePath, ...relative.split('/')),
  )
}

export async function ensureSetupDirectories(context: IExtensionContext, gamePath?: string): Promise<void> {
  let fs: any
  try {
    fs = require('fs')
  } catch {
    return
  }
  if (!fs?.promises?.mkdir) return
  for (const directory of getSetupDirectories(context, String(gamePath || ''))) {
    try {
      await fs.promises.mkdir(directory, { recursive: true })
    } catch {
      // Do not fail setup on a read-only installation; deployment reports permissions later.
    }
  }
}

export async function getRequirementStatus(
  context: IExtensionContext,
  gamePath?: string,
): Promise<RequirementStatus> {
  const resolvedGamePath = String(gamePath || await findGamePath(context) || '')
  const paths = getUe4ssPaths(context, resolvedGamePath)
  const hasUe4ss = Boolean(resolvedGamePath)
    && await fileExists(context, paths.dwmapi)
    && await fileExists(context, paths.ue4ssDll)
  const requirements = hasUe4ss ? [] : getRequirementItems()

  return {
    installed: requirements.length === 0,
    gamePath: resolvedGamePath,
    requirements,
  }
}

export async function getExtensionRequiredMods(context: IExtensionContext, gamePath?: string) {
  const status = await getRequirementStatus(context, gamePath)
  if (status.installed) return status
  return {
    ...status,
    code: 'EXTENSION_REQUIRED_MODS_MISSING',
    requirement: {
      code: 'EXTENSION_REQUIRED_MODS_MISSING',
      requirements: status.requirements,
    },
  }
}

export async function setupExtension(context: IExtensionContext, gamePath?: string) {
  const resolved = String(gamePath || await findGamePath(context) || '')
  await ensureSetupDirectories(context, resolved)
  return getExtensionRequiredMods(context, resolved)
}
