import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import { Readable } from 'node:stream'
import { GameContext } from 'fixture-sdk/classes/gameContext.ts'
import { ExtensionSandboxManager } from 'fixture-sdk/classes/extensionSandboxManager.ts'
import { GameVFS } from 'fixture-sdk/vfs/index.ts'
import { HashPool } from 'fixture-sdk/vfs/hash-pool.ts'
import { FileManifest } from 'fixture-sdk/vfs/file-manifest.ts'
import { fileParseApi } from 'fixture-sdk/tools/api/file-parse.ts'

function buildTes4Plugin({ flags = 0, formVersion = 44, masters = [] } = {}) {
  const parts = []
  const push = (type, payload) => {
    const hdr = Buffer.alloc(6)
    hdr.write(type, 0, 4, 'ascii')
    hdr.writeUInt16LE(payload.length, 4)
    parts.push(hdr, payload)
  }
  const hedr = Buffer.alloc(12)
  hedr.writeFloatLE(1.7, 0)
  hedr.writeUInt32LE(3, 4)
  hedr.writeUInt32LE(0x800, 8)
  push('HEDR', hedr)
  for (const m of masters) {
    push('MAST', Buffer.from(`${m}\0`, 'utf8'))
    push('DATA', Buffer.alloc(8))
  }
  const body = Buffer.concat(parts)
  const hdr = Buffer.alloc(24)
  hdr.write('TES4', 0, 4, 'ascii')
  hdr.writeUInt32LE(body.length, 4)
  hdr.writeUInt32LE(flags, 8)
  hdr.writeUInt16LE(formVersion, 20)
  return Buffer.concat([hdr, body])
}

function buildPeWithVersion(major, minor, build, revision) {
  const buf = Buffer.alloc(0x600)
  buf.write('MZ', 0, 2, 'ascii')
  const peOffset = 0x80
  buf.writeUInt32LE(peOffset, 0x3c)
  buf.write('PE\0\0', peOffset, 4, 'ascii')
  buf.writeUInt16LE(1, peOffset + 6)
  const optSize = 240
  buf.writeUInt16LE(optSize, peOffset + 20)
  const optOffset = peOffset + 24
  buf.writeUInt16LE(0x20b, optOffset)
  const rsrcRva = 0x2000
  const rsrcRaw = 0x200
  const rsrcSize = 0x200
  buf.writeUInt32LE(rsrcRva, optOffset + 112 + 16)
  buf.writeUInt32LE(rsrcSize, optOffset + 112 + 20)
  const secOffset = optOffset + optSize
  buf.write('.rsrc\0\0\0', secOffset, 8, 'ascii')
  buf.writeUInt32LE(rsrcSize, secOffset + 8)
  buf.writeUInt32LE(rsrcRva, secOffset + 12)
  buf.writeUInt32LE(rsrcSize, secOffset + 16)
  buf.writeUInt32LE(rsrcRaw, secOffset + 20)
  buf.writeUInt16LE(1, rsrcRaw + 14)
  buf.writeUInt32LE(16, rsrcRaw + 16)
  buf.writeUInt32LE((0x80000000 | 0x20) >>> 0, rsrcRaw + 20)
  buf.writeUInt16LE(1, rsrcRaw + 0x20 + 14)
  buf.writeUInt32LE(1, rsrcRaw + 0x20 + 16)
  buf.writeUInt32LE((0x80000000 | 0x40) >>> 0, rsrcRaw + 0x20 + 20)
  buf.writeUInt16LE(1, rsrcRaw + 0x40 + 14)
  buf.writeUInt32LE(1033, rsrcRaw + 0x40 + 16)
  buf.writeUInt32LE(0x60, rsrcRaw + 0x40 + 20)
  buf.writeUInt32LE(rsrcRva + 0x80, rsrcRaw + 0x60)
  buf.writeUInt32LE(0x40, rsrcRaw + 0x60 + 4)
  const verPos = rsrcRaw + 0x80
  buf.writeUInt32LE(0xfeef04bd, verPos)
  buf.writeUInt32LE(((major & 0xffff) << 16) | (minor & 0xffff), verPos + 8)
  buf.writeUInt32LE(((build & 0xffff) << 16) | (revision & 0xffff), verPos + 12)
  return buf
}

