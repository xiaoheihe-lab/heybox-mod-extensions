import type { IExtensionContext } from 'heybox-mod-api'
import {
  resolveMultiPlatformGamePath,
  type ExtensionQueryPathContext,
} from '@heybox-mod-extensions/shared-utils/platform'
import {
  GAME_ID,
  MOD_TYPE_UE4SS,
  MOD_TYPE_UNREAL_PAK_TOOL,
  PAL_WIN64_PATH,
  UE4SS_DLL,
  UE4SS_DWMAPI,
  UE4SS_MOD_ID,
  UE4SS_RUNTIME_PATH,
  UNREAL_PAK_EXE,
  UNREAL_PAK_TOOL_MOD_ID,
  UNREAL_PAK_TOOL_PATH,
} from './constants'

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

const EPIC_CATALOG_NAMESPACES = ['a5b2e2249c8f4d059785a9adf91fc479'] as const

export async function findGamePath(
  context: IExtensionContext,
  queryCtx?: ExtensionQueryPathContext,
): Promise<string | undefined> {
  return resolveMultiPlatformGamePath(
    context,
    { steamAppIds: [GAME_ID], epicCatalogNamespaces: EPIC_CATALOG_NAMESPACES },
    queryCtx,
  )
}

function requirement(key: string, name: string, modId: string, modType: string) {
  return {
    key,
    name,
    modId,
    mod_id: modId,
    modType,
    openModDetailDialog: false,
    requirement: 'enabled',
  }
}

export function getRequirementItems() {
  return [
    requirement('palworld-ue4ss', 'UE4SS', UE4SS_MOD_ID, MOD_TYPE_UE4SS),
    requirement('palworld-unreal-pak-tool', 'UnrealPakTool', UNREAL_PAK_TOOL_MOD_ID, MOD_TYPE_UNREAL_PAK_TOOL),
  ]
}

export async function getRequirementStatus(context: IExtensionContext, gamePath?: string): Promise<RequirementStatus> {
  const resolvedGamePath = String(gamePath || await findGamePath(context) || '')
  const path = context.api.util.path
  const ue4ssDllPath = resolvedGamePath ? path.join(resolvedGamePath, UE4SS_RUNTIME_PATH, UE4SS_DLL) : ''
  const dwmapiPath = resolvedGamePath ? path.join(resolvedGamePath, PAL_WIN64_PATH, UE4SS_DWMAPI) : ''
  const unrealPakPath = resolvedGamePath ? path.join(resolvedGamePath, UNREAL_PAK_TOOL_PATH, UNREAL_PAK_EXE) : ''

  const hasUe4ss = !!resolvedGamePath && await fileExists(context, ue4ssDllPath) && await fileExists(context, dwmapiPath)
  const hasUnrealPakTool = !!resolvedGamePath && await fileExists(context, unrealPakPath)

  const requirements = []
  if (!hasUe4ss) requirements.push(getRequirementItems()[0])
  if (!hasUnrealPakTool) requirements.push(getRequirementItems()[1])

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
