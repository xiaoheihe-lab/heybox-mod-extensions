const assert = require('node:assert/strict')
const test = require('node:test')
const path = require('node:path').posix

const adapter = require('../dist/Mewgenics/index.cjs')

function createMockContext(opts = {}) {
  const root = opts.gamePath || '/steam/game'
  const existingFiles = new Set(opts.existingFiles || ['Mewgenics.exe'])
  const existingDirs = new Set(opts.existingDirs || ['mods'])
  const virtualFiles = new Map(opts.virtualFiles || [])
  const registered = { installers: [], types: [], merges: [], tools: [], actions: new Map(), game: null }

  const toRel = target => {
    const normalized = String(target || '').replace(/\\/g, '/').replace(/\/+$/, '')
    const rel = path.isAbsolute(normalized) ? path.relative(root, normalized) : normalized
    return rel === '.' ? '' : rel
  }

  const context = {
    api: {
      util: {
        path,
        GameStoreHelper: {
          findByAppId: async id => {
            assert.equal(id, adapter.GAME_ID)
            return { gamePath: root }
          },
        },
        fs: {
          stat: async target => {
            const rel = toRel(target)
            if (existingFiles.has(rel)) return { isFile: true, isDirectory: false }
            if (existingDirs.has(rel)) return { isFile: false, isDirectory: true }
            throw new Error(`ENOENT: ${target}`)
          },
          readdir: async target => {
            const rel = toRel(target)
            const exists = rel === '' || existingDirs.has(rel)
            if (!exists) {
              throw new Error(`ENOENT: ${target}`)
            }
            const prefix = rel ? `${rel}/` : ''
            const children = new Set()
            for (const entry of [...existingDirs, ...existingFiles]) {
              if (!entry || entry === rel) continue
              if (!prefix) {
                children.add(entry.split('/')[0])
              } else if (entry.startsWith(prefix)) {
                const rest = entry.slice(prefix.length)
                if (rest) children.add(rest.split('/')[0])
              }
            }
            return [...children]
          },
          readFile: async target => {
            if (virtualFiles.has(target)) return virtualFiles.get(target)
            const rel = toRel(target)
            if (virtualFiles.has(rel)) return virtualFiles.get(rel)
            throw new Error(`ENOENT: ${target}`)
          },
        },
      },
    },
    registerGame: value => {
      registered.game = value
    },
    registerModType: (...args) => {
      registered.types.push(args)
    },
    registerInstaller: (...args) => {
      registered.installers.push(args)
    },
    registerFileMerge: value => {
      registered.merges.push(value)
    },
    registerModTool: value => {
      registered.tools.push(value)
    },
    registerExtensionAction: (gameId, actionName, callback) => {
      assert.equal(gameId, adapter.GAME_ID)
      registered.actions.set(actionName, callback)
    },
  }

  adapter.default(context)
  return { context, registered, root, existingFiles, existingDirs, virtualFiles }
}

test('registers Mewgenics game spec, mod types, installers, and launch tool without file merges', async () => {
  const { registered } = createMockContext()
  assert.equal(registered.game.id, 686060)
  assert.equal(registered.game.name, 'Mewgenics')
  assert.equal(registered.game.executable, 'Mewgenics.exe')
  assert.equal(registered.game.modPath, 'mods')
  assert.equal(registered.game.environment.SteamAPPId, '686060')
  assert.equal(await registered.game.queryPath(), '/steam/game')
  assert.equal(registered.merges.length, 0)
  assert.equal(adapter.MEWJECTOR_REQUIRED_MOD_ID, 138954)
  assert.deepEqual(registered.game.localModFeatures, [
    {
      modId: 138954,
      pinned: true,
      marked: true,
      mark: { type: 'prerequisite', label: '前置加载器' },
    },
  ])
  assert.equal(typeof registered.game.setup, 'function')
  assert.equal(registered.actions.has('getExtensionRequiredMods'), true)
  assert.equal(registered.actions.has('getMewjectorStatus'), true)

  const loaderType = registered.types.find(t => t[0] === adapter.LOADER_TYPE_ID)
  const resourceType = registered.types.find(t => t[0] === adapter.RESOURCE_TYPE_ID)
  assert.equal(loaderType[3](), '{gamePath}')
  assert.equal(resourceType[3](), '{gamePath}/mods')

  const installers = adapter.createInstallers()
  for (const wrongId of [250900, 1245620, 999]) {
    assert.equal(installers.testLoader(['version.dll'], wrongId).supported, false)
    assert.equal(installers.testHybrid(['AutoFurniture/AutoFurniture.dll', 'AutoFurniture/swfs/a.swf'], wrongId).supported, false)
    assert.equal(installers.testDll(['MewSpeed.dll'], wrongId).supported, false)
    assert.equal(installers.testResources(['Mod/data/a.gon.patch'], wrongId).supported, false)
  }
})

