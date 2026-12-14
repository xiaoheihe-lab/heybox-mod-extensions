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
    installers: [],
    loadOrders: new Map(),
    fileMergers: [],
    tools: new Map(),
    actions: new Map(),
  }
  const context = {
    api: {
      util: {
        path,
        fs: { readFileAsync: (file) => fs.readFile(file) },
        GameStoreHelper: { findByAppId: async () => ({ gamePath }) },
      },
      loadOrder: { deploy: async (id) => ({ id }) },
    },
    registerGame: (config) => { state.game = config },
    registerModType: () => {},
    registerInstaller: (id, priority, testFn, installFn) => {
      state.installers.push({ id, priority, test: testFn, install: installFn })
      state.installers.sort((a, b) => a.priority - b.priority)
    },
    registerPostInstallerAttributeExtractor: () => {},
    registerLoadOrder: (reg) => { state.loadOrders.set(reg.id, reg) },
    registerFileMerge: (reg) => { state.fileMergers.push(reg) },
    registerModTool: (reg) => { state.tools.set(reg.id, reg) },
    registerExtensionAction: (_gameId, name, fn) => { state.actions.set(name, fn) },
  }
  return { context, state }
}

test('Skyrim SE extension registers game, SKSE64, Engine Fixes, animation tools, and AE load order', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'skyrimse-ext-'))
  const oldDocs = process.env.SKYRIMSE_DOCUMENTS_ROOT
  const oldLocal = process.env.SKYRIMSE_LOCALAPPDATA_ROOT
  process.env.SKYRIMSE_DOCUMENTS_ROOT = path.join(dir, 'Docs')
  process.env.SKYRIMSE_LOCALAPPDATA_ROOT = path.join(dir, 'Local')

  try {
    const gamePath = path.join(dir, 'Game')
    await fs.mkdir(path.join(gamePath, 'Data'), { recursive: true })
    await fs.writeFile(path.join(gamePath, 'SkyrimSE.exe'), 'stub')
    await fs.writeFile(path.join(gamePath, 'Skyrim.ccc'), 'ccBGSSSE001-Fish.esm\r\n')

    const { context, state } = createMockContext(gamePath)
    const ext = require('../../../dist/SkyrimSE/index.cjs')
    assert.equal((ext.default || ext)(context), true)

    assert.equal(state.game.id, 489830)
    assert.equal(state.game.executable(), 'SkyrimSE.exe')
    assert.equal(state.game.details.nexusGameDomainName, 'skyrimspecialedition')
    assert.deepEqual(state.game.localModFeatures, [
      { modId: 147464, marked: true, mark: { type: 'prerequisite', label: '前置框架' } },
    ])

    await state.game.setup({ gamePath })
    const ini = await fs.readFile(path.join(dir, 'Docs', 'My Games', 'Skyrim Special Edition', 'Skyrim.ini'), 'utf8')
    assert.match(ini, /bInvalidateOlderFiles=1/)

    // getExtensionRequiredMods exposes SKSE64 (modId: 147464) when loader is absent
    const reqAction = state.actions.get('getExtensionRequiredMods')
    assert.ok(reqAction)
    const missingReq = await reqAction()
    assert.equal(missingReq.installed, false)
    assert.equal(missingReq.code, 'EXTENSION_REQUIRED_MODS_MISSING')
    assert.equal(missingReq.requirements[0].modId, '147464')
    assert.equal(missingReq.requirements[0].fileId, undefined)

    const matchAndInstall = async (files) => {
      for (const inst of state.installers) {
        const res = await inst.test(files, 489830)
        if (res?.supported) return await inst.install(files)
      }
      throw new Error('No installer matched')
    }

    // Engine Fixes Part 2 root injector
    const ef2 = await matchAndInstall(['d3dx9_42.dll', 'tbb.dll', 'tbbmalloc.dll'])
    assert.equal(ef2.modTypeId, '489830-root-injector')
    assert.deepEqual(ef2.instructions.map((i) => i.destination), ['d3dx9_42.dll', 'tbb.dll', 'tbbmalloc.dll'])

    // Bare SKSE plugin is guarded when skse64_loader.exe is absent, then succeeds once installed
    await assert.rejects(
      () => matchAndInstall(['Plugins/po3_Tweaks.dll', 'Plugins/po3_Tweaks.ini']),
      (err) => err?.code === 'EXTENSION_REQUIRED_MODS_MISSING' && err?.result?.requirements?.[0]?.modId === '147464',
    )
    await fs.writeFile(path.join(gamePath, 'skse64_loader.exe'), 'loader')
    assert.equal((await reqAction()).installed, true)
    const bareSkse = await matchAndInstall(['Plugins/po3_Tweaks.dll', 'Plugins/po3_Tweaks.ini'])
    assert.equal(bareSkse.modTypeId, '489830-xse-plugin')
    assert.deepEqual(bareSkse.instructions.map((i) => i.destination), [
      'Data/SKSE/Plugins/po3_Tweaks.dll',
      'Data/SKSE/Plugins/po3_Tweaks.ini',
    ])
    await fs.rm(path.join(gamePath, 'skse64_loader.exe'))

    // Modern SPID / SkyPatcher / Pandora folders
    const spidRes = await matchAndInstall(['MyMod/SkyPatcher/npc/test.ini', 'MyMod/MyMod_DISTR.ini'])
    assert.equal(spidRes.modTypeId, '489830-data')
    assert.deepEqual(spidRes.instructions.map((i) => i.destination), [
      'Data/SkyPatcher/npc/test.ini',
      'Data/MyMod_DISTR.ini',
    ])

    // Tools include SKSE64, BodySlide, Pandora, Nemesis, FNIS, LOOT, SSEEdit
    for (const id of ['skse64', 'skyrimse-bodyslide', 'skyrimse-pandora', 'skyrimse-nemesis', 'skyrimse-fnis', 'skyrimse-loot', 'skyrimse-sseedit']) {
      assert.ok(state.tools.has(id), `missing tool ${id}`)
    }
    assert.deepEqual(state.tools.get('skse64').installMod, { source: 'heybox', modId: '147464' })
    assert.deepEqual(state.tools.get('skyrimse-bodyslide').installMod, { source: 'heybox', modId: '147490' })

    // Archive invalidation action is surfaced on uninstalled SKSE64 if INI is missing
    await fs.rm(path.join(dir, 'Docs', 'My Games', 'Skyrim Special Edition', 'Skyrim.ini'))
    const statusBefore = await state.tools.get('skse64').status({ gamePath, mods: [] })
    assert.equal(statusBefore.installed, false)
    assert.equal(statusBefore.archiveInvalidationEnabled, false)
    assert.equal(statusBefore.actions?.[0]?.actionName, 'enableBethesdaArchiveInvalidation')
    await state.actions.get('enableBethesdaArchiveInvalidation')()
    const statusAfter = await state.tools.get('skse64').status({ gamePath, mods: [] })
    assert.equal(statusAfter.archiveInvalidationEnabled, true)
  } finally {
    if (oldDocs === undefined) delete process.env.SKYRIMSE_DOCUMENTS_ROOT
    else process.env.SKYRIMSE_DOCUMENTS_ROOT = oldDocs
    if (oldLocal === undefined) delete process.env.SKYRIMSE_LOCALAPPDATA_ROOT
    else process.env.SKYRIMSE_LOCALAPPDATA_ROOT = oldLocal
    await fs.rm(dir, { recursive: true, force: true })
  }
})
