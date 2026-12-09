import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

const require = createRequire(import.meta.url)

function createMockContext(gamePath) {
  const state = {
    game: null,
    modTypes: new Map(),
    installers: [],
    extractors: [],
    loadOrders: new Map(),
    fileMergers: [],
    tools: new Map(),
    actions: new Map(),
    deployedLoadOrders: [],
  }
  const context = {
    api: {
      util: {
        path,
        fs: { readFileAsync: (file) => fs.readFile(file) },
        GameStoreHelper: { findByAppId: async () => ({ gamePath }) },
      },
      loadOrder: {
        deploy: async (providerId) => {
          state.deployedLoadOrders.push(providerId)
          return { providerId, deployed: true }
        },
      },
    },
    registerGame: (config) => { state.game = config },
    registerModType: (id, priority, isSupported, getPath, testFn, options) => {
      state.modTypes.set(id, { id, priority, isSupported, getPath, testFn, options })
    },
    registerInstaller: (id, priority, testFn, installFn) => {
      state.installers.push({ id, priority, test: testFn, install: installFn })
      state.installers.sort((a, b) => a.priority - b.priority)
    },
    registerPostInstallerAttributeExtractor: (priority, fn) => {
      state.extractors.push({ priority, fn })
    },
    registerLoadOrder: (reg) => { state.loadOrders.set(reg.id, reg) },
    registerFileMerge: (reg) => { state.fileMergers.push(reg) },
    registerModTool: (reg) => { state.tools.set(reg.id, reg) },
    registerExtensionAction: (_gameId, name, fn) => { state.actions.set(name, fn) },
  }
  return { context, state }
}

test('Fallout 4 extension registers game, installers, load order, INI merger, and tools', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'fo4-ext-'))
  const oldDocs = process.env.FALLOUT4_DOCUMENTS_ROOT
  const oldLocal = process.env.FALLOUT4_LOCALAPPDATA_ROOT
  process.env.FALLOUT4_DOCUMENTS_ROOT = path.join(dir, 'Docs')
  process.env.FALLOUT4_LOCALAPPDATA_ROOT = path.join(dir, 'Local')

  try {
    const gamePath = path.join(dir, 'Game')
    await fs.mkdir(path.join(gamePath, 'Data'), { recursive: true })
    await fs.writeFile(path.join(gamePath, 'Fallout4.exe'), 'stub')
    await fs.writeFile(path.join(gamePath, 'Fallout4.ccc'), 'ccBGSFO4001.esl\r\n')
    await fs.writeFile(path.join(gamePath, 'Data', 'Fallout4 - Textures1.ba2'), 'ba2')

    const { context, state } = createMockContext(gamePath)
    const ext = require('../../../dist/Fallout4/index.cjs')
    const main = ext.default || ext
    assert.equal(main(context), true)

    // Game registration
    assert.equal(state.game.id, 377160)
    assert.equal(state.game.executable(), 'Fallout4.exe')
    assert.equal(state.game.details.nexusGameDomainName, 'fallout4')
    assert.equal(state.game.details.customOpenModsPath, 'Data')

    // Setup configures Fallout4Custom.ini & backdates vanilla BA2
    await state.game.setup({ gamePath })
    const customIni = await fs.readFile(path.join(dir, 'Docs', 'My Games', 'Fallout4', 'Fallout4Custom.ini'), 'utf8')
    assert.match(customIni, /bInvalidateOlderFiles=1/)
    assert.match(customIni, /sResourceDataDirsFinal=/)
    const ba2Stat = await fs.stat(path.join(gamePath, 'Data', 'Fallout4 - Textures1.ba2'))
    assert.ok(ba2Stat.mtimeMs <= new Date(2008, 10, 2).getTime())

    // Installers route F4SE, Buffout/Preloader, and Data mod with PersistantSubgraphInfoAndOffsetData.txt
    const matchAndInstall = async (files) => {
      for (const inst of state.installers) {
        const res = await inst.test(files, 377160)
        if (res?.supported) return await inst.install(files)
      }
      throw new Error('No installer matched')
    }

    const f4seRes = await matchAndInstall([
      'f4se_0_7_2/f4se_loader.exe',
      'f4se_0_7_2/f4se_1_10_984.dll',
      'f4se_0_7_2/Data/Scripts/Actor.pex',
      'f4se_0_7_2/src/f4se/main.cpp',
    ])
    assert.equal(f4seRes.modTypeId, '377160-script-extender')
    assert.deepEqual(f4seRes.instructions.map((i) => i.destination), [
      'f4se_loader.exe',
      'f4se_1_10_984.dll',
      'Data/Scripts/Actor.pex',
    ])

    const preloaderRes = await matchAndInstall(['IpHlpAPI.dll', 'xSE PluginPreloader.xml'])
    assert.equal(preloaderRes.modTypeId, '377160-root-injector')

    const dataRes = await matchAndInstall([
      'WeaponMod/Data/WeaponMod.esp',
      'WeaponMod/Data/Meshes/AnimTextData/AnimationOffsets/PersistantSubgraphInfoAndOffsetData.txt',
    ])
    assert.equal(dataRes.modTypeId, '377160-data')
    assert.equal(
      dataRes.instructions.find((i) => i.destination.endsWith('PersistantSubgraphInfoAndOffsetData.txt'))?.conflictPolicy,
      'overwrite',
    )

    // Load Order & Tools
    const lo = state.loadOrders.get('bethesda-plugins')
    assert.ok(lo)
    assert.equal(lo.allowToggleEnabled, true)
    assert.equal(lo.allowExternalEntries, true)
    assert.equal(lo.modTypes.includes('*'), true)
    assert.equal(lo.actions[0].actionName, 'sortBethesdaLoadOrder')

    assert.ok(state.tools.has('f4se'))
    assert.ok(state.tools.has('fallout4-bodyslide'))
    assert.ok(state.tools.has('fallout4-loot'))
    assert.ok(state.tools.has('fallout4-fo4edit'))

    const f4seStatus = await state.tools.get('f4se').status({ gamePath, mods: [] })
    assert.equal(f4seStatus.installed, false)
    assert.equal(f4seStatus.archiveInvalidationEnabled, true)
  } finally {
    if (oldDocs === undefined) delete process.env.FALLOUT4_DOCUMENTS_ROOT
    else process.env.FALLOUT4_DOCUMENTS_ROOT = oldDocs
    if (oldLocal === undefined) delete process.env.FALLOUT4_LOCALAPPDATA_ROOT
    else process.env.FALLOUT4_LOCALAPPDATA_ROOT = oldLocal
    await fs.rm(dir, { recursive: true, force: true })
  }
})