test('installs Mewjector loader (flat and wrapped) into game root with copy-only instructions', async () => {
  const { registered, existingFiles } = createMockContext()
  const installLoader = registered.installers.find(i => i[0] === adapter.LOADER_TYPE_ID)[3]
  const installers = adapter.createInstallers()

  // Missing version.dll triggers Mewjector prerequisite requirement on setup & action
  const missingSetup = await registered.game.setup({ path: '/steam/game' })
  assert.equal(missingSetup.installed, false)
  assert.equal(missingSetup.code, 'EXTENSION_REQUIRED_MODS_MISSING')
  assert.equal(missingSetup.requirement.code, 'EXTENSION_REQUIRED_MODS_MISSING')
  assert.equal(missingSetup.requirements.length, 1)
  assert.equal(missingSetup.requirements[0].modId, '138954')
  assert.equal(missingSetup.requirements[0].mod_id, '138954')
  assert.equal(missingSetup.requirements[0].modType, adapter.LOADER_TYPE_ID)
  assert.equal(missingSetup.requirements[0].requirement, 'enabled')

  const flat = ['version.dll', 'chainloader.ini']
  assert.equal(installers.testLoader(flat, adapter.GAME_ID).supported, true)
  assert.equal(installers.testDll(flat, adapter.GAME_ID).supported, false)
  const flatRes = await installLoader(flat)
  assert.equal(flatRes.modType, adapter.LOADER_TYPE_ID)
  assert.deepEqual(
    flatRes.instructions,
    [
      { type: 'copy', source: 'version.dll', destination: 'version.dll' },
      { type: 'copy', source: 'chainloader.ini', destination: 'chainloader.ini', verification: 'exists' },
    ],
  )

  const wrapped = ['Mewjector_v3.5/version.dll', 'Mewjector_v3.5/chainloader.ini', 'README.txt']
  assert.equal(installers.testLoader(wrapped, adapter.GAME_ID).supported, true)
  assert.equal(installers.testDll(wrapped, adapter.GAME_ID).supported, false)

  const res = await installLoader(wrapped)
  assert.equal(res.modType, adapter.LOADER_TYPE_ID)
  assert.equal(res.instructions.every(i => i.type === 'copy'), true)
  assert.deepEqual(
    res.instructions.map(i => i.destination),
    ['version.dll', 'chainloader.ini'],
  )

  // Deploying version.dll satisfies the Mewjector prerequisite check
  existingFiles.add('version.dll')
  const ready = await registered.actions.get('getExtensionRequiredMods')()
  assert.equal(ready.installed, true)
  assert.deepEqual(ready.requirements, [])
  assert.equal('code' in ready, false)
})

test('installs real Auto Furniture hybrid archive layout cleanly and guards on Mewjector prerequisite', async () => {
  const { registered, existingFiles } = createMockContext()
  assert.equal(registered.merges.length, 0)
  const installers = adapter.createInstallers()
  const autoFurnitureFiles = [
    'AutoFurniture/AutoFurniture.dll',
    'AutoFurniture/LICENSE',
    'AutoFurniture/Launch Auto Furniture.exe',
    'AutoFurniture/README.md',
    'AutoFurniture/THIRD_PARTY_NOTICES.md',
    'AutoFurniture/build-info.json',
    'AutoFurniture/data/text/combined.csv.append',
    'AutoFurniture/description.json',
    'AutoFurniture/swfs/auto_furniture.swf',
    'AutoFurniture/swfs/swflist.gon.append',
    'fomod/ModuleConfig.xml',
    'vortex_override_instructions.json',
  ]

  assert.equal(installers.testHybrid(autoFurnitureFiles, adapter.GAME_ID).supported, true)
  assert.equal(installers.testDll(autoFurnitureFiles, adapter.GAME_ID).supported, false)
  assert.equal(installers.testResources(autoFurnitureFiles, adapter.GAME_ID).supported, false)

  const installHybrid = registered.installers.find(i => i[0] === adapter.HYBRID_TYPE_ID)[3]
  await assert.rejects(
    () => installHybrid(autoFurnitureFiles),
    error => {
      assert.equal(error.code, 'EXTENSION_REQUIRED_MODS_MISSING')
      assert.equal(error.result.code, 'EXTENSION_REQUIRED_MODS_MISSING')
      assert.equal(error.result.requirements[0].modId, '138954')
      assert.equal(error.result.requirements[0].modType, adapter.LOADER_TYPE_ID)
      return true
    },
  )

  existingFiles.add('version.dll')
  const res = await installHybrid(autoFurnitureFiles)
  assert.equal(res.modType, adapter.HYBRID_TYPE_ID)
  assert.equal(res.instructions.every(i => i.type === 'copy'), true)

  const copied = res.instructions.map(i => i.destination)
  assert.ok(copied.includes('AutoFurniture.dll'))
  assert.ok(copied.includes('AutoFurniture/swfs/auto_furniture.swf'))
  assert.ok(copied.includes('AutoFurniture/swfs/swflist.gon.append'))
  assert.ok(copied.includes('AutoFurniture/data/text/combined.csv.append'))
  assert.ok(copied.includes('AutoFurniture/description.json'))
  assert.equal(copied.some(d => d.includes('fomod') || d.includes('vortex_override_instructions')), false)
})

