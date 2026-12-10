const assert = require('node:assert/strict')
const { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } = require('node:fs')
const { createRequire } = require('node:module')
const { tmpdir } = require('node:os')
const path = require('node:path')
const { dirname, join } = path
const { before, test } = require('node:test')
const { build } = createRequire(require.resolve('../../../internal/build/package.json'))('esbuild')

const appId = 1030300
const FOMOD_TYPE = `${appId}-fomod`
const BRIDGE_TYPE = `${appId}-melon-bepinex-bridge`
const BEPINEX_RUNTIME_TYPE = `${appId}-bepinex-runtime`
const MELONLOADER_RUNTIME_TYPE = `${appId}-melonloader-runtime`
const GAME_DATA_TYPE = `${appId}-game-data`
const ASSEMBLY_TYPE = `${appId}-assembly-dll`
const MELON_MOD_TYPE = `${appId}-melonloader-mod`
const PLUGIN_TYPE = `${appId}-bepinex-plugin`
const SKIN_TYPE = `${appId}-skin`
const ASSETS_TYPE = `${appId}-assets`

let main
let defaultReg

function register(util = {}) {
  const registrations = { modTypes: new Map(), installers: new Map() }
  main({
    api: { util },
    registerGame(game) { registrations.game = game },
    registerModType(id, priority, supports, target, testFn, options) {
      registrations.modTypes.set(id, { id, priority, supports, target, test: testFn, options })
    },
    registerInstaller(id, priority, testFn, installFn) {
      registrations.installers.set(id, { id, priority, test: testFn, install: installFn })
    },
    registerExtensionAction(id, name, action) { registrations[name] = action },
  })
  return registrations
}

async function matchingInstallers(reg, files, id = appId) {
  const matched = []
  for (const [modType, installer] of reg.installers.entries()) {
    const res = await installer.test(files, id)
    if (res.supported) matched.push(modType)
  }
  return matched
}

async function checkInstall(files, expectedModType, expectedCopies, reg = defaultReg, installArgs = []) {
  const matched = await matchingInstallers(reg, files)
  assert.deepEqual(matched, [expectedModType], `expected ${expectedModType}, got [${matched.join(', ')}] for: ${files.join(', ')}`)
  const modType = reg.modTypes.get(expectedModType)
  assert.equal(modType.test(files), true)
  const result = await reg.installers.get(expectedModType).install(files, ...installArgs)
  assert.equal(result.modType, expectedModType)
  const copies = result.instructions.filter(i => i.type === 'copy')
  assert.deepEqual(
    copies.map(({ source, destination }) => [source, destination.replaceAll('\\', '/')]).sort(),
    expectedCopies.sort(),
  )
  return result
}

before(async () => {
  const result = await build({
    entryPoints: [join(__dirname, '../index.ts')],
    bundle: true,
    platform: 'node',
    format: 'esm',
    write: false,
  })
  const source = Buffer.from(result.outputFiles[0].contents).toString('base64')
  main = (await import(`data:text/javascript;base64,${source}`)).default
  defaultReg = register()
  assert.equal(defaultReg.installers.size, 10)
  assert.equal(defaultReg.modTypes.size, 10)
  assert.equal(defaultReg.installers.get(FOMOD_TYPE).priority, 200)
  for (const [id, modType] of defaultReg.modTypes.entries()) {
    assert.ok(defaultReg.installers.has(id))
    assert.equal(modType.target(), '{gamePath}')
    assert.equal(modType.supports(appId), true)
  }
})

test('Steam discovery, manual selection, localModFeatures and Bridge prerequisite check (modId 139363)', async () => {
  const steam = '/steam-library/silksong'
  const manual = '/custom/silksong'
  const files = new Set([steam, manual].map(folder => path.posix.join(folder, 'Hollow Knight Silksong.exe')))
  const dirs = new Set()
  const { game, getExtensionRequiredMods } = register({
    GameStoreHelper: { async findByAppId(id) { assert.equal(id, appId); return { gamePath: steam } } },
    path: path.posix,
    fs: {
      async stat(entry) {
        if (files.has(entry)) return { isFile: true, isDirectory: false }
        if (dirs.has(entry)) return { isFile: false, isDirectory: true }
        throw Object.assign(new Error('ENOENT'), { code: 'ENOENT' })
      },
    },
  })

  assert.equal(await game.queryPath(), steam)
  assert.equal(game.details.customOpenModsPath, 'BepInEx/plugins')
  assert.equal(game.details.nexusGameDomainName, 'hollowknightsilksong')
  assert.ok(Array.isArray(game.details.ignoreConflicts) && game.details.ignoreConflicts.includes('README.md'))
  assert.deepEqual(game.localModFeatures, [
    {
      modId: 139363,
      marked: true,
      mark: { type: 'prerequisite', label: '前置模组' },
    },
  ])

  await assert.rejects(game.setup({ path: '/invalid' }), /Hollow Knight Silksong\.exe/)
  const missing = await game.setup({ gamePath: manual })
  assert.equal(missing.installed, false)
  assert.equal(missing.code, 'EXTENSION_REQUIRED_MODS_MISSING')
  assert.equal(missing.requirement.code, 'EXTENSION_REQUIRED_MODS_MISSING')
  assert.equal(missing.requirements.length, 1)
  assert.equal(missing.requirements[0].modId, '139363')
  assert.equal(missing.requirements[0].mod_id, '139363')
  assert.equal(missing.requirements[0].modType, BRIDGE_TYPE)
  assert.equal(missing.requirements[0].requirement, 'enabled')

  // Only BepInEx files without MLLoader dir is still missing the Bridge prerequisite
  for (const file of ['winhttp.dll', 'doorstop_config.ini', 'BepInEx/core/BepInEx.dll']) {
    files.add(path.posix.join(manual, file))
  }
  assert.equal((await getExtensionRequiredMods()).installed, false)

  // Once MLLoader directory exists as well, Bridge prerequisite is satisfied
  dirs.add(path.posix.join(manual, 'MLLoader'))
  const ready = await getExtensionRequiredMods()
  assert.equal(ready.installed, true)
  assert.deepEqual(ready.requirements, [])
  assert.equal(await game.queryPath(), manual)
})