async function ingestMod(pool, manifest, modKey, name, files) {
  const tree = {}
  for (const [rel, data] of Object.entries(files)) {
    const buf = Buffer.isBuffer(data) ? data : Buffer.from(data, 'utf8')
    tree[rel] = (await pool.ingestFromStream(Readable.from([buf]))).hash
  }
  const [modId, fileId] = modKey.split('_').map(Number)
  manifest.registerRawMod(modKey, { modId, fileId, versionId: 1, metaInfo: { name } }, tree)
}

async function createHarness({ appid, adapterPath, rootDir, gamePath }) {
  const pool = new HashPool(path.join(rootDir, `pool-${appid}`))
  await pool.load()
  const manifest = new FileManifest(path.join(rootDir, `manifest-${appid}.json`))
  const vfs = new GameVFS({ appid: String(appid), gamePath })
  Object.assign(vfs, { hashPool: pool, fileManifest: manifest })

  let context
  const sandbox = new ExtensionSandboxManager({
    onRegisterGame: (_id, config) => {
      context = new GameContext(appid, config)
      context.vfs = vfs
    },
    onRegisterModType: (_id, message) => {
      const targetPathTemplate = String(message.targetPathTemplate || '{gamePath}')
      const targetPathResolved = targetPathTemplate.replaceAll('{gamePath}', '')
      context.addModType(message.typeId, {
        priority: message.priority,
        targetPathTemplate,
        targetPathResolved,
        tester: sandbox.createCallbackProxy(appid, message.testerRef),
      })
    },
    onRegisterInstaller: (_id, ...args) => context.addInstaller(...args),
    onRegisterPostInstallerAttributeExtractor: (_id, ...args) => context.addPostInstallerAttributeExtractor(...args),
    onRegisterManagedDeploymentHook: (_id, ...args) => context.addManagedDeploymentHook(...args),
    onRegisterLoadOrder: (_id, registration) => context.addLoadOrderProvider(registration),
    onRegisterFileMerge: (_id, registration) => context.addFileMerge(registration),
    onRegisterModTool: (_id, registration) => context.modTools.register(registration),
    onRegisterRequiredModTools: (_id, toolIds) => context.modTools.registerRequiredTools(toolIds),
    onRegisterExtensionAction: (_id, _game, name, callback) => context.addAction(name, callback),
    onDeployLoadOrder: (_id, provider) => context.deployLoadOrder(provider),
  }, () => ({
    util: {
      path,
      fileParseApi,
      fs: {
        readFileAsync: (file) => fs.readFile(file),
        stat: async (file) => ({ isFile: (await fs.stat(file)).isFile() }),
      },
      GameStoreHelper: { findByAppId: async () => ({ gamePath }) },
      fomod: {
        requestStep: async (payload) => ({
          action: payload.isLastStep ? 'install' : 'next',
          selectedOptionIds: payload.groups.flatMap((group) =>
            group.options
              .filter((opt) => opt.type === 'Recommended' || opt.type === 'Required')
              .map((opt) => opt.id),
          ),
        }),
        closeSession: async () => ({}),
        resolveFileDependencies: async () => ({ states: {} }),
      },
      ui: { request: async () => ({ confirmed: true, action: 'confirm', payload: {} }) },
    },
  }))

  await sandbox.loadExtension(appid, {
    code: await fs.readFile(adapterPath, 'utf8'),
    filename: adapterPath,
    dirname: path.dirname(adapterPath),
    loadSource: 'developer',
  })
  return { context, vfs, pool, manifest, sandbox }
}

