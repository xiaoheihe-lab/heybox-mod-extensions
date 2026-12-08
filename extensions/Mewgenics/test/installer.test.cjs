const assert = require('node:assert/strict')
const test = require('node:test')
const path = require('node:path').posix

const adapter = require('../dist/Mewgenics/index.cjs')

function createMockContext(opts = {}) {
  const root = opts.gamePath || '/steam/game'
  const existingFiles = new Set(opts.existingFiles || ['Mewgenics.exe'])
  const existingDirs = new Set(opts.existingDirs || ['mods'])
  const virtualFiles = new Map(opts.virtualFiles || [])
  const registered = { installers: [], types: [], merges: [], tools: [], game: null }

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
            const rel = path.relative(root, target)
            if (existingFiles.has(rel)) return { isFile: true, isDirectory: false }
            if (existingDirs.has(rel)) return { isFile: false, isDirectory: true }
            throw new Error(`ENOENT: ${target}`)
          },
          readFile: async target => {
            if (virtualFiles.has(target)) return virtualFiles.get(target)
            const rel = path.relative(root, target)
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
  }

  adapter.default(context)
  return { context, registered, root, existingFiles, existingDirs, virtualFiles }
}

test('registers Mewgenics game spec, mod types, installers, mergers, and launch tool', async () => {
  const { registered } = createMockContext()
  assert.equal(registered.game.id, 686060)
  assert.equal(registered.game.name, 'Mewgenics')
  assert.equal(registered.game.executable, 'Mewgenics.exe')
  assert.equal(registered.game.modPath, 'mods')
  assert.equal(registered.game.environment.SteamAPPId, '686060')
  assert.equal(await registered.game.queryPath(), '/steam/game')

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

test('installs Mewjector loader (flat and wrapped) into game root', () => {
  const { registered } = createMockContext()
  const installLoader = registered.installers.find(i => i[0] === adapter.LOADER_TYPE_ID)[3]

  const wrapped = ['Mewjector_v3.5/version.dll', 'Mewjector_v3.5/chainloader.ini', 'README.txt']
  const installers = adapter.createInstallers()
  assert.equal(installers.testLoader(wrapped, adapter.GAME_ID).supported, true)
  assert.equal(installers.testDll(wrapped, adapter.GAME_ID).supported, false)

  const res = installLoader(wrapped)
  assert.equal(res.modType, adapter.LOADER_TYPE_ID)
  assert.deepEqual(
    res.instructions.map(i => i.destination),
    ['version.dll', 'chainloader.ini'],
  )
})

test('installs real Auto Furniture hybrid archive layout cleanly', async () => {
  const { registered } = createMockContext()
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
  const res = await installHybrid(autoFurnitureFiles)
  assert.equal(res.modType, adapter.HYBRID_TYPE_ID)

  const copied = res.instructions.filter(i => i.type === 'copy').map(i => i.destination)
  assert.ok(copied.includes('AutoFurniture.dll'))
  assert.ok(copied.includes('AutoFurniture/swfs/auto_furniture.swf'))
  assert.ok(copied.includes('AutoFurniture/swfs/swflist.gon.append'))
  assert.ok(copied.includes('AutoFurniture/data/text/combined.csv.append'))
  assert.ok(copied.includes('AutoFurniture/description.json'))
  assert.equal(copied.some(d => d.includes('fomod') || d.includes('vortex_override_instructions')), false)

  const modpathsGen = res.instructions.find(i => i.type === 'generatefile' && i.destination === adapter.MODPATHS_MANIFEST_NAME)
  const dllsGen = res.instructions.find(i => i.type === 'generatefile' && i.destination === adapter.DLLS_MANIFEST_NAME)
  assert.ok(modpathsGen && dllsGen)
  assert.deepEqual(adapter.parseModPathsManifest(modpathsGen.data), [{ name: 'AutoFurniture', hasModInfo: false }])
  assert.deepEqual(adapter.parseDllsManifest(dllsGen.data), ['AutoFurniture.dll'])
})

test('installs pure DLL mods flat to mods/ while stripping colliding docs/metadata', async () => {
  const { registered } = createMockContext()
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
  const res = await installDll(dllFiles)
  assert.equal(res.modType, adapter.DLL_TYPE_ID)
  const copied = res.instructions.filter(i => i.type === 'copy').map(i => i.destination)
  assert.deepEqual(copied, ['MewSpeed.dll', 'MewSpeed.ini'])

  const dllsGen = res.instructions.find(i => i.type === 'generatefile' && i.destination === adapter.DLLS_MANIFEST_NAME)
  assert.deepEqual(adapter.parseDllsManifest(dllsGen.data), ['MewSpeed.dll'])
})

test('installs pure resource mods (Chinese names, nested wrappers, loose root) and rejects multi-mod packs & unsafe paths', async () => {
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
  assert.deepEqual(
    cnRes.instructions.filter(i => i.type === 'copy').map(i => i.destination),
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
  assert.deepEqual(
    wrappedRes.instructions.filter(i => i.type === 'copy').map(i => i.destination),
    ['EasyNPC/modinfo.gon', 'EasyNPC/data/npc_favor_unlocks.gon.patch'],
  )
  const wrappedGen = wrappedRes.instructions.find(i => i.type === 'generatefile')
  assert.deepEqual(adapter.parseModPathsManifest(wrappedGen.data), [{ name: 'EasyNPC', hasModInfo: true }])

  // 3. Loose root archive reading description.json title
  const looseFiles = ['description.json', 'data/abilities.gon.patch']
  const looseRes = await installResources(looseFiles, undefined, {
    sourcePathByFile: { 'description.json': '/pool/desc.json' },
  })
  assert.deepEqual(
    looseRes.instructions.filter(i => i.type === 'copy').map(i => i.destination),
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

test('merges manifests with natural Chinese numeric order and drives launch tool status/args', async () => {
  const frag1 = adapter.serializeModPathsFragment([{ name: '10家具类-翻倍家具正面效果', hasModInfo: false }])
  const frag2 = adapter.serializeModPathsFragment([
    { name: '3npc类-捐献猫需求低到1', hasModInfo: true },
    { name: 'AutoFurniture', hasModInfo: false },
  ])
  const frag3 = adapter.serializeModPathsFragment([{ name: '3npc类-捐献猫需求低到1', hasModInfo: false }])

  const mergedModPaths = adapter.mergeModPathsFragments([frag1, frag2, frag3])
  assert.deepEqual(adapter.parseModPathsManifest(mergedModPaths), [
    { name: '3npc类-捐献猫需求低到1', hasModInfo: true },
    { name: '10家具类-翻倍家具正面效果', hasModInfo: false },
    { name: 'AutoFurniture', hasModInfo: false },
  ])

  const mergedDlls = adapter.mergeDllsFragments([
    adapter.serializeDllsFragment(['MewSpeed.dll']),
    adapter.serializeDllsFragment(['AutoFurniture.dll', 'mewspeed.dll']),
  ])
  assert.deepEqual(adapter.parseDllsManifest(mergedDlls), ['AutoFurniture.dll', 'MewSpeed.dll'])

  const mock = createMockContext({
    existingFiles: ['Mewgenics.exe'],
    existingDirs: [
      'mods',
      'mods/3npc类-捐献猫需求低到1',
      'mods/10家具类-翻倍家具正面效果',
      'mods/AutoFurniture',
    ],
    virtualFiles: [
      [adapter.MODPATHS_MANIFEST_RELPATH, mergedModPaths],
      [adapter.DLLS_MANIFEST_RELPATH, mergedDlls],
      ['/tmp/f1.json', frag1],
      ['/tmp/f2.json', frag2],
    ],
  })

  // Test registered FileMerge hooks
  const modpathsMerger = mock.registered.merges.find(m => m.id === `mewgenics-modpaths-${adapter.GAME_ID}`)
  assert.equal(modpathsMerger.test('/steam/game/mods/.heybox-mewgenics-modpaths.json', '/steam/game'), true)
  assert.equal(modpathsMerger.test('/steam/game/mods/other.json', '/steam/game'), false)
  const mergedResult = await modpathsMerger.merge({ files: [{ path: '/tmp/f1.json' }, { path: '/tmp/f2.json' }] })
  assert.equal(adapter.parseModPathsManifest(mergedResult.data)[0].name, '3npc类-捐献猫需求低到1')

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
})
