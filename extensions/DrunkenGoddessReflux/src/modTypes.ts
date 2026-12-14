import type { IExtensionContext, InstallerInstall, InstallerTest } from 'heybox-mod-api'
import { registerFomodInstaller } from '../../../utils/fomod-utils/src/index'
import {
  GAME_ID,
  INSTALLER_PRIORITY,
  MOD_TYPE_BINARIES,
  MOD_TYPE_COMBO,
  MOD_TYPE_CONTENT,
  MOD_TYPE_DLL,
  MOD_TYPE_FOMOD,
  MOD_TYPE_LOGIC,
  MOD_TYPE_PAK,
  MOD_TYPE_PAK_ALT,
  MOD_TYPE_PRIORITY,
  MOD_TYPE_ROOT,
  MOD_TYPE_SCRIPT,
  MOD_TYPE_UE4SS,
  MOD_TYPE_UE4SS_FOLDER,
} from './constants'
import {
  installBinaries,
  installCombo,
  installContent,
  installDll,
  installLogic,
  installPak,
  installPakAlt,
  installRoot,
  installScript,
  installUe4ss,
  installUe4ssFolderOrLua,
  normalizeFomodDestination,
  testBinaries,
  testCombo,
  testContent,
  testDll,
  testLogic,
  testPak,
  testPakAlt,
  testRoot,
  testScript,
  testUe4ss,
  testUe4ssFolderOrLua,
} from './installers'
import { applyMutableFilePolicies } from './policy'

type Tester = (files: string[], gameId: number | string) => { supported: boolean }

function isTargetGame(gameId: number | string): boolean {
  return Number(gameId) === GAME_ID
}

function filesFromLocalInfo(input: unknown): string[] {
  if (Array.isArray(input)) return input.map(String)
  const value = input as { files?: unknown } | null
  return Array.isArray(value?.files) ? value.files.map(String) : []
}

function register(
  context: IExtensionContext,
  typeId: string,
  priority: number,
  name: string,
  installerPriority: number,
  test: Tester,
  install: (...args: any[]) => any,
) {
  context.registerModType(
    typeId,
    priority,
    isTargetGame,
    () => '{gamePath}',
    (input) => test(filesFromLocalInfo(input), GAME_ID).supported,
    { name },
  )
  context.registerInstaller(typeId, installerPriority, test, async (...args: any[]) => (
    applyMutableFilePolicies(await install(...args))
  ))
}

export function registerDrunkenGoddessRefluxModTypes(context: IExtensionContext): void {
  const fomodContext = Object.create(context, {
    registerInstaller: {
      configurable: true,
      enumerable: true,
      writable: true,
      value: (id: string, priority: number, test: InstallerTest, install: InstallerInstall) => {
        context.registerInstaller(id, priority, (files, gameId) => {
          try {
            return test(files, gameId)
          } catch {
            return { supported: false }
          }
        }, install)
      },
    },
  }) as IExtensionContext

  registerFomodInstaller(fomodContext, {
    gameId: GAME_ID,
    typeId: MOD_TYPE_FOMOD,
    priority: INSTALLER_PRIORITY.fomod,
    modTypePriority: MOD_TYPE_PRIORITY.fomod,
    name: 'FOMOD Installer',
    transformInstructions: (instructions) => applyMutableFilePolicies({
      instructions: instructions.map((instruction) => (
        instruction.type === 'copy'
          ? { ...instruction, destination: normalizeFomodDestination(instruction.destination) }
          : instruction
      )),
    }).instructions,
  })

  register(
    context,
    MOD_TYPE_UE4SS,
    MOD_TYPE_PRIORITY.ue4ss,
    'UE4SS for Drunken Goddess Reflux',
    INSTALLER_PRIORITY.ue4ss,
    testUe4ss,
    (files: string[]) => installUe4ss(files),
  )
  register(
    context,
    MOD_TYPE_COMBO,
    MOD_TYPE_PRIORITY.combo,
    'UE4SS + Pak / Proxy Combo',
    INSTALLER_PRIORITY.combo,
    testCombo,
    (files: string[], stagingPath: string) => installCombo(files, stagingPath),
  )
  register(
    context,
    MOD_TYPE_LOGIC,
    MOD_TYPE_PRIORITY.logic,
    'UE4SS LogicMod',
    INSTALLER_PRIORITY.logic,
    testLogic,
    installLogic,
  )
  register(
    context,
    MOD_TYPE_SCRIPT,
    MOD_TYPE_PRIORITY.script,
    'UE4SS Script Mod',
    INSTALLER_PRIORITY.script,
    testScript,
    (files: string[], stagingPath: string) => installScript(files, stagingPath),
  )
  register(
    context,
    MOD_TYPE_DLL,
    MOD_TYPE_PRIORITY.dll,
    'UE4SS DLL Mod',
    INSTALLER_PRIORITY.dll,
    testDll,
    (files: string[], stagingPath: string) => installDll(files, stagingPath),
  )
  register(
    context,
    MOD_TYPE_UE4SS_FOLDER,
    MOD_TYPE_PRIORITY.ue4ssFolder,
    'UE4SS Mod Folder (Mods / enabled.txt / bare Lua)',
    INSTALLER_PRIORITY.ue4ssFolder,
    testUe4ssFolderOrLua,
    (files: string[], stagingPath: string) => installUe4ssFolderOrLua(files, stagingPath),
  )
  register(
    context,
    MOD_TYPE_CONTENT,
    MOD_TYPE_PRIORITY.content,
    'Project Content Folder',
    INSTALLER_PRIORITY.content,
    testContent,
    installContent,
  )
  register(
    context,
    MOD_TYPE_PAK_ALT,
    MOD_TYPE_PRIORITY.pakAlt,
    'UE5 Pak Mod (Paks folder)',
    INSTALLER_PRIORITY.pakAlt,
    testPakAlt,
    installPakAlt,
  )
  register(
    context,
    MOD_TYPE_PAK,
    MOD_TYPE_PRIORITY.pak,
    'UE5 Pak Mod',
    INSTALLER_PRIORITY.pak,
    testPak,
    (files: string[]) => installPak(files),
  )
  register(
    context,
    MOD_TYPE_BINARIES,
    MOD_TYPE_PRIORITY.binaries,
    'Binaries (Proxy DLL / ReShade / Win64 Plugins)',
    INSTALLER_PRIORITY.binaries,
    testBinaries,
    installBinaries,
  )
  register(
    context,
    MOD_TYPE_ROOT,
    MOD_TYPE_PRIORITY.root,
    'Root Game Folder Mod',
    INSTALLER_PRIORITY.root,
    testRoot,
    installRoot,
  )
}