test('Bridge runtime installer handles BepInEx 5 + MLLoader + ConfigurationManager bundle (flat & wrapped)', async () => {
  const payload = [
    'MLLoader/MelonLoader/Dependencies/SupportModules/Mono.dll',
    'MLLoader/MelonLoader/Dependencies/MelonStartScreen.dll',
    'winhttp.dll',
    'doorstop_config.ini',
    '.doorstop_version',
    'changelog.txt',
    'BepInEx/config/BepInEx.cfg',
    'BepInEx/core/BepInEx.dll',
    'BepInEx/core/0Harmony.dll',
    'BepInEx/plugins/BepInEx.MelonLoader.Loader/BepInEx.MelonLoader.Loader.UnityMono.dll',
    'BepInEx/plugins/ConfigurationManager/ConfigurationManager.dll',
  ]
  const flatResult = await checkInstall(
    ['MLLoader/', 'BepInEx/', ...payload],
    BRIDGE_TYPE,
    payload.map(f => [f, f]),
  )
  const doorstop = flatResult.instructions.find(i => i.destination === 'doorstop_config.ini')
  const bepCfg = flatResult.instructions.find(i => i.destination === 'BepInEx/config/BepInEx.cfg')
  assert.equal(doorstop.verification, 'exists')
  assert.equal(bepCfg.verification, 'exists')

  const wrapped = payload.map(f => `SilksongBridge-v1/${f}`)
  await checkInstall(
    wrapped,
    BRIDGE_TYPE,
    payload.map((f, idx) => [wrapped[idx], f]),
  )
})

test('Standalone BepInEx 5 runtime and MelonLoader runtime have dedicated installers', async () => {
  const bepFiles = ['winhttp.dll', 'doorstop_config.ini', '.doorstop_version', 'BepInEx/core/BepInEx.dll', 'BepInEx/core/0Harmony.dll']
  await checkInstall(bepFiles, BEPINEX_RUNTIME_TYPE, bepFiles.map(f => [f, f]))
  const wrappedBep = bepFiles.map(f => `BepInEx_win_x64_5.4.23.5/${f}`)
  await checkInstall(wrappedBep, BEPINEX_RUNTIME_TYPE, bepFiles.map((f, i) => [wrappedBep[i], f]))

  const melonFiles = ['version.dll', 'dobby.dll', 'MelonLoader/net35/MelonLoader.dll', 'MelonLoader/net6/MelonLoader.dll']
  await checkInstall(melonFiles, MELONLOADER_RUNTIME_TYPE, melonFiles.map(f => [f, f]))
  const wrappedMelon = melonFiles.map(f => `MelonLoader.x64/${f}`)
  await checkInstall(wrappedMelon, MELONLOADER_RUNTIME_TYPE, melonFiles.map((f, i) => [wrappedMelon[i], f]))
})

test('MelonLoader mods install to MLLoader without dual copying to BepInEx', async () => {
  await checkInstall(
    ['MLLoader/Mods/CoolMelonMod.dll', 'MLLoader/UserData/CoolMelonMod.cfg', 'README.md'],
    MELON_MOD_TYPE,
    [
      ['MLLoader/Mods/CoolMelonMod.dll', 'MLLoader/Mods/CoolMelonMod.dll'],
      ['MLLoader/UserData/CoolMelonMod.cfg', 'MLLoader/UserData/CoolMelonMod.cfg'],
    ],
  )
  await checkInstall(
    ['Release/Mods/SilkCheat.dll', 'Release/UserLibs/Helper.dll', 'Release/Plugins/EarlyHook.dll', 'Release/README.md'],
    MELON_MOD_TYPE,
    [
      ['Release/Mods/SilkCheat.dll', 'MLLoader/Mods/SilkCheat.dll'],
      ['Release/UserLibs/Helper.dll', 'MLLoader/UserLibs/Helper.dll'],
      ['Release/Plugins/EarlyHook.dll', 'MLLoader/Plugins/EarlyHook.dll'],
    ],
  )
})

