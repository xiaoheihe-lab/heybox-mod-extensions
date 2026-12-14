import { BINARIES_PATH, MODS_FILE, MODS_JSON_FILE, UE4SS_SETTINGS } from './constants'

export const MUTABLE_UE4SS_FILES = new Set([
  `${BINARIES_PATH}/${UE4SS_SETTINGS}`.toLowerCase(),
  `${BINARIES_PATH}/ue4ss/${UE4SS_SETTINGS}`.toLowerCase(),
  `${BINARIES_PATH}/ue4ss/Mods/${MODS_FILE}`.toLowerCase(),
  `${BINARIES_PATH}/ue4ss/Mods/${MODS_JSON_FILE}`.toLowerCase(),
])

function normalizeDestination(value: unknown): string {
  return String(value ?? '').replace(/\\/g, '/').replace(/^\.\//, '').toLowerCase()
}

export function applyMutableFilePolicies(result: any): any {
  if (!result || !Array.isArray(result.instructions)) return result
  return {
    ...result,
    instructions: result.instructions.map((instruction: any) => {
      if (!instruction || !MUTABLE_UE4SS_FILES.has(normalizeDestination(instruction.destination))) return instruction
      return { ...instruction, verification: 'exists', conflictPolicy: 'overwrite' }
    }),
  }
}