test('installs pure DLL mods flat to mods/ with copy-only instructions and guards on Mewjector prerequisite', async () => {
  const { registered, existingFiles } = createMockContext()
  const installers = adapter.createInstallers()
  const dllFiles = [
    'MewSpeed/MewSpeed.dll',
    'MewSpeed/MewSpeed.ini',
    'MewSpeed/README.md',
    'MewSpeed/description.json',
  ]

  assert.equal(installers.testDll(dllFiles, adapter.GAME_ID).supported, true)
  assert.equal(installers.testHybrid(dllFiles, adapter.GAME_ID).supported, false)
  assert.equal(installers.testResources(dllFiles, adapter.GAME_ID).supported, false)

  const installDll = registered.installers.find(i => i[0] === adapter.DLL_TYPE_ID)[3]
  await assert.rejects(
    () => installDll(dllFiles),
    error => {
      assert.equal(error.code, 'EXTENSION_REQUIRED_MODS_MISSING')
      assert.equal(error.result.code, 'EXTENSION_REQUIRED_MODS_MISSING')
      assert.equal(error.result.requirements[0].modId, '138954')
      return true
    },
  )

  existingFiles.add('version.dll')
  const res = await installDll(dllFiles)
  assert.equal(res.modType, adapter.DLL_TYPE_ID)
  assert.equal(res.instructions.every(i => i.type === 'copy'), true)
  assert.deepEqual(res.instructions.map(i => i.destination), ['MewSpeed.dll', 'MewSpeed.ini'])
})

test('installs pure resource mods (Chinese names, nested wrappers, loose root) with copy-only instructions and rejects multi-mod packs', async () => {
  const mock = createMockContext({
    virtualFiles: [['/pool/desc.json', JSON.stringify({ title: 'Loose Patch: Test/Name' })]],
  })
  const installResources = mock.registered.installers.find(i => i[0] === adapter.RESOURCE_TYPE_ID)[3]
  const installers = adapter.createInstallers(mock.context)

  // 1. 233Isaac Chinese folder
  const cnFiles = [
    '3npc类-捐献猫需求低到1 仓库给20格解锁tinker全部功能/description.json',
    '3npc类-捐献猫需求低到1 仓库给20格解锁tinker全部功能/data/npc_favor_unlocks.gon.patch',
  ]
  assert.equal(installers.testResources(cnFiles, adapter.GAME_ID).supported, true)
  const cnRes = await installResources(cnFiles)
  assert.equal(cnRes.instructions.every(i => i.type === 'copy'), true)
  assert.deepEqual(
    cnRes.instructions.map(i => i.destination),
    [
      '3npc类-捐献猫需求低到1 仓库给20格解锁tinker全部功能/description.json',
      '3npc类-捐献猫需求低到1 仓库给20格解锁tinker全部功能/data/npc_favor_unlocks.gon.patch',
    ],
  )

  // 2. Nested wrapper + modinfo.gon
  const wrappedFiles = [
    'Outer/EasyNPC/modinfo.gon',
    'Outer/EasyNPC/data/npc_favor_unlocks.gon.patch',
    'Outer/readme.txt',
  ]
  const wrappedRes = await installResources(wrappedFiles)
  assert.equal(wrappedRes.instructions.every(i => i.type === 'copy'), true)
  assert.deepEqual(
    wrappedRes.instructions.map(i => i.destination),
    ['EasyNPC/modinfo.gon', 'EasyNPC/data/npc_favor_unlocks.gon.patch'],
  )

  // 3. Loose root archive reading description.json title
  const looseFiles = ['description.json', 'data/abilities.gon.patch']
  const looseRes = await installResources(looseFiles, undefined, {
    sourcePathByFile: { 'description.json': '/pool/desc.json' },
  })
  assert.equal(looseRes.instructions.every(i => i.type === 'copy'), true)
  assert.deepEqual(
    looseRes.instructions.map(i => i.destination),
    ['Loose Patch Test Name/description.json', 'Loose Patch Test Name/data/abilities.gon.patch'],
  )

  // 4. Rejects multi-mod pack
  const multiPack = [
    '3npc类-捐献猫/data/npc_favor_unlocks.gon.patch',
    '10家具类-翻倍/data/furniture_effects.gon.patch',
  ]
  assert.equal(installers.testResources(multiPack, adapter.GAME_ID).supported, false)
  await assert.rejects(() => installResources(multiPack), /多模组合集/)

  // 5. Rejects unsafe paths & game executable
  for (const unsafe of ['../evil.dll', 'C:drive/data/a.gon', '/abs/data/a.gon', 'data/a.gon:ads']) {
    assert.equal(installers.testResources([unsafe], adapter.GAME_ID).supported, false)
    await assert.rejects(() => installResources([unsafe]), /Unsafe archive path/)
  }
  assert.equal(installers.testLoader(['Mewgenics.exe', 'version.dll'], adapter.GAME_ID).supported, false)
})