test('MelonLoader mods route to root Mods/ when only standalone MelonLoader is installed', async () => {
  const gameRoot = '/custom/silksong-melon'
  const files = new Set([path.posix.join(gameRoot, 'Hollow Knight Silksong.exe')])
  const dirs = new Set([path.posix.join(gameRoot, 'MelonLoader')])
  const reg = register({
    GameStoreHelper: { async findByAppId() { return { gamePath: gameRoot } } },
    path: path.posix,
    fs: {
      async stat(entry) {
        if (files.has(entry)) return { isFile: true, isDirectory: false }
        if (dirs.has(entry)) return { isFile: false, isDirectory: true }
        throw Object.assign(new Error('ENOENT'), { code: 'ENOENT' })
      },
    },
  })
  await checkInstall(
    ['Mods/StandaloneMod.dll', 'UserData/StandaloneMod.cfg'],
    MELON_MOD_TYPE,
    [
      ['Mods/StandaloneMod.dll', 'Mods/StandaloneMod.dll'],
      ['UserData/StandaloneMod.cfg', 'UserData/StandaloneMod.cfg'],
    ],
    reg,
  )
})

test('Loose DLLs inspect binary markers when sourcePathByFile is provided and never dual-copy', async t => {
  const tmp = mkdtempSync(join(tmpdir(), 'silksong-dll-inspect-'))
  t.after(() => rmSync(tmp, { recursive: true, force: true }))

  const melonDll = join(tmp, 'MelonOnly.dll')
  const melonPluginDll = join(tmp, 'MelonEarly.dll')
  const bepPatcherDll = join(tmp, 'BepPatch.dll')
  writeFileSync(melonDll, 'MZ\0...MelonLoader.MelonMod...', 'latin1')
  writeFileSync(melonPluginDll, 'MZ\0...MelonLoader.MelonPlugin...', 'latin1')
  writeFileSync(bepPatcherDll, 'MZ\0...BepInEx.Preloader.Core.Patching...', 'latin1')

  const reg = register({
    path,
    fs: {
      async readFile(filePath, enc) { return readFileSync(filePath, enc) },
    },
  })

  // MelonLoader loose DLL -> ONLY MLLoader/Mods (no copy to BepInEx/plugins)
  const melonRes = await reg.installers.get(PLUGIN_TYPE).install(
    ['MelonOnly.dll'],
    undefined,
    { sourcePathByFile: { 'MelonOnly.dll': melonDll } },
  )
  assert.equal(melonRes.modType, MELON_MOD_TYPE)
  assert.deepEqual(melonRes.instructions, [
    { type: 'copy', source: 'MelonOnly.dll', destination: 'MLLoader/Mods/MelonOnly.dll' },
  ])

  // MelonPlugin loose DLL -> ONLY MLLoader/Plugins
  const melonPlugRes = await reg.installers.get(PLUGIN_TYPE).install(
    ['MelonEarly.dll'],
    undefined,
    { sourcePathByFile: { 'MelonEarly.dll': melonPluginDll } },
  )
  assert.equal(melonPlugRes.modType, MELON_MOD_TYPE)
  assert.deepEqual(melonPlugRes.instructions, [
    { type: 'copy', source: 'MelonEarly.dll', destination: 'MLLoader/Plugins/MelonEarly.dll' },
  ])

  // Wrapped loose MelonLoader DLL under Bridge (MelonLoader 0.5.7) stays flat at MLLoader/Mods/<dll>
  const wrappedMelonRes = await reg.installers.get(PLUGIN_TYPE).install(
    ['MyMelonMod-v1.0/MelonOnly.dll', 'MyMelonMod-v1.0/README.md'],
    undefined,
    { sourcePathByFile: { 'MyMelonMod-v1.0/MelonOnly.dll': melonDll } },
  )
  assert.equal(wrappedMelonRes.modType, MELON_MOD_TYPE)
  assert.deepEqual(wrappedMelonRes.instructions, [
    { type: 'copy', source: 'MyMelonMod-v1.0/MelonOnly.dll', destination: 'MLLoader/Mods/MelonOnly.dll' },
  ])

  // Same wrapped loose MelonLoader DLL under standalone MelonLoader wraps into subfolder + manifest.json
  const standaloneRoot = '/custom/silksong-standalone-ml'
  const standaloneReg = register({
    path: path.posix,
    GameStoreHelper: { async findByAppId() { return { gamePath: standaloneRoot } } },
    fs: {
      async stat(entry) {
        if (entry === path.posix.join(standaloneRoot, 'Hollow Knight Silksong.exe')) return { isFile: true, isDirectory: false }
        if (entry === path.posix.join(standaloneRoot, 'MelonLoader')) return { isFile: false, isDirectory: true }
        throw Object.assign(new Error('ENOENT'), { code: 'ENOENT' })
      },
      async readFile(filePath, enc) { return readFileSync(filePath, enc) },
    },
  })
  const standaloneWrappedRes = await standaloneReg.installers.get(PLUGIN_TYPE).install(
    ['MyMelonMod-v1.0/MelonOnly.dll'],
    undefined,
    { sourcePathByFile: { 'MyMelonMod-v1.0/MelonOnly.dll': melonDll } },
  )
  assert.equal(standaloneWrappedRes.modType, MELON_MOD_TYPE)
  assert.deepEqual(
    standaloneWrappedRes.instructions.filter(i => i.type === 'copy'),
    [{ type: 'copy', source: 'MyMelonMod-v1.0/MelonOnly.dll', destination: 'Mods/MyMelonMod-v1.0/MelonOnly.dll' }],
  )
  assert.ok(standaloneWrappedRes.instructions.some(i => i.type === 'generatefile' && i.destination === 'Mods/MyMelonMod-v1.0/manifest.json'))

  // BepInEx Preloader patcher loose DLL -> ONLY BepInEx/patchers/<ModName>/<ModName>.dll
  const patcherRes = await reg.installers.get(PLUGIN_TYPE).install(
    ['BepPatch.dll'],
    undefined,
    { sourcePathByFile: { 'BepPatch.dll': bepPatcherDll } },
  )
  assert.equal(patcherRes.modType, PLUGIN_TYPE)
  assert.deepEqual(patcherRes.instructions, [
    { type: 'copy', source: 'BepPatch.dll', destination: 'BepInEx/patchers/BepPatch/BepPatch.dll' },
  ])
})