async function runFallout4Scenario(repoRoot, root) {
  const docsRoot = path.join(root, 'fo4-docs')
  const localRoot = path.join(root, 'fo4-local')
  const gamePath = path.join(root, 'fo4-game')
  const oldDocs = process.env.FALLOUT4_DOCUMENTS_ROOT
  const oldLocal = process.env.FALLOUT4_LOCALAPPDATA_ROOT
  process.env.FALLOUT4_DOCUMENTS_ROOT = docsRoot
  process.env.FALLOUT4_LOCALAPPDATA_ROOT = localRoot

  await fs.mkdir(path.join(gamePath, 'Data'), { recursive: true })
  await fs.writeFile(path.join(gamePath, 'Fallout4.exe'), buildPeWithVersion(1, 10, 984, 0))
  await fs.writeFile(path.join(gamePath, 'Fallout4.ccc'), 'ccBGSFO4001.esl\r\n')
  await fs.writeFile(path.join(gamePath, 'Data', 'Fallout4.esm'), buildTes4Plugin({ flags: 0x0001, formVersion: 131 }))
  await fs.writeFile(path.join(gamePath, 'Data', 'ccBGSFO4001.esl'), buildTes4Plugin({ flags: 0x0201, formVersion: 131, masters: ['Fallout4.esm'] }))
  await fs.writeFile(path.join(gamePath, 'Data', 'DisabledMod.esp'), buildTes4Plugin({ flags: 0, formVersion: 131, masters: ['Fallout4.esm'] }))

  const { context, pool, manifest, sandbox } = await createHarness({
    appid: 377160,
    adapterPath: path.join(repoRoot, 'dist', 'Fallout4', 'index.cjs'),
    rootDir: root,
    gamePath,
  })
  try {
    await context.config.setup({ gamePath })
    const customIniPath = path.join(docsRoot, 'My Games', 'Fallout4', 'Fallout4Custom.ini')
    assert.match(await fs.readFile(customIniPath, 'utf8'), /bInvalidateOlderFiles=1/)

    // Pre-write plugins.txt with DisabledMod.esp inactive for FOMOD test later
    const pluginsTxtPath = path.join(localRoot, 'Fallout4', 'plugins.txt')
    await fs.mkdir(path.dirname(pluginsTxtPath), { recursive: true })
    await fs.writeFile(pluginsTxtPath, 'DisabledMod.esp\r\n', 'latin1')

    // 0. Before F4SE is installed: F4SE DLL plugin (both bare plugin and FOMOD) triggers EXTENSION_REQUIRED_MODS_MISSING for modId 138821
    const reqBefore = await context.callAction('getExtensionRequiredMods', [])
    assert.equal(reqBefore.installed, false)
    assert.equal(reqBefore.code, 'EXTENSION_REQUIRED_MODS_MISSING')
    assert.equal(reqBefore.requirements[0].modId, '138821')
    assert.equal(reqBefore.requirements[0].openModDetailDialog, false)

    await ingestMod(pool, manifest, '5_1', 'High FPS Physics Fix', {
      'Plugins/HighFPSPhysicsFix.dll': 'dll-bin',
      'Plugins/HighFPSPhysicsFix.ini': '[Main]\r\nEnableVSync=false\r\n',
    })
    await assert.rejects(
      () => context.enableLocalMod('5_1'),
      (err) => err?.result?.code === 'EXTENSION_REQUIRED_MODS_MISSING' && err?.result?.requirements?.[0]?.modId === '138821',
    )

    const dllFomodXml = `<?xml version="1.0" encoding="utf-8"?>
<config>
  <moduleName>F4SE DLL FOMOD</moduleName>
  <requiredInstallFiles>
    <file source="Core/F4SE/Plugins/FomodGuard.dll" destination="F4SE/Plugins/FomodGuard.dll" />
  </requiredInstallFiles>
</config>`
    await ingestMod(pool, manifest, '6_1', 'FOMOD DLL Plugin', {
      'fomod/ModuleConfig.xml': dllFomodXml,
      'Core/F4SE/Plugins/FomodGuard.dll': 'dll-bin',
    })
    await assert.rejects(
      () => context.enableLocalMod('6_1'),
      (err) => err?.result?.code === 'EXTENSION_REQUIRED_MODS_MISSING' && err?.result?.requirements?.[0]?.modId === '138821',
    )

    // 1. Install F4SE (never self-blocked); afterwards getExtensionRequiredMods reports installed & DLL mods enable cleanly
    await ingestMod(pool, manifest, '10_1', 'F4SE 0.7.2', {
      'f4se_0_7_2/f4se_loader.exe': buildPeWithVersion(0, 7, 2, 0),
      'f4se_0_7_2/f4se_1_10_984.dll': 'dll',
      'f4se_0_7_2/Data/Scripts/Actor.pex': 'pex',
      'f4se_0_7_2/src/f4se/main.cpp': 'cpp',
    })
    await context.enableLocalMod('10_1')
    assert.equal((await fs.stat(path.join(gamePath, 'f4se_loader.exe'))).isFile(), true)
    assert.equal((await fs.stat(path.join(gamePath, 'Data', 'Scripts', 'Actor.pex'))).isFile(), true)
    await assert.rejects(() => fs.stat(path.join(gamePath, 'src')))

    const reqAfter = await context.callAction('getExtensionRequiredMods', [])
    assert.equal(reqAfter.installed, true)
    assert.deepEqual(reqAfter.requirements, [])
    await context.enableLocalMod('5_1')
    assert.equal((await fs.stat(path.join(gamePath, 'Data', 'F4SE', 'Plugins', 'HighFPSPhysicsFix.dll'))).isFile(), true)
    await context.enableLocalMod('6_1')
    assert.equal((await fs.stat(path.join(gamePath, 'Data', 'F4SE', 'Plugins', 'FomodGuard.dll'))).isFile(), true)

    // 2. Install Base.esp + Patch.esp (ESL-flagged ESP depending on Base.esp) + INI tweak
    await ingestMod(pool, manifest, '20_1', 'Base Mod', {
      'BaseMod/Data/Base.esp': buildTes4Plugin({ flags: 0, formVersion: 131, masters: ['Fallout4.esm'] }),
      'BaseMod/Fallout4Custom.ini': '[General]\r\nbUseCombinedObjects=0\r\n',
    })
    await ingestMod(pool, manifest, '30_1', 'Patch Mod', {
      'Data/Patch.esp': buildTes4Plugin({ flags: 0x0200, formVersion: 131, masters: ['Fallout4.esm', 'Base.esp'] }),
    })
    await context.enableLocalMod('20_1')
    await context.enableLocalMod('30_1')

    // INI FileMerge preserved Archive Invalidation AND merged BaseMod INI
    const mergedIni = await fs.readFile(customIniPath, 'utf8')
    assert.match(mergedIni, /bUseCombinedObjects=0/)
    assert.match(mergedIni, /bInvalidateOlderFiles=1/)

    // 3. LoadOrder inspection, slot labels, toggle, validation, and topological auto-sort
    let lo = await context.getLoadOrder('bethesda-plugins')
    assert.equal(lo.providers[0].allowToggleEnabled, true)
    assert.equal(lo.providers[0].actions[0].actionName, 'sortBethesdaLoadOrder')
    assert.equal(lo.entries[0].id, 'native:fallout4.esm')
    assert.equal(lo.entries[0].indexLabel, '00')
    assert.equal(lo.entries[1].id, 'native:ccbgsfo4001.esl')
    assert.equal(lo.entries[1].indexLabel, 'FE 000')
    const baseEntry = lo.entries.find((e) => e.id === '20_1:base.esp')
    const patchEntry = lo.entries.find((e) => e.id === '30_1:patch.esp')
    assert.equal(baseEntry.indexLabel, '01')
    assert.equal(patchEntry.indexLabel, 'FE 001')

    // Reject moving Patch.esp before its enabled master Base.esp
    const badOrder = lo.entries.map((e) => e.id)
    const baseIdx = badOrder.indexOf('20_1:base.esp')
    const patchIdx = badOrder.indexOf('30_1:patch.esp')
    badOrder[baseIdx] = '30_1:patch.esp'
    badOrder[patchIdx] = '20_1:base.esp'
    await assert.rejects(() => context.setLoadOrder('bethesda-plugins', lo.revision, badOrder), /必须排在 Base\.esp 之后/)

    // Toggle Patch.esp OFF via enabledByEntryId -> post-serialize refresh sets indexLabel to '--'
    const toggled = await context.setLoadOrder(
      'bethesda-plugins',
      lo.revision,
      lo.entries.map((e) => e.id),
      { '30_1:patch.esp': false },
    )
    assert.equal(toggled.entries.find((e) => e.id === '30_1:patch.esp').enabled, false)
    assert.equal(toggled.entries.find((e) => e.id === '30_1:patch.esp').indexLabel, '--')
    const pluginsAfterToggle = await fs.readFile(pluginsTxtPath, 'latin1')
    assert.match(pluginsAfterToggle, /\*Base\.esp/)
    assert.match(pluginsAfterToggle, /\r\nPatch\.esp\r\n/)

    // Simulate external tool scrambling plugins.txt, then run sortBethesdaLoadOrder action
    await fs.writeFile(pluginsTxtPath, '*Patch.esp\r\n*Base.esp\r\nDisabledMod.esp\r\n', 'latin1')
    await context.callAction('sortBethesdaLoadOrder', [])
    const afterSort = await context.getLoadOrder('bethesda-plugins')
    assert.ok(
      afterSort.entries.findIndex((e) => e.id === '20_1:base.esp')
      < afterSort.entries.findIndex((e) => e.id === '30_1:patch.esp'),
      'Auto-sort should place Base.esp before Patch.esp',
    )

    // 4. UTF-16LE FOMOD with live Data/ Active+Inactive + gameVersion + f4seDependency
    const fomodXml = `<?xml version="1.0" encoding="utf-16"?>
<config>
  <moduleName>FO4 Live Deps FOMOD</moduleName>
  <installSteps order="Explicit">
    <installStep name="Patches">
      <optionalFileGroups order="Explicit">
        <group name="Compat" type="SelectAny">
          <plugins order="Explicit">
            <plugin name="BaseActivePatch">
              <description>Recommended when Base.esp is Active, DisabledMod.esp is Inactive, FO4 >= 1.10.984, F4SE >= 0.7.0</description>
              <files><file source="Compat/CompatPatch.esp" destination="CompatPatch.esp" /></files>
              <typeDescriptor>
                <dependencyType>
                  <defaultType name="Optional" />
                  <patterns>
                    <pattern>
                      <dependencies operator="And">
                        <fileDependency file="Base.esp" state="Active" />
                        <fileDependency file="DisabledMod.esp" state="Inactive" />
                        <gameDependency version="1.10.984" />
                        <f4seDependency version="0.7.0" />
                      </dependencies>
                      <type name="Recommended" />
                    </pattern>
                  </patterns>
                </dependencyType>
              </typeDescriptor>
            </plugin>
          </plugins>
        </group>
      </optionalFileGroups>
    </installStep>
  </installSteps>
</config>`
    const utf16Xml = Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(fomodXml, 'utf16le')])
    await ingestMod(pool, manifest, '40_1', 'FOMOD Patch', {
      'fomod/ModuleConfig.xml': utf16Xml,
      'Compat/CompatPatch.esp': buildTes4Plugin({ flags: 0, formVersion: 131, masters: ['Fallout4.esm', 'Base.esp'] }),
    })
    await context.enableLocalMod('40_1')
    assert.equal((await fs.stat(path.join(gamePath, 'Data', 'CompatPatch.esp'))).isFile(), true)

    // 5. ModTools status snapshot verifies PE version & F4SE DLL match
    const tools = await context.callAction('getExtensionTools', [])
    const f4seTool = tools.find((t) => t.id === 'f4se')
    assert.equal(f4seTool.installed, true)
    assert.equal(f4seTool.status.gameVersion, '1.10.984.0')
    assert.equal(f4seTool.status.versionMatched, true)
    assert.equal(f4seTool.status.archiveInvalidationEnabled, true)

    // 6. Direct-installed (no modType) local mod with .esp auto-syncs plugins.txt on enable & disable
    const directPluginHash = (await pool.ingestFromStream(Readable.from([
      buildTes4Plugin({ flags: 0, formVersion: 131, masters: ['Fallout4.esm'] }),
    ]))).hash
    manifest.registerRawMod('45_1', {
      modId: 45,
      fileId: 1,
      versionId: 1,
      metaInfo: { name: 'Direct Local ESP' },
      deployment: { installationMethod: 1, installPath: 'Data' },
    }, { 'DirectLocal.esp': directPluginHash })
    await context.enableLocalMod('45_1')
    assert.equal((await fs.stat(path.join(gamePath, 'Data', 'DirectLocal.esp'))).isFile(), true)
    const pluginsAfterDirectEnable = await fs.readFile(pluginsTxtPath, 'latin1')
    assert.match(pluginsAfterDirectEnable, /\*DirectLocal\.esp/)

    await context.disableMod('45_1')
    const pluginsAfterDirectDisable = await fs.readFile(pluginsTxtPath, 'latin1')
    assert.doesNotMatch(pluginsAfterDirectDisable, /DirectLocal\.esp/)
  } finally {
    await sandbox.dispose()
    if (oldDocs === undefined) delete process.env.FALLOUT4_DOCUMENTS_ROOT
    else process.env.FALLOUT4_DOCUMENTS_ROOT = oldDocs
    if (oldLocal === undefined) delete process.env.FALLOUT4_LOCALAPPDATA_ROOT
    else process.env.FALLOUT4_LOCALAPPDATA_ROOT = oldLocal
  }
}

