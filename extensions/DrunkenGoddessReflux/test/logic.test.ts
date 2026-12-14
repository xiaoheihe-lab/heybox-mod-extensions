import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import main from '../src/index'
import {
  BINARIES_PATH,
  EXECUTABLE,
  GAME_FOLDER,
  GAME_ID,
  LOGIC_MODS_PATH,
  MOD_TYPE_BINARIES,
  MOD_TYPE_COMBO,
  MOD_TYPE_CONTENT,
  MOD_TYPE_DLL,
  MOD_TYPE_FOMOD,
  MOD_TYPE_LOGIC,
  MOD_TYPE_PAK,
  MOD_TYPE_PAK_ALT,
  MOD_TYPE_ROOT,
  MOD_TYPE_SCRIPT,
  MOD_TYPE_UE4SS,
  MOD_TYPE_UE4SS_FOLDER,
  PAK_MODS_PATH,
  UE4SS_MODS_PATH,
  UE4SS_REQUIREMENT_MOD_ID,
} from '../src/constants'
import {
  installBinaries,
  installCombo,
  installContent,
  installDll,
  installLogic,
  installLua,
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
  testLua,
  testPak,
  testPakAlt,
  testProxy,
  testRoot,
  testScript,
  testUe4ss,
  testUe4ssFolder,
  testUe4ssFolderOrLua,
} from '../src/installers'
import { applyMutableFilePolicies } from '../src/policy'
import {
  getExtensionRequiredMods,
  getLocalModFeatures,
  getRequirementStatus,
  setupExtension,
} from '../src/requirements'

type RegisteredInstaller = {
  id: string
  priority: number
  test: (files: string[], gameId: number | string) => { supported: boolean }
  install: (...args: any[]) => Promise<any> | any
}

function createMockContext(existingFiles: string[] = [], gamePath = 'E:/Games/PUKEY_GODDESS_SHOT_TRICK') {
  const existing = new Set(existingFiles.map((file) => path.posix.normalize(file.replace(/\\/g, '/')).toLowerCase()))
  const games: any[] = []
  const modTypes: Array<{ id: string; priority: number; target: () => string; test: (input: any) => boolean }> = []
  const installers: RegisteredInstaller[] = []
  const actions = new Map<string, (...args: any[]) => any>()

  const context: any = {
    registerGame: (spec: any) => games.push(spec),
    registerModType: (id: string, priority: number, _isSupported: any, getPath: any, test: any) => {
      modTypes.push({ id, priority, target: getPath, test })
    },
    registerInstaller: (id: string, priority: number, test: any, install: any) => {
      installers.push({ id, priority, test, install })
    },
    registerExtensionAction: (_gameId: number, name: string, handler: (...args: any[]) => any) => {
      actions.set(name, handler)
    },
    api: {
      util: {
        path: path.posix,
        GameStoreHelper: {
          findByAppId: async (appId: number) => (appId === GAME_ID ? { gamePath } : undefined),
        },
        fs: {
          stat: async (target: string) => {
            const normalized = path.posix.normalize(String(target).replace(/\\/g, '/')).toLowerCase()
            if (existing.has(normalized)) return { isFile: true, isDirectory: false }
            throw Object.assign(new Error('ENOENT'), { code: 'ENOENT' })
          },
        },
      },
    },
  }

  return { context, games, modTypes, installers, actions }
}

function selectInstaller(installers: RegisteredInstaller[], files: string[], gameId: number | string = GAME_ID) {
  return [...installers]
    .sort((a, b) => a.priority - b.priority)
    .find((entry) => entry.test(files, gameId).supported)
}

function destinations(result: { instructions: Array<Record<string, unknown>> }): string[] {
  return result.instructions
    .filter((item) => item.type === 'copy' || item.type === 'generatefile')
    .map((item) => String(item.destination))
}