test('Relaxed mod types: game-data, Assembly-CSharp, Customizer skins, Unity assets, and explicit non-DLL BepInEx packs', async () => {
  // Game data root
  await checkInstall(
    ['Hollow Knight Silksong_Data/Managed/Assembly-CSharp.dll'],
    GAME_DATA_TYPE,
    [['Hollow Knight Silksong_Data/Managed/Assembly-CSharp.dll', 'Hollow Knight Silksong_Data/Managed/Assembly-CSharp.dll']],
  )
  await checkInstall(
    ['Pack/Hollow Knight Silksong_Data/StreamingAssets/audio.bank', 'Pack/BepInEx/plugins/Helper.dll', 'Pack/README.md'],
    GAME_DATA_TYPE,
    [
      ['Pack/BepInEx/plugins/Helper.dll', 'BepInEx/plugins/Helper.dll'],
      ['Pack/Hollow Knight Silksong_Data/StreamingAssets/audio.bank', 'Hollow Knight Silksong_Data/StreamingAssets/audio.bank'],
    ],
  )

  // Loose Assembly-CSharp.dll
  await checkInstall(
    ['v1.0/Assembly-CSharp.dll', 'v1.0/README.txt'],
    ASSEMBLY_TYPE,
    [['v1.0/Assembly-CSharp.dll', 'Hollow Knight Silksong_Data/Managed/Assembly-CSharp.dll']],
  )

  // Skin mods (Customizer folder & loose atlas png)
  const redHornetRes = await checkInstall(
    ['Mods/Customizer/RedHornet/Hornet_atlas0.png', 'Mods/Customizer/RedHornet/Cloak.png'],
    SKIN_TYPE,
    [
      ['Mods/Customizer/RedHornet/Cloak.png', 'Hollow Knight Silksong_Data/Mods/Customizer/RedHornet/Cloak.png'],
      ['Mods/Customizer/RedHornet/Hornet_atlas0.png', 'Hollow Knight Silksong_Data/Mods/Customizer/RedHornet/Hornet_atlas0.png'],
    ],
  )
  assert.deepEqual(
    redHornetRes.instructions.filter(i => i.type === 'generatefile'),
    [{ type: 'generatefile', destination: 'Hollow Knight Silksong_Data/Mods/Customizer/RedHornet/active.txt', data: '' }],
  )

  await checkInstall(
    ['Release/BlueHornet/Hornet_atlas0.png', 'Release/README.md'],
    SKIN_TYPE,
    [['Release/BlueHornet/Hornet_atlas0.png', 'Hollow Knight Silksong_Data/Mods/Customizer/BlueHornet/Hornet_atlas0.png']],
  )

  // Real-world 3-level Customizer + CustomizerT2D skin ("Actual Hearts"): must keep Actual Hearts/ folder and generate active.txt
  const actualHeartsFiles = [
    'Actual Hearts/Silk Heart Cln Data/atlas0.png',
    'Actual Hearts/Texture2D/sactx-0-4096x2048-BC7-Inventory-585c37fa.png',
  ]
  const actualHeartsRes = await checkInstall(
    actualHeartsFiles,
    SKIN_TYPE,
    actualHeartsFiles.map(f => [f, `Hollow Knight Silksong_Data/Mods/Customizer/${f}`]),
  )
  assert.deepEqual(
    actualHeartsRes.instructions.filter(i => i.type === 'generatefile'),
    [{ type: 'generatefile', destination: 'Hollow Knight Silksong_Data/Mods/Customizer/Actual Hearts/active.txt', data: '' }],
  )

  // Wrapped 3-level skin & Mods/<SkinName>/... (missing Customizer/) must strip outer wrapper / Mods and keep <SkinName>/
  // Also ensure stray files outside the skin folder (credits.txt, screenshots/, preview_1.png) do NOT leak into Customizer/ root
  await checkInstall(
    [
      'Release/Actual Hearts/Silk Heart Cln Data/atlas0.png',
      'Release/Actual Hearts/Texture2D/sactx-0-4096x2048-BC7-Inventory-585c37fa.png',
      'Release/README.md',
      'Release/credits.txt',
      'Release/screenshots/1.png',
      'Release/preview_1.png',
    ],
    SKIN_TYPE,
    [
      ['Release/Actual Hearts/Silk Heart Cln Data/atlas0.png', 'Hollow Knight Silksong_Data/Mods/Customizer/Actual Hearts/Silk Heart Cln Data/atlas0.png'],
      ['Release/Actual Hearts/Texture2D/sactx-0-4096x2048-BC7-Inventory-585c37fa.png', 'Hollow Knight Silksong_Data/Mods/Customizer/Actual Hearts/Texture2D/sactx-0-4096x2048-BC7-Inventory-585c37fa.png'],
    ],
  )
  await checkInstall(
    ['Mods/Actual Hearts/Silk Heart Cln Data/atlas0.png', 'Mods/Actual Hearts/Texture2D/sactx-0-4096x2048-BC7-Inventory-585c37fa.png'],
    SKIN_TYPE,
    [
      ['Mods/Actual Hearts/Silk Heart Cln Data/atlas0.png', 'Hollow Knight Silksong_Data/Mods/Customizer/Actual Hearts/Silk Heart Cln Data/atlas0.png'],
      ['Mods/Actual Hearts/Texture2D/sactx-0-4096x2048-BC7-Inventory-585c37fa.png', 'Hollow Knight Silksong_Data/Mods/Customizer/Actual Hearts/Texture2D/sactx-0-4096x2048-BC7-Inventory-585c37fa.png'],
    ],
  )

  // Skin that already includes Active.txt keeps its folder and does not emit duplicate generatefile
  const hudSkinRes = await checkInstall(
    [
      'SteelSoulHUD/Active.txt',
      'SteelSoulHUD/HUD Cln/atlas0.png',
      'SteelSoulHUD/Texture2D/sactx-0-2048x2048-BC7-HUD_evolve-3a10e012.png',
    ],
    SKIN_TYPE,
    [
      ['SteelSoulHUD/Active.txt', 'Hollow Knight Silksong_Data/Mods/Customizer/SteelSoulHUD/Active.txt'],
      ['SteelSoulHUD/HUD Cln/atlas0.png', 'Hollow Knight Silksong_Data/Mods/Customizer/SteelSoulHUD/HUD Cln/atlas0.png'],
      ['SteelSoulHUD/Texture2D/sactx-0-2048x2048-BC7-HUD_evolve-3a10e012.png', 'Hollow Knight Silksong_Data/Mods/Customizer/SteelSoulHUD/Texture2D/sactx-0-2048x2048-BC7-HUD_evolve-3a10e012.png'],
    ],
  )
  assert.deepEqual(hudSkinRes.instructions.filter(i => i.type === 'generatefile'), [])

  // Pure Texture2D skin pack without any atlas*.png
  await checkInstall(
    ['BetterIcons/Texture2D/sactx-0-2048x2048-BC7-HUD.png'],
    SKIN_TYPE,
    [['BetterIcons/Texture2D/sactx-0-2048x2048-BC7-HUD.png', 'Hollow Knight Silksong_Data/Mods/Customizer/BetterIcons/Texture2D/sactx-0-2048x2048-BC7-HUD.png']],
  )

  // Flat-root skin pack without outer skin folder gets wrapped into a dedicated subfolder under Customizer/
  await checkInstall(
    ['Active.txt', 'HUD Cln/atlas0.png', 'Texture2D/sactx-0-2048x2048-BC7-HUD.png'],
    SKIN_TYPE,
    [
      ['Active.txt', 'Hollow Knight Silksong_Data/Mods/Customizer/HUD Cln/Active.txt'],
      ['HUD Cln/atlas0.png', 'Hollow Knight Silksong_Data/Mods/Customizer/HUD Cln/HUD Cln/atlas0.png'],
      ['Texture2D/sactx-0-2048x2048-BC7-HUD.png', 'Hollow Knight Silksong_Data/Mods/Customizer/HUD Cln/Texture2D/sactx-0-2048x2048-BC7-HUD.png'],
    ],
  )

  // Unity asset replacement
  await checkInstall(
    ['ModAssets/sharedassets0.assets', 'ModAssets/sharedassets0.assets.resS', 'ModAssets/README.txt'],
    ASSETS_TYPE,
    [
      ['ModAssets/sharedassets0.assets', 'Hollow Knight Silksong_Data/sharedassets0.assets'],
      ['ModAssets/sharedassets0.assets.resS', 'Hollow Knight Silksong_Data/sharedassets0.assets.resS'],
    ],
  )

  // Explicit non-DLL BepInEx resource/localization pack (must NOT be hijacked by skin installer)
  await checkInstall(
    ['plugins/MySkin/skin.png'],
    PLUGIN_TYPE,
    [['plugins/MySkin/skin.png', 'BepInEx/plugins/MySkin/skin.png']],
  )
  await checkInstall(
    ['BepInEx/plugins/IconPack/Texture2D/icon.png'],
    PLUGIN_TYPE,
    [['BepInEx/plugins/IconPack/Texture2D/icon.png', 'BepInEx/plugins/IconPack/Texture2D/icon.png']],
  )
})