async function runSkyrimSeScenario(repoRoot, root) {
  const docsRoot = path.join(root, 'sse-docs')
  const localRoot = path.join(root, 'sse-local')
  const gamePath = path.join(root, 'sse-game')
  const oldDocs = process.env.SKYRIMSE_DOCUMENTS_ROOT
  const oldLocal = process.env.SKYRIMSE_LOCALAPPDATA_ROOT
  process.env.SKYRIMSE_DOCUMENTS_ROOT = docsRoot
  process.env.SKYRIMSE_LOCALAPPDATA_ROOT = localRoot

  await fs.mkdir(path.join(gamePath, 'Data'), { recursive: true })
  await fs.writeFile(path.join(gamePath, 'goggame-1711230643.info'), '{}')
  await fs.writeFile(path.join(gamePath, 'SkyrimSE.exe'), buildPeWithVersion(1, 6, 1170, 0))
  await fs.writeFile(path.join(gamePath, 'skse64_loader.exe'), buildPeWithVersion(0, 2, 0, 20))
  await fs.writeFile(path.join(gamePath, 'skse64_1_5_97.dll'), 'old-dll')
  await fs.writeFile(path.join(gamePath, 'Data', 'Skyrim.esm'), buildTes4Plugin({ flags: 0x0001, formVersion: 44 }))

  const { context, pool, manifest, sandbox } = await createHarness({
    appid: 489830,
    adapterPath: path.join(repoRoot, 'dist', 'SkyrimSE', 'index.cjs'),
    rootDir: root,
    gamePath,
  })
  try {
    await context.config.setup({ gamePath })
    // GOG store override routes to Skyrim Special Edition GOG
    assert.match(await fs.readFile(path.join(docsRoot, 'My Games', 'Skyrim Special Edition GOG', 'Skyrim.ini'), 'utf8'), /bInvalidateOlderFiles=1/)

    // Install Form 43 Oldrim plugin + Engine Fixes mixed Root/ + Data/
    await ingestMod(pool, manifest, '50_1', 'Oldrim Port', {
      'Data/Oldrim.esp': buildTes4Plugin({ flags: 0, formVersion: 43, masters: ['Skyrim.esm'] }),
    })
    await ingestMod(pool, manifest, '51_1', 'Engine Fixes', {
      'Root/d3dx9_42.dll': 'proxy',
      'Data/SKSE/Plugins/EngineFixes.dll': 'skse-dll',
    })
    await context.enableLocalMod('50_1')
    await context.enableLocalMod('51_1')
    assert.equal((await fs.stat(path.join(gamePath, 'd3dx9_42.dll'))).isFile(), true)
    assert.equal((await fs.stat(path.join(gamePath, 'Data', 'SKSE', 'Plugins', 'EngineFixes.dll'))).isFile(), true)

    const lo = await context.getLoadOrder('bethesda-plugins')
    const oldEntry = lo.entries.find((e) => e.id === '50_1:oldrim.esp')
    assert.ok(oldEntry.badges.some((b) => b.label === 'Form 43'))
    assert.match(oldEntry.warning, /Form 43/)

    const tools = await context.callAction('getExtensionTools', [])
    const skseTool = tools.find((t) => t.id === 'skse64')
    assert.equal(skseTool.installed, true)
    assert.equal(skseTool.status.versionMatched, false)
    assert.ok(skseTool.status.warnings.some((w) => w.includes('1.6.1170.0') && w.includes('1.5.97')))
  } finally {
    await sandbox.dispose()
    if (oldDocs === undefined) delete process.env.SKYRIMSE_DOCUMENTS_ROOT
    else process.env.SKYRIMSE_DOCUMENTS_ROOT = oldDocs
    if (oldLocal === undefined) delete process.env.SKYRIMSE_LOCALAPPDATA_ROOT
    else process.env.SKYRIMSE_LOCALAPPDATA_ROOT = oldLocal
  }
}

export async function run(repoRoot, root) {
  await runFallout4Scenario(repoRoot, root)
  await runSkyrimSeScenario(repoRoot, root)
  console.log('REAL SDK/WORKER PASS: Fallout 4 (377160) and Skyrim SE/AE (489830) full lifecycle verified!')
}
