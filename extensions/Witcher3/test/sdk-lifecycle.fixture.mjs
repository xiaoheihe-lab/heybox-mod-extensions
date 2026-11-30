import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { Readable } from 'node:stream'
import { GameContext } from 'fixture-sdk/classes/gameContext.ts'
import { ExtensionSandboxManager } from 'fixture-sdk/classes/extensionSandboxManager.ts'
import { GameVFS } from 'fixture-sdk/vfs/index.ts'
import { HashPool } from 'fixture-sdk/vfs/hash-pool.ts'
import { FileManifest } from 'fixture-sdk/vfs/file-manifest.ts'
import { fileParseApi } from 'fixture-sdk/tools/api/file-parse.ts'

async function buildZipArchive(rootDir, name, files) {
  const stageDir = path.join(rootDir, `stage-${name}`)
  for (const [rel, content] of Object.entries(files)) {
    const abs = path.join(stageDir, ...rel.split('/'))
    await fs.mkdir(path.dirname(abs), { recursive: true })
    await fs.writeFile(abs, content, 'utf8')
  }
  const zipPath = path.join(rootDir, `${name}.zip`)
  if (process.platform === 'win32') {
    execFileSync('powershell.exe', [
      '-NoProfile',
      '-Command',
      `Add-Type -AssemblyName System.IO.Compression.FileSystem; [System.IO.Compression.ZipFile]::CreateFromDirectory('${stageDir.replace(/'/g, "''")}', '${zipPath.replace(/'/g, "''")}')`,
    ])
  } else {
    execFileSync('python3', [
      '-c',
      `import os, sys, zipfile
src, dst = sys.argv[1], sys.argv[2]
with zipfile.ZipFile(dst, 'w') as zf:
  for r, _, fs_list in os.walk(src):
    for f in fs_list:
      full = os.path.join(r, f)
      zf.write(full, os.path.relpath(full, src))`,
      stageDir,
      zipPath,
    ])
  }
  return zipPath
}