test('a loose plugin DLL is wrapped into a same-named folder under BepInEx/plugins (without dual copy)', async () => {
  const files = ['SilkTools.dll', 'manifest.json', 'README.md', 'icon.png']
  assert.deepEqual(await matchingInstallers(defaultReg, files, String(appId)), [PLUGIN_TYPE])
  assert.deepEqual(await matchingInstallers(defaultReg, files, 1), [])
  await checkInstall(files, PLUGIN_TYPE, [['SilkTools.dll', 'BepInEx/plugins/SilkTools/SilkTools.dll']])
})

test('a loose plugin may include matching symbols as in TimerMod 0.4.2', async () => {
  const files = ['icon.png', 'README.md', 'manifest.json', 'TimerMod.pdb', 'TimerMod.dll']
  await checkInstall(files, PLUGIN_TYPE, [
    ['TimerMod.dll', 'BepInEx/plugins/TimerMod/TimerMod.dll'],
    ['TimerMod.pdb', 'BepInEx/plugins/TimerMod/TimerMod.pdb'],
  ])
})

test('explicit plugin paths preserve libraries and assets through a wrapper directory', async () => {
  for (const anchor of ['BepInEx/plugins', 'plugins']) {
    const relative = ['SilkTools/SilkTools.dll', 'SilkTools/lib/Dependency.dll', 'SilkTools/assets/sprites.bundle']
    const sources = relative.map(file => `Release/${anchor}/${file}`.replaceAll('/', '\\'))
    await checkInstall([...sources, 'Release/README.md'], PLUGIN_TYPE, relative.map((file, i) => [sources[i], `BepInEx/plugins/${file}`]))
  }
})