test('scans mods directory in natural Chinese numeric order, skips disabled/hidden leftovers, and drives launch tool', async () => {
  const mock = createMockContext({
    existingFiles: [
      'Mewgenics.exe',
      'mods/.heybox-mewgenics-modpaths.json',
      'mods/.hidden_mod/data/secret.gon.patch',
      'mods/AutoFurniture.dll',
      'mods/steam_api64.dll',
      'mods/3npc类-捐献猫需求低到1/modinfo.gon',
      'mods/3npc类-捐献猫需求低到1/data/npc_favor_unlocks.gon.patch',
      'mods/10家具类-翻倍家具正面效果/data/furniture_effects.gon.patch',
      'mods/AutoFurniture/swfs/auto_furniture.swf',
      'mods/empty_docs/README.md',
    ],
    existingDirs: [
      'mods',
      'mods/.hidden_mod',
      'mods/.hidden_mod/data',
      'mods/3npc类-捐献猫需求低到1',
      'mods/3npc类-捐献猫需求低到1/data',
      'mods/10家具类-翻倍家具正面效果',
      'mods/10家具类-翻倍家具正面效果/data',
      'mods/AutoFurniture',
      'mods/AutoFurniture/swfs',
      'mods/disabled_mod',
      'mods/disabled_mod/data',
      'mods/disabled_mod/data/passives',
      'mods/empty_docs',
    ],
  })

  const scanned = await adapter.scanInstalledMods(mock.context, mock.root)
  assert.deepEqual(scanned.modEntries, [
    { name: '3npc类-捐献猫需求低到1', hasModInfo: true },
    { name: '10家具类-翻倍家具正面效果', hasModInfo: false },
    { name: 'AutoFurniture', hasModInfo: false },
  ])
  assert.deepEqual(scanned.dlls, ['AutoFurniture.dll'])

  // Launch tool warns & blocks when DLL mods are enabled without version.dll
  const tool = mock.registered.tools.find(t => t.id === adapter.LAUNCH_TOOL_ID)
  assert.ok(tool)
  const statusNoLoader = await tool.status({ gamePath: '/steam/game' })
  assert.equal(statusNoLoader.installed, true)
  assert.equal(statusNoLoader.attention, true)
  assert.match(statusNoLoader.message, /Mewjector/)
  await assert.rejects(() => tool.executable({ gamePath: '/steam/game' }), /Mewjector/)

  // Once version.dll is present, status clears attention and builds -modpaths launch args
  mock.existingFiles.add('version.dll')
  const statusReady = await tool.status({ gamePath: '/steam/game' })
  assert.equal(statusReady.attention, false)
  assert.match(statusReady.message, /modinfo\.gon/)

  const exec = await tool.executable({ gamePath: '/steam/game' })
  assert.equal(exec.path, '/steam/game/Mewgenics.exe')
  assert.equal(exec.cwd, '/steam/game')
  assert.deepEqual(exec.args, [
    '-modpaths',
    '/steam/game/mods/3npc类-捐献猫需求低到1',
    '/steam/game/mods/10家具类-翻倍家具正面效果',
    '/steam/game/mods/AutoFurniture',
  ])

  // Adding modinfo.gon to the remaining active mods clears the modinfo.gon hint
  mock.existingFiles.add('mods/10家具类-翻倍家具正面效果/modinfo.gon')
  mock.existingFiles.add('mods/AutoFurniture/modinfo.gon')
  const statusAllModInfo = await tool.status({ gamePath: '/steam/game' })
  assert.equal(statusAllModInfo.attention, false)
  assert.doesNotMatch(statusAllModInfo.message, /modinfo\.gon/)
})