export async function run(adapterPath, root) {
  const oldDocuments = process.env.WITCHER3_DOCUMENTS_ROOT
  process.env.WITCHER3_DOCUMENTS_ROOT = path.join(root, 'documents')
  const gamePath = path.join(root, 'game')
  const docs = path.join(process.env.WITCHER3_DOCUMENTS_ROOT, 'The Witcher 3')
  const write = async (file, data) => { await fs.mkdir(path.dirname(file), { recursive: true }); await fs.writeFile(file, data) }
  const xmlPath = 'bin/config/r4game/user_config_matrix/pc/input.xml'
  const native = '<UserConfig><Group id="Controls"><VisibleVars><Var id="Shared" value="base"/><Var id="Native" value="keep"/></VisibleVars></Group></UserConfig>'
  await write(path.join(gamePath, xmlPath), Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(native, 'utf16le')]))
  await write(path.join(docs, 'input.settings'), '; player settings\n[Controls]\nPlayer=original\nValue=base\n')
  const pool = new HashPool(path.join(root, 'pool')); await pool.load()
  const manifest = new FileManifest(path.join(root, 'manifest.json'))
  const vfs = new GameVFS({ appid: '292030', gamePath })
  Object.assign(vfs, { hashPool: pool, fileManifest: manifest })
  let context, mergerTool
  let uiRequestCount = 0
  const sandbox = new ExtensionSandboxManager({
    onRegisterGame: (_id, config) => { context = new GameContext(292030, config); context.vfs = vfs },
    onRegisterModType: (_id, message) => context.addModType(message.typeId, {
      priority: message.priority, targetPathResolved: gamePath, targetPathTemplate: '{gamePath}',
      tester: sandbox.createCallbackProxy(292030, message.testerRef),
    }),
    onRegisterInstaller: (_id, ...args) => context.addInstaller(...args),
    onRegisterPostInstallerAttributeExtractor: (_id, ...args) => context.addPostInstallerAttributeExtractor(...args),
    onRegisterManagedDeploymentHook: (_id, ...args) => context.addManagedDeploymentHook(...args),
    onRegisterLoadOrder: (_id, registration) => context.addLoadOrderProvider(registration),
    onRegisterFileMerge: (_id, registration) => context.addFileMerge(registration),
    onRegisterModTool: (_id, registration) => { mergerTool = registration; context.modTools.register(registration) },
    onRegisterRequiredModTools: (_id, toolIds) => { context.modTools.registerRequiredTools(toolIds) },
    onRegisterExtensionAction: (_id, _game, name, callback) => context.addAction(name, callback),
    onDeployLoadOrder: (_id, provider) => context.deployLoadOrder(provider),
  }, () => ({ util: {
    path, fileParseApi,
    fs: { stat: async file => ({ isFile: (await fs.stat(file)).isFile() }) },
    GameStoreHelper: { findByAppId: async () => ({ gamePath }) },
    ui: { request: async () => { uiRequestCount += 1; return { confirmed: true } } },
  } }))
  try {
    await sandbox.loadExtension(292030, { code: await fs.readFile(adapterPath, 'utf8'), filename: adapterPath, dirname: path.dirname(adapterPath), loadSource: 'developer' })
    await context.config.setup({ gamePath })
    const toolRoot = path.join(gamePath, 'WitcherScriptMerger')
    const toolArchive = await buildZipArchive(root, 'script-merger', {
      'WitcherScriptMerger.exe': 'fixture, never executed',
      'WitcherScriptMerger.exe.config': '<configuration><appSettings><add key="Custom" value="keep"/></appSettings></configuration>',
      'WitcherScriptMerger.dll.config': '<configuration><appSettings><add key="CustomDll" value="keep"/></appSettings></configuration>',
      // 0.7.0 bundles wcc_lite private config XMLs; external tool direct install bypasses VFS completely.
      'Tools/wcc_lite/bin/config/r4game/user_config_matrix/pc/audio.xml': '<UserConfig><Group id="Audio"/></UserConfig>',
      'MergeInventory.xml': '<MergeInventory/>',
    })
    for (const [key, name] of [['1_1', 'A'], ['2_2', 'B']]) {
      const contents = {
        [`Mods/mod${name}/content/scripts/${name}.ws`]: 'function override() {}',
        [xmlPath]: `<UserConfig><Group id="Controls"><VisibleVars><Var id="Shared" value="${name}"/><Var id="Added${name}" value="1"/></VisibleVars></Group></UserConfig>`,
        'input.settings.part.txt': `[Controls]\nValue=${name}\nAdded${name}=1\n`,
        'menus/extra/input.settings.part.txt': `[Extra]\nAdditional${name}=yes\n`,
      }
      const tree = {}
      for (const [file, data] of Object.entries(contents)) tree[file] = (await pool.ingestFromStream(Readable.from([data]))).hash
      manifest.registerRawMod(key, { modId: Number(key[0]), fileId: 1, versionId: 1, metaInfo: { name: `Fixture ${name}` } }, tree)
    }
    // Enabling an override script mod before Script Merger is installed must raise the prerequisite error with modId 135732 and kind=tool.
    await assert.rejects(() => context.enableLocalMod('1_1'), error => error?.result?.code === 'EXTENSION_REQUIRED_MODS_MISSING' && error?.result?.requirements?.[0]?.modId === '135732' && error?.result?.requirements?.[0]?.kind === 'tool')
    const toolsBefore = await context.callAction('getExtensionTools', [])
    assert.equal(toolsBefore[0].id, 'witcher3-script-merger')
    assert.equal(toolsBefore[0].installed, false)
    assert.equal(toolsBefore[0].required, true)
    assert.equal(toolsBefore[0].hasPackage, true)
    assert.equal(toolsBefore[0].sourceKind, 'heybox')
    const matchedTool = context.modTools.findByHeyboxPackage(135732)
    assert.equal(matchedTool?.id, 'witcher3-script-merger')
    await context.modTools.installFromArchive(matchedTool, gamePath, toolArchive, { gamePath, mods: vfs.createLoadOrderInventory() })
    assert.equal(vfs.getRegisteredModEntry('135732_3'), null, 'External tool must never be written into registeredMods')
    assert.equal(uiRequestCount, 0, 'Script Merger wcc_lite XMLs must never trigger game menu XML confirmation dialogs')
    assert.equal((await fs.stat(path.join(toolRoot, 'Tools/wcc_lite/bin/config/r4game/user_config_matrix/pc/audio.xml'))).isFile(), true)
    await assert.rejects(() => fs.stat(path.join(toolRoot, 'MergeInventory.xml')), 'Packaged empty MergeInventory.xml should be excluded on fresh install')
    const config = await fileParseApi.parseXmlToObject(await fs.readFile(path.join(toolRoot, 'WitcherScriptMerger.exe.config'), 'utf8'))
    assert.equal(config.configuration.appSettings[0].add.find(item => item.$.key === 'GameDirectory').$.value, gamePath)
    assert.equal(config.configuration.appSettings[0].add.find(item => item.$.key === 'Custom').$.value, 'keep')
    const dllConfig = await fileParseApi.parseXmlToObject(await fs.readFile(path.join(toolRoot, 'WitcherScriptMerger.dll.config'), 'utf8'))
    assert.equal(dllConfig.configuration.appSettings[0].add.find(item => item.$.key === 'GameDirectory').$.value, gamePath)
    assert.equal(dllConfig.configuration.appSettings[0].add.find(item => item.$.key === 'CustomDll').$.value, 'keep')
    await context.enableLocalMod('1_1')
    await context.enableLocalMod('2_2')
    const variable = async id => {
      const bytes = await fs.readFile(path.join(gamePath, xmlPath))
      const text = bytes[0] === 0xff && bytes[1] === 0xfe ? bytes.subarray(2).toString('utf16le') : bytes.toString('utf8')
      const data = await fileParseApi.parseXmlToObject(text)
      return data.UserConfig.Group[0].VisibleVars[0].Var.find(value => value.$.id === id)?.$.value
    }
    assert.equal(await variable('Native'), 'keep')
    assert.equal(await variable('Shared'), 'A')
    assert.equal(await variable('AddedB'), '1')
    assert.equal((await fs.readdir(path.join(gamePath, 'Mods/modA'))).includes('input.settings.part.txt'), false)
    assert.match(await fs.readFile(path.join(docs, 'input.settings'), 'utf8'), /Value=A/)
    assert.match(await fs.readFile(path.join(docs, 'input.settings'), 'utf8'), /AdditionalA=yes/)
    assert.match(await fs.readFile(path.join(docs, 'input.settings'), 'utf8'), /AdditionalB=yes/)
    await fs.mkdir(path.join(gamePath, 'Mods/mod0000_MergedFiles'), { recursive: true })
    let order = await context.getLoadOrder('witcher3-mods')
    assert.equal(order.entries[0].external, true)
    assert.equal(order.entries[0].locked, true)
    await context.setLoadOrder('witcher3-mods', order.revision, [order.entries[0].id, ...order.entries.slice(1).map(entry => entry.id).reverse()])
    assert.equal(await variable('Shared'), 'B')
    const settings = path.join(docs, 'input.settings')
    await write(settings, (await fs.readFile(settings, 'utf8')).replace('Player=original', 'Player=changed-in-game'))
    await context.disableMod('1_1')
    assert.equal(await variable('Shared'), 'B')
    assert.equal(await variable('AddedA'), undefined)
    assert.match(await fs.readFile(settings, 'utf8'), /Player=changed-in-game/)
    assert.doesNotMatch(await fs.readFile(settings, 'utf8'), /AddedA=/)
    assert.doesNotMatch(await fs.readFile(settings, 'utf8'), /AdditionalA=/)
    await context.disableMod('2_2')
    assert.equal(await variable('Shared'), 'base')
    assert.match(await fs.readFile(settings, 'utf8'), /Player=changed-in-game/)
    assert.doesNotMatch(await fs.readFile(settings, 'utf8'), /Added[AB]=/)
    assert.equal((await fs.stat(path.join(gamePath, 'Mods/mod0000_MergedFiles'))).isDirectory(), true)
    await write(path.join(toolRoot, 'MergeInventory.xml'), '<MergeInventory><Merge><MergedModName>mod0000_MergedFiles</MergedModName><IncludedMod>modA</IncludedMod><IncludedMod>modB</IncludedMod></Merge></MergeInventory>')
    await mergerTool.afterRun({ gamePath, mods: vfs.createLoadOrderInventory(), exitCode: 0 })
    assert.deepEqual((await context.callAction('getExtensionTools', []))[0].status.outputs[0].sources, ['modA', 'modB'])
    // Reinstalling the external tool archive must preserve user MergeInventory.xml and custom .dll.config entries.
    await context.modTools.installFromArchive(matchedTool, gamePath, toolArchive, { gamePath, mods: vfs.createLoadOrderInventory() })
    assert.equal((await context.callAction('getExtensionTools', []))[0].installed, true)
    assert.match(await fs.readFile(path.join(toolRoot, 'MergeInventory.xml'), 'utf8'), /modA/)
    assert.match(await fs.readFile(path.join(toolRoot, 'WitcherScriptMerger.dll.config'), 'utf8'), /CustomDll/)
    // Uninstalling via toolbox action removes the tool directory without deleting generated merge outputs.
    await context.callAction('uninstallExtensionTool', ['witcher3-script-merger'])
    assert.equal((await context.callAction('getExtensionTools', []))[0].installed, false)
    assert.equal((await fs.stat(path.join(gamePath, 'Mods/mod0000_MergedFiles'))).isDirectory(), true)
    console.log('REAL SDK/WORKER PASS: routing, UTF-16 XML, part files, reorder, losing-layer disable, player edits, vanilla restore, external tool direct install/reinstall/uninstall.')
  } finally {
    await sandbox.dispose()
    await manifest.save()
    if (oldDocuments === undefined) delete process.env.WITCHER3_DOCUMENTS_ROOT
    else process.env.WITCHER3_DOCUMENTS_ROOT = oldDocuments
  }
}