async function run() {
  // 1. Game registration, priorities, and metadata
  {
    const mock = createMockContext()
    // Host extension context is frozen in production; registration must not mutate or shadow it via assignment.
    const ok = await main(Object.freeze(mock.context))
    assert.equal(ok, true)
    assert.equal(mock.games.length, 1)

    const game = mock.games[0]
    assert.equal(game.id, GAME_ID)
    assert.equal(game.executable, EXECUTABLE)
    assert.deepEqual(game.requiredFiles, [EXECUTABLE, `${GAME_FOLDER}/Content/Paks`])
    assert.equal(game.environment.SteamAPPId, '4150720')
    assert.equal(game.details.steamAppId, 4150720)
    assert.equal(game.details.nexusGameDomainName, 'drunkengoddessreflux')
    assert.equal(game.details.customOpenModsPath, PAK_MODS_PATH)
    assert.equal(game.details.supportsSymlinks, false)
    assert.deepEqual(game.localModFeatures, [
      {
        modId: 149829,
        marked: true,
        mark: { type: 'prerequisite', label: '前置模组' },
      },
    ])
    assert.equal(mock.actions.has('getExtensionRequiredMods'), true)

    const orderedIds = [...mock.installers].sort((a, b) => a.priority - b.priority).map((i) => i.id)
    assert.deepEqual(orderedIds, [
      MOD_TYPE_UE4SS,
      MOD_TYPE_COMBO,
      MOD_TYPE_LOGIC,
      MOD_TYPE_SCRIPT,
      MOD_TYPE_DLL,
      MOD_TYPE_UE4SS_FOLDER,
      MOD_TYPE_CONTENT,
      MOD_TYPE_PAK_ALT,
      MOD_TYPE_PAK,
      MOD_TYPE_BINARIES,
      MOD_TYPE_ROOT,
      MOD_TYPE_FOMOD,
    ])
  }

  // 2. UE4SS prerequisite detection: requires BOTH dwmapi.dll and ue4ss/UE4SS.dll, mod_id = 149829
  {
    assert.equal(UE4SS_REQUIREMENT_MOD_ID, '149829')
    assert.deepEqual(getLocalModFeatures(), [
      {
        modId: 149829,
        marked: true,
        mark: { type: 'prerequisite', label: '前置模组' },
      },
    ])

    const gamePath = 'E:/Games/PUKEY_GODDESS_SHOT_TRICK'
    const dwmapi = `${gamePath}/${BINARIES_PATH}/dwmapi.dll`
    const ue4ssDll = `${gamePath}/${BINARIES_PATH}/ue4ss/UE4SS.dll`

    // Missing both
    const missingBoth = await getExtensionRequiredMods(createMockContext([], gamePath).context, gamePath)
    assert.equal(missingBoth.installed, false)
    assert.equal(missingBoth.code, 'EXTENSION_REQUIRED_MODS_MISSING')
    assert.equal(missingBoth.requirements.length, 1)
    assert.equal(missingBoth.requirements[0].mod_id, '149829')
    assert.equal(missingBoth.requirements[0].modId, '149829')
    assert.equal(missingBoth.requirements[0].modType, MOD_TYPE_UE4SS)
    assert.equal(missingBoth.requirements[0].requirement, 'enabled')
    assert.equal(missingBoth.requirements[0].openModDetailDialog, false)

    // Only dwmapi.dll -> still missing
    const onlyDwmapi = await getRequirementStatus(createMockContext([dwmapi], gamePath).context, gamePath)
    assert.equal(onlyDwmapi.installed, false)

    // Only ue4ss/UE4SS.dll -> still missing
    const onlyDll = await getRequirementStatus(createMockContext([ue4ssDll], gamePath).context, gamePath)
    assert.equal(onlyDll.installed, false)

    // Both present -> installed
    const bothPresent = await getExtensionRequiredMods(createMockContext([dwmapi, ue4ssDll], gamePath).context, gamePath)
    assert.equal(bothPresent.installed, true)
    assert.deepEqual(bothPresent.requirements, [])
    assert.equal('code' in bothPresent, false)

    // setupExtension creates deployment directories on disk
    const tempGameRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'dgr-setup-'))
    try {
      const setupMock = createMockContext([], tempGameRoot)
      const status = await setupExtension(setupMock.context, tempGameRoot)
      assert.equal(status.installed, false)
      assert.equal(fs.existsSync(path.join(tempGameRoot, PAK_MODS_PATH)), true)
      assert.equal(fs.existsSync(path.join(tempGameRoot, LOGIC_MODS_PATH)), true)
      assert.equal(fs.existsSync(path.join(tempGameRoot, UE4SS_MODS_PATH)), true)
    } finally {
      fs.rmSync(tempGameRoot, { recursive: true, force: true })
    }
  }

  // Register full extension once for priority routing tests
  const host = createMockContext()
  await main(host.context)

  // 3. UE4SS runtime packages (official zip, wrapped zip, pure game-relative, mutable policies, ambiguous)
  {
    const officialUe4ss = [
      'UE4SS_v4.0.0/',
      'UE4SS_v4.0.0/dwmapi.dll',
      'UE4SS_v4.0.0/LICENSE',
      'UE4SS_v4.0.0/ue4ss/',
      'UE4SS_v4.0.0/ue4ss/UE4SS.dll',
      'UE4SS_v4.0.0/ue4ss/UE4SS-settings.ini',
      'UE4SS_v4.0.0/ue4ss/Mods/mods.txt',
      'UE4SS_v4.0.0/ue4ss/Mods/mods.json',
      'UE4SS_v4.0.0/ue4ss/Mods/BPModLoaderMod/Scripts/main.lua',
    ]
    const selected = selectInstaller(host.installers, officialUe4ss)
    assert.equal(selected?.id, MOD_TYPE_UE4SS)

    const installed = await selected!.install(officialUe4ss)
    assert.equal(installed.modType, MOD_TYPE_UE4SS)
    assert.deepEqual(destinations(installed), [
      `${BINARIES_PATH}/dwmapi.dll`,
      `${BINARIES_PATH}/LICENSE`,
      `${BINARIES_PATH}/ue4ss/UE4SS.dll`,
      `${BINARIES_PATH}/ue4ss/UE4SS-settings.ini`,
      `${BINARIES_PATH}/ue4ss/Mods/mods.txt`,
      `${BINARIES_PATH}/ue4ss/Mods/mods.json`,
      `${BINARIES_PATH}/ue4ss/Mods/BPModLoaderMod/Scripts/main.lua`,
    ])

    const settingsInstr = installed.instructions.find((i: any) => String(i.destination).endsWith('UE4SS-settings.ini'))
    const modsTxtInstr = installed.instructions.find((i: any) => String(i.destination).endsWith('mods.txt'))
    const dllInstr = installed.instructions.find((i: any) => String(i.destination).endsWith('UE4SS.dll'))
    assert.equal(settingsInstr.verification, 'exists')
    assert.equal(settingsInstr.conflictPolicy, 'overwrite')
    assert.equal(modsTxtInstr.verification, 'exists')
    assert.equal(dllInstr.verification, undefined)

    // Pure game-relative UE4SS still maps to MOD_TYPE_UE4SS
    const gameRelUe4ss = [
      `${GAME_FOLDER}/Binaries/Win64/dwmapi.dll`,
      `${GAME_FOLDER}/Binaries/Win64/ue4ss/UE4SS.dll`,
    ]
    assert.equal(selectInstaller(host.installers, gameRelUe4ss)?.id, MOD_TYPE_UE4SS)
    assert.deepEqual(destinations(installUe4ss(gameRelUe4ss)), [
      `${BINARIES_PATH}/dwmapi.dll`,
      `${BINARIES_PATH}/ue4ss/UE4SS.dll`,
    ])

    // Real UE4SS_v4.0.0.zip layout (unwrapped root dwmapi.dll + ue4ss/)
    const realUe4ssV4 = [
      'ue4ss/',
      'dwmapi.dll',
      'ue4ss/Mods/',
      'ue4ss/UE4SS_SDK_Backends/',
      'ue4ss/LICENSE',
      'ue4ss/UE4SS-settings.ini',
      'ue4ss/UE4SS.dll',
      'ue4ss/Mods/BPML_GenericFunctions/',
      'ue4ss/Mods/BPModLoaderMod/',
      'ue4ss/Mods/CheatManagerEnablerMod/',
      'ue4ss/Mods/ConsoleCommandsMod/',
      'ue4ss/Mods/ConsoleEnablerMod/',
      'ue4ss/Mods/Keybinds/',
      'ue4ss/Mods/LineTraceMod/',
      'ue4ss/Mods/SplitScreenMod/',
      'ue4ss/Mods/shared/',
      'ue4ss/Mods/mods.txt',
      'ue4ss/Mods/BPML_GenericFunctions/Scripts/',
      'ue4ss/Mods/BPML_GenericFunctions/Scripts/main.lua',
      'ue4ss/Mods/BPModLoaderMod/Scripts/',
      'ue4ss/Mods/BPModLoaderMod/load_order.txt',
      'ue4ss/Mods/BPModLoaderMod/Scripts/main.lua',
      'ue4ss/Mods/CheatManagerEnablerMod/Scripts/',
      'ue4ss/Mods/CheatManagerEnablerMod/Scripts/main.lua',
      'ue4ss/Mods/ConsoleCommandsMod/Scripts/',
      'ue4ss/Mods/ConsoleCommandsMod/Scripts/dump_object.lua',
      'ue4ss/Mods/ConsoleCommandsMod/Scripts/main.lua',
      'ue4ss/Mods/ConsoleCommandsMod/Scripts/set.lua',
      'ue4ss/Mods/ConsoleCommandsMod/Scripts/summon_unloaded_assets.lua',
      'ue4ss/Mods/ConsoleEnablerMod/Scripts/',
      'ue4ss/Mods/ConsoleEnablerMod/Scripts/main.lua',
      'ue4ss/Mods/Keybinds/Scripts/',
      'ue4ss/Mods/Keybinds/Scripts/main.lua',
      'ue4ss/Mods/LineTraceMod/Scripts/',
      'ue4ss/Mods/LineTraceMod/Scripts/main.lua',
      'ue4ss/Mods/shared/UEHelpers/',
      'ue4ss/Mods/shared/UEHelpers/UEHelpers.lua',
      'ue4ss/Mods/SplitScreenMod/Scripts/',
      'ue4ss/Mods/SplitScreenMod/Scripts/main.lua',
      'ue4ss/UE4SS_SDK_Backends/UE4SS.json',
    ]
    const v4Selected = selectInstaller(host.installers, realUe4ssV4)
    assert.equal(v4Selected?.id, MOD_TYPE_UE4SS)
    const v4Installed = await v4Selected!.install(realUe4ssV4)
    assert.equal(v4Installed.modType, MOD_TYPE_UE4SS)
    const v4Dests = destinations(v4Installed)
    assert.equal(v4Dests.length, 19)
    assert.equal(v4Dests.includes(`${BINARIES_PATH}/dwmapi.dll`), true)
    assert.equal(v4Dests.includes(`${BINARIES_PATH}/ue4ss/UE4SS.dll`), true)
    assert.equal(v4Dests.includes(`${BINARIES_PATH}/ue4ss/LICENSE`), true)
    assert.equal(v4Dests.includes(`${BINARIES_PATH}/ue4ss/UE4SS_SDK_Backends/UE4SS.json`), true)
    assert.equal(v4Dests.includes(`${BINARIES_PATH}/ue4ss/Mods/mods.txt`), true)
    assert.equal(v4Dests.includes(`${BINARIES_PATH}/ue4ss/Mods/BPModLoaderMod/load_order.txt`), true)
    assert.equal(
      v4Installed.instructions.find((i: any) => i.destination === `${BINARIES_PATH}/ue4ss/UE4SS-settings.ini`)?.verification,
      'exists',
    )
    assert.equal(
      v4Installed.instructions.find((i: any) => i.destination === `${BINARIES_PATH}/ue4ss/Mods/mods.txt`)?.verification,
      'exists',
    )

    // Ambiguous multiple UE4SS roots: tester reserves, installer throws
    const ambiguousUe4ss = [
      'A/dwmapi.dll',
      'A/ue4ss/UE4SS.dll',
      'B/dwmapi.dll',
      'B/ue4ss/UE4SS.dll',
    ]
    assert.equal(testUe4ss(ambiguousUe4ss, GAME_ID).supported, true)
    assert.throws(() => installUe4ss(ambiguousUe4ss), /Ambiguous package/)
  }

  // 4. PAK, IoStore, PakAlt, LogicMods, and integrity errors
  {
    const barePak = ['CoolMod_P.pak', 'CoolMod_P.ucas', 'CoolMod_P.utoc', 'CoolMod_P.sig']
    assert.equal(selectInstaller(host.installers, barePak)?.id, MOD_TYPE_PAK)
    const res = installPak(barePak)
    assert.deepEqual(destinations(res), [
      `${PAK_MODS_PATH}/CoolMod_P.pak`,
      `${PAK_MODS_PATH}/CoolMod_P.ucas`,
      `${PAK_MODS_PATH}/CoolMod_P.utoc`,
      `${PAK_MODS_PATH}/CoolMod_P.sig`,
    ])

    // Pure IoStore without .pak
    const ioOnly = ['Wrap/AudioSwap_P.utoc', 'Wrap/AudioSwap_P.ucas']
    assert.equal(selectInstaller(host.installers, ioOnly)?.id, MOD_TYPE_PAK)
    assert.deepEqual(destinations(installPak(ioOnly)), [
      `${PAK_MODS_PATH}/AudioSwap_P.utoc`,
      `${PAK_MODS_PATH}/AudioSwap_P.ucas`,
    ])

    // Incomplete IoStore throws
    assert.throws(() => installPak(['Broken_P.pak', 'Broken_P.utoc']), /incomplete IO Store pair/i)
    // Orphan .sig throws
    assert.throws(() => installPak(['Good_P.pak', 'Orphan_P.sig']), /signature file without/i)
    // Duplicate pak basename across variant folders throws
    assert.throws(() => installPak(['OptA/Same_P.pak', 'OptB/Same_P.pak']), /multiple archive files target/i)

    // Paks/ folder (non ~mods, non LogicMods) -> PakAlt
    const pakAlt = ['Release/Paks/CustomSub/Skin_P.pak']
    assert.equal(selectInstaller(host.installers, pakAlt)?.id, MOD_TYPE_PAK_ALT)
    assert.deepEqual(destinations(installPakAlt(pakAlt)), [
      `${GAME_FOLDER}/Content/Paks/CustomSub/Skin_P.pak`,
    ])

    // LogicMods
    const logic = ['Wrap/LogicMods/MyBlueprint.pak', 'Wrap/LogicMods/MyBlueprint.json']
    assert.equal(selectInstaller(host.installers, logic)?.id, MOD_TYPE_LOGIC)
    assert.deepEqual(destinations(installLogic(logic)), [
      `${LOGIC_MODS_PATH}/MyBlueprint.pak`,
      `${LOGIC_MODS_PATH}/MyBlueprint.json`,
    ])
  }

  // 5. UE4SS Script, DLL, Mod Folder (Mods/, ue4ss/Mods/, enabled.txt), and bare Lua
  {
    // Root Scripts/main.lua uses stagingPath fallback name
    const rootScript = ['Scripts/main.lua', 'Scripts/util.lua']
    assert.equal(selectInstaller(host.installers, rootScript)?.id, MOD_TYPE_SCRIPT)
    assert.deepEqual(destinations(installScript(rootScript, 'C:/staging/YeltsinMode.installing')), [
      `${UE4SS_MODS_PATH}/YeltsinMode/Scripts/main.lua`,
      `${UE4SS_MODS_PATH}/YeltsinMode/Scripts/util.lua`,
      `${UE4SS_MODS_PATH}/YeltsinMode/enabled.txt`,
    ])

    // Data subfolder skipped when deriving mod name
    const dataSubScript = ['ShotTrickMenu/Content/Scripts/main.lua']
    assert.deepEqual(destinations(installScript(dataSubScript)), [
      `${UE4SS_MODS_PATH}/ShotTrickMenu/Content/Scripts/main.lua`,
      `${UE4SS_MODS_PATH}/ShotTrickMenu/enabled.txt`,
    ])

    // Multi-mod archive deploys each mod to its own folder
    const multiScript = [
      'Pack/ModA/Scripts/main.lua',
      'Pack/ModA/enabled.txt',
      'Pack/ModB/Scripts/main.lua',
    ]
    assert.deepEqual(destinations(installScript(multiScript)), [
      `${UE4SS_MODS_PATH}/ModA/Scripts/main.lua`,
      `${UE4SS_MODS_PATH}/ModA/enabled.txt`,
      `${UE4SS_MODS_PATH}/ModB/Scripts/main.lua`,
      `${UE4SS_MODS_PATH}/ModB/enabled.txt`,
    ])

    // Two different paths with same mod name throw
    assert.throws(() => installScript([
      'VariantA/SameMod/Scripts/main.lua',
      'VariantB/SameMod/Scripts/main.lua',
    ]), /two UE4SS mods in this archive are named/)

    // DLL mod
    const dllMod = ['MyCppMod/dlls/main.dll']
    assert.equal(selectInstaller(host.installers, dllMod)?.id, MOD_TYPE_DLL)
    assert.deepEqual(destinations(installDll(dllMod)), [
      `${UE4SS_MODS_PATH}/MyCppMod/dlls/main.dll`,
      `${UE4SS_MODS_PATH}/MyCppMod/enabled.txt`,
    ])

    // Vortex-style Mods/<ModName>/... and ue4ss/Mods/<ModName>/...
    const modsFolder = ['Wrap/Mods/CustomRule/config.json']
    assert.equal(selectInstaller(host.installers, modsFolder)?.id, MOD_TYPE_UE4SS_FOLDER)
    assert.deepEqual(destinations(installUe4ssFolderOrLua(modsFolder)), [
      `${UE4SS_MODS_PATH}/CustomRule/config.json`,
      `${UE4SS_MODS_PATH}/CustomRule/enabled.txt`,
    ])

    const ue4ssModsFolder = ['Wrap/ue4ss/Mods/CustomRule/data/rules.json', 'Wrap/ue4ss/Mods/CustomRule/enabled.txt']
    assert.equal(selectInstaller(host.installers, ue4ssModsFolder)?.id, MOD_TYPE_UE4SS_FOLDER)
    assert.deepEqual(destinations(installUe4ssFolderOrLua(ue4ssModsFolder)), [
      `${UE4SS_MODS_PATH}/CustomRule/data/rules.json`,
      `${UE4SS_MODS_PATH}/CustomRule/enabled.txt`,
    ])

    // Bare ue4ss/Mods/mods.txt without a mod subfolder is rejected
    assert.equal(testUe4ssFolder(['ue4ss/Mods/mods.txt'], GAME_ID).supported, false)
    // Root-level enabled.txt without a mod folder is rejected
    assert.equal(testUe4ssFolder(['enabled.txt', 'data.bin'], GAME_ID).supported, false)

    // Bare Lua without Scripts/
    const bareLua = ['QuickTweak/main.lua', 'QuickTweak/lib.lua']
    assert.equal(selectInstaller(host.installers, bareLua)?.id, MOD_TYPE_UE4SS_FOLDER)
    assert.equal(testLua(bareLua, GAME_ID).supported, true)
    assert.deepEqual(destinations(installLua(bareLua)), [
      `${UE4SS_MODS_PATH}/QuickTweak/main.lua`,
      `${UE4SS_MODS_PATH}/QuickTweak/lib.lua`,
      `${UE4SS_MODS_PATH}/QuickTweak/enabled.txt`,
    ])
  }

  // 6. Proxy DLL (version.dll - aligned with Vortex extension), ReShade, Presets, and UE config exclusion
  {
    const proxyMod = ['RefluxProxy/version.dll', 'RefluxProxy/version.ini', 'RefluxProxy/plugins/patch.dll']
    assert.equal(testProxy(proxyMod, GAME_ID).supported, true)
    assert.equal(selectInstaller(host.installers, proxyMod)?.id, MOD_TYPE_BINARIES)
    assert.deepEqual(destinations(installBinaries(proxyMod)), [
      `${BINARIES_PATH}/version.dll`,
      `${BINARIES_PATH}/version.ini`,
      `${BINARIES_PATH}/plugins/patch.dll`,
    ])

    // Proxy DLL with nested ue4ss/ folder deploys once intact via Binaries (no duplication!)
    const proxyWithUe4ss = ['Wrap/version.dll', 'Wrap/ue4ss/Mods/Helper/Scripts/main.lua']
    assert.equal(selectInstaller(host.installers, proxyWithUe4ss)?.id, MOD_TYPE_BINARIES)
    assert.deepEqual(destinations(installBinaries(proxyWithUe4ss)), [
      `${BINARIES_PATH}/version.dll`,
      `${BINARIES_PATH}/ue4ss/Mods/Helper/Scripts/main.lua`,
    ])

    // ReShade + bare preset
    const reshade = ['ReShadePack/ReShade.ini', 'ReShadePack/reshade-shaders/Shaders/CRT.fx']
    assert.equal(selectInstaller(host.installers, reshade)?.id, MOD_TYPE_BINARIES)
    assert.deepEqual(destinations(installBinaries(reshade)), [
      `${BINARIES_PATH}/ReShade.ini`,
      `${BINARIES_PATH}/reshade-shaders/Shaders/CRT.fx`,
    ])

    const preset = ['MyPreset.ini']
    assert.equal(selectInstaller(host.installers, preset)?.id, MOD_TYPE_BINARIES)
    assert.deepEqual(destinations(installBinaries(preset)), [`${BINARIES_PATH}/MyPreset.ini`])

    // UE user config INIs and .sav files must NOT be accepted by Binaries
    for (const userFile of ['Engine.ini', 'Game.ini', 'GameUserSettings.ini', 'Input.ini', 'Scalability.ini', 'Save01.sav']) {
      assert.equal(selectInstaller(host.installers, [userFile]), undefined, `${userFile} should not be matched`)
    }
  }

  // 7. Combo (PAK + UE4SS, Proxy + sibling UE4SS), Content, Root, FOMOD, and path safety
  {
    const pakAndScript = [
      'Hybrid/Visual_P.pak',
      'Hybrid/Visual_P.ucas',
      'Hybrid/Visual_P.utoc',
      'Hybrid/LogicMods/MyLogic.pak',
      'Hybrid/MyMod/Scripts/main.lua',
    ]
    assert.equal(selectInstaller(host.installers, pakAndScript)?.id, MOD_TYPE_COMBO)
    assert.deepEqual(destinations(installCombo(pakAndScript)), [
      `${LOGIC_MODS_PATH}/MyLogic.pak`,
      `${PAK_MODS_PATH}/Visual_P.pak`,
      `${PAK_MODS_PATH}/Visual_P.ucas`,
      `${PAK_MODS_PATH}/Visual_P.utoc`,
      `${UE4SS_MODS_PATH}/MyMod/Scripts/main.lua`,
      `${UE4SS_MODS_PATH}/MyMod/enabled.txt`,
    ])

    // Proxy in sibling dir + UE4SS script -> Combo without duplication
    const proxyAndSiblingScript = [
      'ProxyDir/version.dll',
      'ProxyDir/version.ini',
      'MyMod/Scripts/main.lua',
    ]
    assert.equal(selectInstaller(host.installers, proxyAndSiblingScript)?.id, MOD_TYPE_COMBO)
    assert.deepEqual(destinations(installCombo(proxyAndSiblingScript)), [
      `${UE4SS_MODS_PATH}/MyMod/Scripts/main.lua`,
      `${UE4SS_MODS_PATH}/MyMod/enabled.txt`,
      `${BINARIES_PATH}/version.dll`,
      `${BINARIES_PATH}/version.ini`,
    ])

    // Project Content folder
    const contentPkg = ['Wrap/Content/Paks/~mods/A_P.pak', 'Wrap/Config/DefaultInput.ini']
    assert.equal(selectInstaller(host.installers, contentPkg)?.id, MOD_TYPE_CONTENT)
    assert.deepEqual(destinations(installContent(contentPkg)), [
      `${GAME_FOLDER}/Content/Paks/~mods/A_P.pak`,
      `${GAME_FOLDER}/Config/DefaultInput.ini`,
    ])

    // Root game-relative layout stays intact in Root (never split by Pak or Script)
    const rootPkg = [
      'Release_v1/PUKEY_GODDESS_SHOT_TRICK/Content/Paks/~mods/Full_P.pak',
      'Release_v1/PUKEY_GODDESS_SHOT_TRICK/Binaries/Win64/ue4ss/Mods/FullMod/Scripts/main.lua',
      'Release_v1/Engine/Config/Custom.ini',
    ]
    assert.equal(selectInstaller(host.installers, rootPkg)?.id, MOD_TYPE_ROOT)
    assert.deepEqual(destinations(installRoot(rootPkg)), [
      `${GAME_FOLDER}/Content/Paks/~mods/Full_P.pak`,
      `${UE4SS_MODS_PATH}/FullMod/Scripts/main.lua`,
      'Engine/Config/Custom.ini',
    ])

    // Root applies mutable file policies through registered installer
    const rootUe4ssSettings = [
      `${GAME_FOLDER}/Binaries/Win64/ue4ss/UE4SS-settings.ini`,
      `${GAME_FOLDER}/Content/Paks/~mods/Extra_P.pak`,
    ]
    const rootInstalled = await selectInstaller(host.installers, rootUe4ssSettings)!.install(rootUe4ssSettings)
    const rootSettings = rootInstalled.instructions.find((i: any) => String(i.destination).endsWith('UE4SS-settings.ini'))
    assert.equal(rootSettings.verification, 'exists')
    assert.equal(rootSettings.conflictPolicy, 'overwrite')

    // FOMOD excluded by all non-FOMOD testers and matched by FOMOD installer
    const fomodFiles = ['fomod/ModuleConfig.xml', 'OptionA/Mod_P.pak', 'OptionB/MyMod/Scripts/main.lua']
    for (const installer of host.installers) {
      if (installer.id === MOD_TYPE_FOMOD) {
        assert.equal(installer.test(fomodFiles, GAME_ID).supported, true)
      } else {
        assert.equal(installer.test(fomodFiles, GAME_ID).supported, false, `${installer.id} must reject FOMOD`)
      }
    }

    assert.equal(normalizeFomodDestination('PUKEY_GODDESS_SHOT_TRICK/Content/Paks/~mods/a.pak'), `${PAK_MODS_PATH}/a.pak`)
    assert.equal(normalizeFomodDestination('Content/Paks/~mods/a.pak'), `${PAK_MODS_PATH}/a.pak`)
    assert.equal(normalizeFomodDestination('~mods/a.pak'), `${PAK_MODS_PATH}/a.pak`)
    assert.equal(normalizeFomodDestination('LogicMods/b.pak'), `${LOGIC_MODS_PATH}/b.pak`)
    assert.equal(normalizeFomodDestination('Paks/Sub/c.pak'), `${GAME_FOLDER}/Content/Paks/Sub/c.pak`)
    assert.equal(normalizeFomodDestination('ue4ss/Mods/M/Scripts/main.lua'), `${UE4SS_MODS_PATH}/M/Scripts/main.lua`)
    assert.equal(normalizeFomodDestination('Bare_P.pak'), `${PAK_MODS_PATH}/Bare_P.pak`)

    // Wrong game ID rejected everywhere
    for (const installer of host.installers) {
      assert.equal(installer.test(['Mod_P.pak'], 999999).supported, false)
    }

    // Unsafe traversal paths ignored
    assert.equal(selectInstaller(host.installers, ['../evil.pak', 'C:/evil.dll']), undefined)

    // Policy helper leaves non-mutable instructions untouched
    const policyCheck = applyMutableFilePolicies({
      instructions: [
        { type: 'copy', source: 'a', destination: `${BINARIES_PATH}/ue4ss/UE4SS-settings.ini` },
        { type: 'copy', source: 'b', destination: `${BINARIES_PATH}/version.dll` },
      ],
    })
    assert.equal(policyCheck.instructions[0].verification, 'exists')
    assert.equal(policyCheck.instructions[1].verification, undefined)
  }

  console.log('All DrunkenGoddessReflux tests passed!')
}

run().catch((error) => {
  console.error(error)
  process.exit(1)
})