test('a plugin folder without an explicit plugins root keeps its folder and payload', async () => {
  const payload = ['SilkTools/SilkTools.dll', 'SilkTools/Dependency.dll', 'SilkTools/assets/icons.bundle']
  await checkInstall([...payload, 'manifest.json'], PLUGIN_TYPE, payload.map(file => [file, `BepInEx/plugins/${file}`]))
})

test('FOMOD packages match exclusively 1030300-fomod and run fomod-utils end-to-end', async t => {
  const staging = mkdtempSync(join(tmpdir(), 'silksong-fomod-'))
  t.after(() => rmSync(staging, { recursive: true, force: true }))
  const configPath = join(staging, 'fomod', 'ModuleConfig.xml')
  const pluginSrc = join(staging, 'OptionA', 'BepInEx', 'plugins', 'SilkFomod.dll')
  mkdirSync(dirname(configPath), { recursive: true })
  mkdirSync(dirname(pluginSrc), { recursive: true })
  const xml = `
    <config xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
      <moduleName>Silk FOMOD</moduleName>
      <requiredInstallFiles>
        <file source="OptionA/BepInEx/plugins/SilkFomod.dll" destination="BepInEx/plugins/SilkFomod.dll" />
      </requiredInstallFiles>
    </config>
  `
  writeFileSync(configPath, xml, 'utf8')
  writeFileSync(pluginSrc, 'dummy', 'utf8')

  const files = ['fomod/ModuleConfig.xml', 'OptionA/BepInEx/plugins/SilkFomod.dll']
  assert.deepEqual(await matchingInstallers(defaultReg, files), [FOMOD_TYPE])
  assert.deepEqual(await matchingInstallers(defaultReg, ['Wrapper/fomod/ModuleConfig.xml', 'Wrapper/OptionA/Mod.dll']), [FOMOD_TYPE])

  const reg = register({
    path,
    fs: {
      async readFileAsync(filePath, enc) { return readFileSync(filePath, enc) },
      async readFile(filePath, enc) { return readFileSync(filePath, enc) },
    },
    fileParseApi: {
      async parseXmlToObject() {
        return {
          config: {
            moduleName: 'Silk FOMOD',
            requiredInstallFiles: {
              file: {
                $: {
                  source: 'OptionA/BepInEx/plugins/SilkFomod.dll',
                  destination: 'BepInEx/plugins/SilkFomod.dll',
                },
              },
            },
          },
        }
      },
    },
    fomod: {
      async resolveFileDependencies() { return {} },
      async openSession() { return { sessionId: 'test-session' } },
      async renderStep() { return { action: 'finish', selections: [] } },
      async closeSession() {},
      async saveState() {},
    },
  })
  const result = await reg.installers.get(FOMOD_TYPE).install(files, staging, {})
  assert.equal(result.modTypeId, FOMOD_TYPE)
  assert.deepEqual(
    result.instructions
      .filter(i => i.type === 'copy')
      .map(({ type, source, destination }) => ({ type, source, destination })),
    [{ type: 'copy', source: 'OptionA/BepInEx/plugins/SilkFomod.dll', destination: 'BepInEx/plugins/SilkFomod.dll' }],
  )
  assert.ok(result.instructions.some(i => i.type === 'attribute'))
})

