import path from 'node:path'
import type { LocalModFeature } from 'heybox-mod-api'
import { isRegularFile, normalizeSlash } from './files.js'
import type { BethesdaGameProfile, BethesdaModTypeIds } from './types.js'

export const BETHESDA_REQUIRED_MODS_CODE = 'EXTENSION_REQUIRED_MODS_MISSING'

type InstructionLike = { type?: string; destination?: string }

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/**
 * Returns true when an installer's deployment plan writes at least one xSE DLL plugin
 * (`Data/<F4SE|SKSE>/Plugins/*.dll`). Pure textures, meshes, and regular .esp/.esl mods return false.
 */
export function needsScriptExtender(
  instructions: readonly InstructionLike[],
  profile: BethesdaGameProfile,
): boolean {
  const xseDir = escapeRegExp(profile.scriptExtender.dataFolder)
  const dllPattern = new RegExp(`(?:^|/)data/${xseDir}/plugins/.+\\.dll$`, 'i')
  return instructions.some((inst) => {
    if (inst?.type !== 'copy' && inst?.type !== 'generatefile') return false
    const dest = normalizeSlash(String(inst.destination || ''))
    return dllPattern.test(dest)
  })
}

export interface BethesdaScriptExtenderRequirementItem {
  key: string
  name: string
  modId: string
  mod_id: string
  modType: string
  openModDetailDialog: boolean
  requirement: 'enabled'
}

export interface BethesdaScriptExtenderRequirementStatus {
  installed: boolean
  gamePath: string
  loaderPath: string
  requirementConfigured: boolean
  requirements: BethesdaScriptExtenderRequirementItem[]
}

export function createScriptExtenderRequirementSupport(
  profile: BethesdaGameProfile,
  modTypes: BethesdaModTypeIds,
  resolveGamePath: () => Promise<string | undefined>,
) {
  const rawModId = String(profile.scriptExtender.requirementModId || '').trim()
  const requirementConfigured = /^[1-9]\d*$/.test(rawModId) && Number.isSafeInteger(Number(rawModId))

  const getRequirementItems = (): BethesdaScriptExtenderRequirementItem[] => (
    requirementConfigured
      ? [{
          key: profile.scriptExtender.id,
          name: profile.scriptExtender.name,
          modId: rawModId,
          mod_id: rawModId,
          modType: modTypes.scriptExtender,
          openModDetailDialog: profile.scriptExtender.openModDetailDialog === true,
          requirement: 'enabled',
        }]
      : []
  )

  const getStatus = async (gamePath?: string): Promise<BethesdaScriptExtenderRequirementStatus> => {
    const resolvedGamePath = String(gamePath || (await resolveGamePath()) || '')
    const loaderPath = resolvedGamePath
      ? path.join(resolvedGamePath, profile.scriptExtender.loaderExe)
      : ''
    const installed = Boolean(loaderPath) && await isRegularFile(loaderPath)
    return {
      installed,
      gamePath: resolvedGamePath,
      loaderPath,
      requirementConfigured,
      requirements: installed ? [] : getRequirementItems(),
    }
  }

  const getRequiredMods = async (gamePath?: string) => {
    const status = await getStatus(gamePath)
    if (status.installed || !requirementConfigured) return status
    return {
      ...status,
      code: BETHESDA_REQUIRED_MODS_CODE,
      requirement: {
        code: BETHESDA_REQUIRED_MODS_CODE,
        gameId: profile.steamAppId,
        gamePath: status.gamePath,
        requirements: status.requirements,
      },
    }
  }

  const assertInstalledForInstructions = async (instructions: readonly InstructionLike[]): Promise<void> => {
    if (!requirementConfigured || !needsScriptExtender(instructions, profile)) return
    const status = await getStatus()
    if (status.installed) return
    throw Object.assign(
      new Error(`请先安装并启用 ${profile.scriptExtender.name}，再启用包含 ${profile.scriptExtender.shortName} DLL 插件的 Mod。`),
      {
        code: BETHESDA_REQUIRED_MODS_CODE,
        result: {
          code: BETHESDA_REQUIRED_MODS_CODE,
          gameId: profile.steamAppId,
          gamePath: status.gamePath,
          requirements: status.requirements,
        },
      },
    )
  }

  const getLocalModFeatures = (): LocalModFeature[] => (
    getRequirementItems().map((item) => ({
      modId: Number(item.modId),
      marked: true,
      mark: { type: 'prerequisite', label: '前置框架' },
    }))
  )

  return {
    requirementConfigured,
    getRequirementItems,
    getStatus,
    getRequiredMods,
    assertInstalledForInstructions,
    getLocalModFeatures,
  }
}
