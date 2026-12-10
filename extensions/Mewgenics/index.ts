import type { IExtensionContext } from 'heybox-mod-api'
import { naturalCompare } from './src/manifest'
import {
  DLL_TYPE_ID,
  EXECUTABLE,
  GAME_ID,
  GAME_NAME,
  HYBRID_TYPE_ID,
  LAUNCH_TOOL_ID,
  LOADER_CONFIG,
  LOADER_DLL,
  LOADER_TYPE_ID,
  MEWJECTOR_REQUIRED_MOD_ID,
  MODS_DIR,
  MULTI_MOD_ARCHIVE_ERROR,
  RESOURCE_TYPE_ID,
  createInstallers,
  getExtensionRequiredMods,
  getMewjectorStatus,
  registerMewgenics,
  sanitizeModFolderName,
  scanInstalledMods,
} from './src/adapter'

export {
  DLL_TYPE_ID,
  EXECUTABLE,
  GAME_ID,
  GAME_NAME,
  HYBRID_TYPE_ID,
  LAUNCH_TOOL_ID,
  LOADER_CONFIG,
  LOADER_DLL,
  LOADER_TYPE_ID,
  MEWJECTOR_REQUIRED_MOD_ID,
  MODS_DIR,
  MULTI_MOD_ARCHIVE_ERROR,
  RESOURCE_TYPE_ID,
  createInstallers,
  getExtensionRequiredMods,
  getMewjectorStatus,
  naturalCompare,
  registerMewgenics,
  sanitizeModFolderName,
  scanInstalledMods,
}

export default function main(context: IExtensionContext): boolean {
  return registerMewgenics(context)
}