test('invalid, incomplete and script packages remain unsupported across all installers', async () => {
  for (const files of [
    ['README.md', 'manifest.json'],
    ['Mods/MelonMod.dll', 'MelonLoader/net35/MelonLoader.dll'],
    ['plugins/Mod.dll', 'Hollow Knight Silksong_Data/StreamingAssets/game.bundle'],
    ['INSTALL.bat', 'BepInEx/core/BepInEx.dll', 'BepInEx/plugins/Mod.dll'],
    ['plugins/BepInEx/plugins/Mod.dll'],
    ['BepInEx/config/BepInEx.cfg'],
  ]) {
    assert.deepEqual(await matchingInstallers(defaultReg, files), [], files.join(', '))
  }
})

test('loose audio and dependencies stay beside their owning DLL', async () => {
  for (const [folder, payload] of [
    ['Teleport', ['Teleport.dll', 'Gamesave.wav', 'manbo.wav']],
    ['SSMP', ['BouncyCastle.Cryptography.dll', 'SSMP.deps.json', 'SSMP.dll', 'SSMP.pdb', 'SSMP.xml']],
  ]) {
    const expected = payload.map(file => [file, `BepInEx/plugins/${folder}/${file}`])
    await checkInstall([...payload, 'manifest.json'], PLUGIN_TYPE, expected)
    await checkInstall([...payload].reverse(), PLUGIN_TYPE, expected)
  }
})

test('version wrappers, optional saves and OS metadata do not change the deployed payload', async () => {
  const files = ['AnySilkBoss.dll', 'Audio/track.flac']
  const prefix = 'AnySilkBoss-v0.2.2/AnySilkBoss/'
  await checkInstall([
    ...files.map(file => prefix + file), 'AnySilkBoss-v0.2.2/user4.dat', 'AnySilkBoss-v0.2.2/说明.txt',
    '__MACOSX/._manifest.json', prefix + '.DS_Store', prefix + 'Thumbs.db', 'preview.png',
  ], PLUGIN_TYPE, files.map(file => [prefix + file, 'BepInEx/plugins/AnySilkBoss/' + file]))
  await checkInstall(['PantheonOfPharloom.dll', 'user3.dat'], PLUGIN_TYPE, [
    ['PantheonOfPharloom.dll', 'BepInEx/plugins/PantheonOfPharloom/PantheonOfPharloom.dll'],
  ])
})

test('patcher and config assets are routed independently, including a patcher-only release', async () => {
  const files = ['patchers/SilksongPrepatcher.dll', 'plugins/PrepatcherPlugin.dll', 'config/BenchScan/previews/bench.png']
  for (const prefix of ['', 'Release/BepInEx/']) {
    await checkInstall(files.map(file => prefix + file), PLUGIN_TYPE, files.map(file => [prefix + file, 'BepInEx/' + file]))
  }
  await checkInstall([files[0]], PLUGIN_TYPE, [[files[0], 'BepInEx/' + files[0]]])
})

test('flat plugins get independent language folders and explicit translations take precedence over loose mirrors', async () => {
  for (const name of ['DebugMod', 'Benchwarp']) {
    const dll = `plugins/${name}.dll`
    const lang = 'plugins/languages/en.json'
    const files = [dll, 'languages/en.json', lang, 'CHANGES.md']
    const expected = [[dll, `BepInEx/plugins/${name}/${name}.dll`], [lang, `BepInEx/plugins/${name}/languages/en.json`]]
    await checkInstall(files, PLUGIN_TYPE, expected)
    await checkInstall([...files].reverse(), PLUGIN_TYPE, expected)
  }
})

test('sibling plugin modules keep their own folders, config data and icons', async () => {
  const payload = ['MyMod/MyMod.dll', 'MyMod/icon.png', 'MyMod/config/balance.json',
    'MyMod.Tools/MyMod.Tools.dll', 'MyMod.Tools/languages/en.json']
  await checkInstall(['manifest.json', ...payload], PLUGIN_TYPE, payload.map(file => [file, 'BepInEx/plugins/' + file]))
})

test('unsafe paths and case-insensitive destination collisions cannot be installed', async () => {
  for (const entry of ['../outside.dll', 'BepInEx/plugins/../../outside.dll', 'C:\\outside.dll', '/outside.dll', 'BepInEx/plugins/CON.dll', 'BepInEx/plugins/Foo.dll:alternate', 'BepInEx/plugins/foo.DLL']) {
    const files = ['BepInEx/plugins/Foo.dll', entry]
    assert.deepEqual(await matchingInstallers(defaultReg, files), [], entry)
    await assert.rejects(async () => defaultReg.installers.get(PLUGIN_TYPE).install(files), undefined, entry)
  }
})

test('config presets respect existing player files in the selected game and surface inspection errors', async t => {
  const root = mkdtempSync(join(tmpdir(), 'silksong-presets-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const target = join(root, 'BepInEx', 'config', 'SilkTools.cfg')
  const dll = 'plugins/SilkTools.dll'
  const cfg = 'config/SilkTools.cfg'
  const files = [dll, cfg, 'config/previews/bench.png']
  const { lstat } = require('node:fs/promises')
  let denied = false
  const reg = register({
    path,
    GameStoreHelper: { async findByAppId() { return undefined } },
    fs: {
      async stat(filename) {
        if (denied && filename === target) throw Object.assign(new Error('access denied'), { code: 'EACCES' })
        const s = await lstat(filename)
        return { isFile: s.isFile(), isDirectory: s.isDirectory(), isSymbolicLink: s.isSymbolicLink() }
      },
    },
  })
  const pluginInstaller = reg.installers.get(PLUGIN_TYPE)
  await assert.rejects(pluginInstaller.install(files), /游戏目录/)
  writeFileSync(join(root, 'Hollow Knight Silksong.exe'), '')
  await reg.game.setup({ path: root })
  const initial = await pluginInstaller.install(files)
  assert.equal(initial.instructions.find(i => i.source === cfg).destination, 'BepInEx/config/SilkTools.cfg')
  mkdirSync(dirname(target), { recursive: true })
  writeFileSync(target, 'player setting')
  const update = await pluginInstaller.install(files)
  assert.deepEqual(update.instructions.map(i => i.source), [dll, 'config/previews/bench.png'])
  assert.equal(readFileSync(target, 'utf8'), 'player setting')
  denied = true
  await assert.rejects(pluginInstaller.install(files), /配置路径/)
})

test('copy instructions can be applied, updated and removed independently of other files', async t => {
  const game = mkdtempSync(join(tmpdir(), 'silksong-extension-'))
  t.after(() => rmSync(game, { recursive: true, force: true }))
  function write(relPath, contents) {
    const absolute = join(game, relPath)
    mkdirSync(dirname(absolute), { recursive: true })
    writeFileSync(absolute, contents)
  }

  const otherPlugin = 'BepInEx/plugins/OtherMod.dll'
  const playerConfig = 'BepInEx/config/SilkTools.cfg'
  write(otherPlugin, 'independent plugin')
  const payload = ['plugins/SilkTools/SilkTools.dll', 'plugins/SilkTools/assets/sprites.bundle']
  const { instructions } = await defaultReg.installers.get(PLUGIN_TYPE).install(payload)
  const expected = ['BepInEx/plugins/SilkTools/SilkTools.dll', 'BepInEx/plugins/SilkTools/assets/sprites.bundle']

  for (const version of ['1.0', '1.1']) {
    for (const { source, destination } of instructions) {
      assert.ok(payload.includes(source))
      write(destination, version)
    }
    for (const file of expected) assert.equal(readFileSync(join(game, file), 'utf8'), version)
    if (version === '1.0') write(playerConfig, 'player setting')
  }

  for (const { destination } of instructions) rmSync(join(game, destination))
  for (const file of expected) assert.equal(existsSync(join(game, file)), false)
  assert.equal(readFileSync(join(game, otherPlugin), 'utf8'), 'independent plugin')
  assert.equal(readFileSync(join(game, playerConfig), 'utf8'), 'player setting')
})
