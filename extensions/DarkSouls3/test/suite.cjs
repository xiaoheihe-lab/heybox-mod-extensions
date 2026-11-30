const assert = require('node:assert/strict')
const test = require('node:test')
const path = require('node:path').posix
const { createHash } = require('node:crypto')

module.exports = function verify(adapter, expected) {
  const { game } = adapter
  const isLauncher = game.launchMode === 'launcher'
  const resource = `${game.resourceDirectories[0]}/example.bnd.dcx`
  const payload = ['release/Game/mod/' + resource, 'release/Game/mod/readme.txt', 'release/launcher.exe', 'unrelated.txt']
  const config = game.loader === 'me2' ? 'modengine.toml' : 'modengine.ini'
  const files = game.loader !== 'me2'
    ? ['dinput8.dll', 'heybox-souls-loader.json', config]
    : isLauncher
      ? ['heybox-souls-loader.json', config, '.heybox-souls-loader/modengine2.dll', '.heybox-souls-loader/lua.dll', '.heybox-souls-loader/modengine2_launcher.exe']
      : ['dinput8.dll', 'heybox-souls-loader.json', config, '.heybox-souls-loader/modengine2.dll', '.heybox-souls-loader/lua.dll']

  let missing = new Set()
  let wrongType = ''
  let badConfig = false
  let customConfig = null
  let replacedBinary = false
  let extraExistingFiles = new Set()
  const virtualFiles = new Map()

  let profile = {
    schemaVersion: 1,
    appid: game.appid,
    loader: game.loader,
    launchMode: game.launchMode || 'dinput8',
    overrideDirectory: 'heybox-mods',
    payloadHashes: Object.fromEntries(files.filter(file => /\.(?:dll|exe)$/i.test(file)).map(file =>
      [file, createHash('sha256').update('payload').digest('hex')])),
  }

  const statCalls = []
  const root = path.join('/steam/game', game.directory)
  const registered = { installers: [], types: [], actions: [], merges: [], tools: [] }
  const context = {
    api: { util: {
      path,
      GameStoreHelper: { findByAppId: async id => {
        assert.equal(id, expected.appid)
        return { gamePath: '/steam/game' }
      } },
      fs: {
        stat: async file => {
          statCalls.push(file)
          const relative = path.relative(root, file)
          if (extraExistingFiles.has(relative)) return { isFile: true, isDirectory: false }
          if (missing.has(relative)) throw new Error('ENOENT')
          if (!files.includes(relative)) throw new Error('ENOENT')
          return { isFile: relative !== wrongType, isDirectory: relative === wrongType }
        },
        readFile: async file => {
          if (virtualFiles.has(file)) return virtualFiles.get(file)
          if (file.endsWith('.json')) return JSON.stringify(profile)
          if (/\.(?:dll|exe)$/i.test(file)) return replacedBinary ? 'another loader' : 'payload'
          if (badConfig) return 'mods = []'
          if (customConfig !== null) return customConfig
          return game.loader === 'me2' ? adapter.ME2_CONFIG : adapter.SOTFS_CONFIG
        },
      },
    } },
    registerGame: value => { registered.game = value },
    registerModType: (...args) => registered.types.push(args),
    registerInstaller: (...args) => registered.installers.push(args),
    registerExtensionAction: (...args) => registered.actions.push(args),
    registerFileMerge: value => registered.merges.push(value),
    registerModTool: value => registered.tools.push(value),
  }
  adapter.default(context)

  test('registers only the current Steam edition and the correct executable root', async () => {
    assert.equal(game.appid, expected.appid)
    assert.equal(registered.game.id, expected.appid)
    assert.equal(registered.game.environment.SteamAPPId, String(expected.appid))
    assert.equal(registered.game.executable, expected.executable)
    assert.equal(await registered.game.queryPath(), '/steam/game')
    assert.equal(registered.types.find(type => type[0].endsWith('-resource'))[3](),
      `{gamePath}${game.directory ? '/' + game.directory : ''}/heybox-mods`)
    for (const oldId of [211420, 236430, 999]) {
      assert.equal(adapter.testResources([resource], oldId).supported, false)
      assert.equal(adapter.testRoot(['dinput8.dll'], oldId).supported, false)
      assert.equal(adapter.testDll(['MyMod/mymod.dll'], oldId).supported, false)
    }
  })

  test('keeps resources in the override tree and excludes siblings outside the chosen archive root', () => {
    assert.equal(adapter.testResources(payload, game.appid).supported, true)
    assert.deepEqual(adapter.installResources(payload).instructions.map(item => item.destination), [resource, 'readme.txt'])
    for (const topFile of game.resourceFiles) {
      assert.equal(adapter.testResources([topFile], game.appid).supported, true)
      assert.equal(adapter.testResources([topFile.toUpperCase()], game.appid).supported, true)
      assert.deepEqual(adapter.installResources([topFile]).instructions.map(item => item.destination), [topFile])
    }
    assert.equal(adapter.testResources(['loose.dds'], game.appid).supported, false)
    assert.equal(adapter.testResources(['DarkSoulsIII.exe'], game.appid).supported, false)
    assert.equal(adapter.testResources(['a/mod/' + resource, 'b/mod/' + resource], game.appid).supported, false)
  })

  test('installs the prerequisite before it is ready, marking modengine.toml for VFS merge', async () => {
    missing = new Set(files)
    const install = registered.installers.find(item => item[0].endsWith('-game-root'))[3]
    const source = isLauncher
      ? ['package/heybox-souls-loader.json', 'package/' + config, 'package/.heybox-souls-loader/modengine2_launcher.exe', 'outside.txt']
      : ['package/dinput8.dll', 'package/' + config, 'package/heybox-souls-loader.json', 'outside.txt']
    assert.equal(adapter.testRoot(source, game.appid).supported, true)
    assert.equal(adapter.testResources(source, game.appid).supported, false)
    assert.equal(adapter.testDll(source, game.appid).supported, false)
    const result = await install(source)
    const expectedDests = isLauncher
      ? ['heybox-souls-loader.json', config, '.heybox-souls-loader/modengine2_launcher.exe']
      : ['dinput8.dll', config, 'heybox-souls-loader.json']
    assert.deepEqual(result.instructions.map(item => item.destination), expectedDests)
    const tomlInstr = result.instructions.find(item => item.destination === 'modengine.toml')
    if (tomlInstr) {
      assert.equal(tomlInstr.conflictPolicy, 'overwrite')
      assert.equal(tomlInstr.verification, 'exists')
    }
    missing = new Set()
  })

  test('checks all prerequisite files, allows managed external_dlls, and rejects tampered config or binaries', async () => {
    statCalls.length = 0
    missing = new Set(files)
    const absent = await adapter.getExtensionRequiredMods(context)
    assert.equal(absent.code, 'EXTENSION_REQUIRED_MODS_MISSING')
    assert.equal(absent.requirements.length, 1)
    assert.equal(absent.requirements[0].modId, game.requiredModId)
    assert.equal(absent.notice, undefined)
    assert.deepEqual(absent.existingLoaderFiles, [])
    for (const file of files) {
      assert.ok(statCalls.includes(path.join(root, file)), `expected stat call for ${file}`)
    }
    missing = new Set()

    const firstBinary = files.find(file => /\.(?:dll|exe)$/i.test(file))
    wrongType = firstBinary
    assert.equal((await adapter.getExtensionRequiredMods(context)).installed, false)
    wrongType = ''

    profile = { ...profile, appid: 211420 }
    assert.equal((await adapter.getExtensionRequiredMods(context)).installed, false)
    profile = { ...profile, appid: game.appid }
    assert.equal((await adapter.getExtensionRequiredMods(context)).installed, true)

    // Managed external_dlls inside modengine.toml remain valid.
    customConfig = adapter.renderMe2Config(['heybox-dll-mods/camera/camera.dll'])
    const withDlls = await adapter.getExtensionRequiredMods(context)
    assert.equal(withDlls.installed, true)
    assert.deepEqual(withDlls.externalDlls, ['heybox-dll-mods\\camera\\camera.dll'])

    // Unsafe external_dlls path traversal or tampered settings must be rejected.
    customConfig = adapter.ME2_CONFIG.replace('external_dlls = []', 'external_dlls = ["../escape.dll"]')
    assert.equal((await adapter.getExtensionRequiredMods(context)).installed, false)
    customConfig = null

    badConfig = true
    assert.equal((await adapter.getExtensionRequiredMods(context)).installed, false)
    badConfig = false

    replacedBinary = true
    assert.equal((await adapter.getExtensionRequiredMods(context)).installed, false)
    replacedBinary = false
  })

  test('supports external DLL mods and hybrid resource+DLL mods via VFS modengine.toml merge', async () => {
    const dllFiles = ['CameraMod/CameraMod.dll', 'CameraMod/CameraMod.ini', 'CameraMod/sub/helper.dll']
    assert.equal(adapter.testDll(dllFiles, game.appid).supported, true)
    assert.equal(adapter.testResources(dllFiles, game.appid).supported, false)
    assert.equal(adapter.testHybrid(dllFiles, game.appid).supported, false)
    assert.equal(adapter.testDll(['steam_api64.dll'], game.appid).supported, false)

    const dllInstall = registered.installers.find(item => item[0].endsWith('-dll'))[3]
    missing = new Set([files[0]])
    await assert.rejects(() => dllInstall(dllFiles, '', { mod: { name: 'Camera Mod', modKey: '10_1' } }),
      error => error.result?.code === 'EXTENSION_REQUIRED_MODS_MISSING')
    missing = new Set()

    const dllRes = await dllInstall(dllFiles, '', { mod: { name: 'Camera Mod', modKey: '10_1' } })
    const dllCopy = dllRes.instructions.find(item => item.type === 'copy' && item.destination.endsWith('CameraMod.dll'))
    assert.ok(dllCopy.destination.startsWith('heybox-dll-mods/Camera-Mod-'))
    const dllGen = dllRes.instructions.find(item => item.type === 'generatefile' && item.destination === 'modengine.toml')
    assert.ok(dllGen)
    assert.equal(dllGen.conflictPolicy, 'overwrite')
    const parsedFragment = adapter.parseExternalDllFragment(dllGen.data)
    assert.deepEqual(parsedFragment, [dllCopy.destination.replace(/\//g, '\\')])

    // Hybrid resource + DLL mod
    const hybridFiles = ['Release/' + resource, 'Release/Plugin/MyHook.dll', 'Release/Plugin/MyHook.ini']
    assert.equal(adapter.testHybrid(hybridFiles, game.appid).supported, true)
    assert.equal(adapter.testDll(hybridFiles, game.appid).supported, false)
    assert.equal(adapter.testResources(hybridFiles, game.appid).supported, false)
    const hybridInstall = registered.installers.find(item => item[0].endsWith('-hybrid'))[3]
    const hybridRes = await hybridInstall(hybridFiles, '', { mod: { name: 'Hybrid', modKey: '20_1' } })
    assert.ok(hybridRes.instructions.some(item => item.type === 'copy' && item.destination === 'heybox-mods/' + resource))
    const hybridDllCopy = hybridRes.instructions.find(item => item.type === 'copy' && item.destination.endsWith('MyHook.dll'))
    assert.ok(hybridDllCopy.destination.startsWith('heybox-dll-mods/Hybrid-'))
    const hybridGen = hybridRes.instructions.find(item => item.type === 'generatefile' && item.destination === 'modengine.toml')
    assert.ok(hybridGen)

    // Verify registered FileMerge combines base modengine.toml + DLL fragments cleanly
    const merger = registered.merges.find(item => item.id.startsWith('souls-me2-config-'))
    assert.ok(merger)
    assert.equal(merger.test(path.join(root, 'modengine.toml'), '/steam/game'), true)
    assert.equal(merger.test(path.join(root, 'other.toml'), '/steam/game'), false)
    virtualFiles.set('/tmp/base.toml', adapter.ME2_CONFIG)
    virtualFiles.set('/tmp/dll1.json', dllGen.data)
    virtualFiles.set('/tmp/dll2.json', hybridGen.data)
    const merged = await merger.merge({ files: [{ path: '/tmp/base.toml' }, { path: '/tmp/dll1.json' }, { path: '/tmp/dll2.json' }] })
    const check = adapter.parseManagedMe2Config(merged.data)
    assert.equal(check.valid, true)
    assert.equal(check.externalDlls.length, 2)
    assert.equal(check.externalDlls[0], dllCopy.destination.replace(/\//g, '\\'))
    assert.equal(check.externalDlls[1], hybridDllCopy.destination.replace(/\//g, '\\'))
  })

  if (!isLauncher) {
    test('isolates & chains third-party dinput8.dll plugins without overwriting root dinput8.dll', async () => {
      // Functional third-party dinput8.dll plugin -> dinput8-chain (isolated, zero root conflict)
      const pluginFiles = ['PvPOverhaul/dinput8.dll', 'PvPOverhaul/PvPOverhaul.ini']
      assert.equal(adapter.testDinput8Chain(pluginFiles, game.appid).supported, true)
      assert.equal(adapter.testRoot(pluginFiles, game.appid).supported, false)
      assert.equal(adapter.testDll(pluginFiles, game.appid).supported, false)

      // Competing ModEngine bundle MUST stay game-root so VFS flags conflict instead of running dual cores
      const competing = ['OtherME/dinput8.dll', 'OtherME/modengine.ini']
      assert.equal(adapter.testRoot(competing, game.appid).supported, true)
      assert.equal(adapter.testDinput8Chain(competing, game.appid).supported, false)

      // Non-dinput8 proxy (e.g. ReShade dxgi.dll) stays game-root (no conflict with dinput8.dll)
      assert.equal(adapter.testRoot(['ReShade/dxgi.dll', 'ReShade/ReShade.ini'], game.appid).supported, true)

      const chainInstall = registered.installers.find(item => item[0].endsWith('-dinput8-chain'))[3]
      missing = new Set(['dinput8.dll'])
      await assert.rejects(() => chainInstall(pluginFiles, '', { mod: { name: 'PvP Overhaul', modKey: '30_1' } }),
        error => error.result?.code === 'EXTENSION_REQUIRED_MODS_MISSING')
      missing = new Set()

      const chainRes = await chainInstall(pluginFiles, '', { mod: { name: 'PvP Overhaul', modKey: '30_1' } })
      const copiedDll = chainRes.instructions.find(item => item.type === 'copy' && item.destination.endsWith('/dinput8.dll'))
      assert.ok(copiedDll && copiedDll.destination.startsWith('heybox-dll-mods/PvP-Overhaul-'))
      assert.equal(chainRes.instructions.some(item => item.destination === 'dinput8.dll'), false)
      const chainGen = chainRes.instructions.find(item => item.type === 'generatefile' && item.destination === '.heybox-souls-loader/dinput8-chain.txt')
      assert.ok(chainGen)
      assert.equal(chainGen.conflictPolicy, 'overwrite')
      assert.deepEqual(adapter.parseDinput8ChainFragment(chainGen.data), [copiedDll.destination.replace(/\//g, '\\')])

      // Hybrid resource + third-party dinput8.dll overhaul
      const overhaulFiles = ['Overhaul/' + resource, 'Overhaul/dinput8.dll', 'Overhaul/overhaul.ini']
      assert.equal(adapter.testHybrid(overhaulFiles, game.appid).supported, true)
      assert.equal(adapter.testRoot(overhaulFiles, game.appid).supported, false)
      const hybridInstall = registered.installers.find(item => item[0].endsWith('-hybrid'))[3]
      const overhaulRes = await hybridInstall(overhaulFiles, '', { mod: { name: 'Overhaul', modKey: '31_1' } })
      assert.ok(overhaulRes.instructions.some(item => item.type === 'copy' && item.destination === 'heybox-mods/' + resource))
      const overhaulChainGen = overhaulRes.instructions.find(item => item.type === 'generatefile' && item.destination === '.heybox-souls-loader/dinput8-chain.txt')
      assert.ok(overhaulChainGen)

      // Verify FileMerge for .heybox-souls-loader/dinput8-chain.txt
      const chainMerger = registered.merges.find(item => item.id.startsWith('souls-dinput8-chain-'))
      assert.ok(chainMerger)
      assert.equal(chainMerger.test(path.join(root, '.heybox-souls-loader/dinput8-chain.txt'), '/steam/game'), true)
      virtualFiles.set('/tmp/chain1.json', chainGen.data)
      virtualFiles.set('/tmp/chain2.json', overhaulChainGen.data)
      const mergedChain = await chainMerger.merge({ files: [{ path: '/tmp/chain1.json' }, { path: '/tmp/chain2.json' }] })
      const lines = mergedChain.data.split('\n').filter(line => line && !line.startsWith('#'))
      assert.equal(lines.length, 2)
      assert.equal(lines[0], copiedDll.destination.replace(/\//g, '\\'))
    })
  }

  if (game.launchMode === 'launcher') {
    test('registers EAC-safe ModEngine 2 offline launch tool and warns on stray dinput8.dll', async () => {
      const tool = registered.tools.find(item => item.id.startsWith('me2-offline-launch-'))
      assert.ok(tool)
      const statusOk = await tool.status({ gamePath: '/steam/game' })
      assert.equal(statusOk.installed, true)
      assert.equal(statusOk.attention, false)

      extraExistingFiles.add('dinput8.dll')
      const statusWarn = await tool.status({ gamePath: '/steam/game' })
      assert.equal(statusWarn.attention, true)
      assert.match(statusWarn.message, /EAC/)
      extraExistingFiles.delete('dinput8.dll')

      const exec = await tool.executable({ gamePath: '/steam/game' })
      assert.equal(exec.path, path.join(root, '.heybox-souls-loader/modengine2_launcher.exe'))
      assert.equal(exec.cwd, root)
      assert.ok(exec.args.includes('-t') && exec.args.includes('er'))
      assert.ok(exec.args.includes(path.join('/steam/game', game.executable)))
    })
  }

  if (game.seamlessCoop) {
    const seamless = game.seamlessCoop === true
      ? { launcher: 'ersc_launcher.exe', dll: 'ersc.dll' }
      : game.seamlessCoop
    const settingsFile = seamless.dll.replace(/\.dll$/i, '_settings.ini')
    test('supports Seamless Co-op installer, ME2 DLL chaining, and standalone launcher tool', async () => {
      const coopFiles = [`SeamlessCoop_pkg/${seamless.launcher}`, `SeamlessCoop_pkg/SeamlessCoop/${seamless.dll}`, `SeamlessCoop_pkg/SeamlessCoop/${settingsFile}`]
      assert.equal(adapter.testSeamless(coopFiles, game.appid).supported, true)
      assert.equal(adapter.testRoot(coopFiles, game.appid).supported, false)
      assert.equal(adapter.testDll(coopFiles, game.appid).supported, false)

      const coopInstall = registered.installers.find(item => item[0].endsWith('-seamless-coop'))[3]
      const res = await coopInstall(coopFiles)
      assert.ok(res.instructions.some(item => item.type === 'copy' && item.destination === seamless.launcher))
      assert.ok(res.instructions.some(item => item.type === 'copy' && item.destination === `SeamlessCoop/${seamless.dll}`))
      const gen = res.instructions.find(item => item.type === 'generatefile' && item.destination === 'modengine.toml')
      assert.ok(gen)
      assert.deepEqual(adapter.parseExternalDllFragment(gen.data), [`SeamlessCoop\\${seamless.dll}`])

      const tool = registered.tools.find(item => item.id.startsWith('seamless-coop-'))
      assert.ok(tool)
      assert.equal((await tool.status({ gamePath: '/steam/game' })).installed, false)
      extraExistingFiles.add(seamless.launcher)
      assert.equal((await tool.status({ gamePath: '/steam/game' })).installed, true)
      const exec = await tool.executable({ gamePath: '/steam/game' })
      assert.equal(exec.path, path.join(root, seamless.launcher))
      extraExistingFiles.delete(seamless.launcher)
    })
  }

  test('the registered resource installer enforces readiness on every enable', async () => {
    const install = registered.installers.find(item => item[0].endsWith('-resource'))[3]
    missing = new Set([files[0]])
    await assert.rejects(() => install([resource]), error => error.result?.code === 'EXTENSION_REQUIRED_MODS_MISSING')
    missing = new Set()
    assert.equal((await install([resource])).instructions[0].destination, resource)
    missing = new Set([files[0]])
    await assert.rejects(() => install([resource]))
    missing = new Set()
  })

  test('rejects path traversal, Windows ADS paths, multi-variant DLLs, and case-insensitive collisions', () => {
    for (const unsafe of ['../' + resource, 'C:escape/' + resource, '/absolute/' + resource, resource + ':stream']) {
      assert.equal(adapter.testResources([unsafe], game.appid).supported, false)
      assert.throws(() => adapter.installResources([unsafe]))
    }
    assert.throws(() => adapter.installResources([resource, resource.toUpperCase()]), /Duplicate Windows destination/)
    assert.throws(() => adapter.installRoot(['a/dinput8.dll', 'b/dxgi.dll']), /Multiple game-root/)
    assert.equal(adapter.testDll(['OptionA/foo.dll', 'OptionB/foo.dll'], game.appid).supported, false)
    assert.throws(() => adapter.installDll(['OptionA/foo.dll', 'OptionB/foo.dll']), /Multiple DLL mod variants/)
  })

  test('attaches tailored pre-prompt notice when existing unmanaged ME2, dinput8.dll, or edited modengine.toml is detected', async () => {
    // 1. Existing unmanaged ME2 files in game directory
    missing = new Set(files)
    extraExistingFiles.add(config)
    extraExistingFiles.add('modengine2.dll')
    const me2Existing = await adapter.getExtensionRequiredMods(context)
    assert.equal(me2Existing.installed, false)
    assert.deepEqual(me2Existing.existingLoaderFiles, [config, 'modengine2.dll'])
    assert.match(me2Existing.requirement.notice.title, /Mod Engine/)
    assert.match(me2Existing.requirement.notice.content, /modengine2\.dll/)
    extraExistingFiles.clear()

    // 2. Standalone unmanaged dinput8.dll (no ME2 files)
    extraExistingFiles.add('dinput8.dll')
    const dinput8Only = await adapter.getExtensionRequiredMods(context)
    assert.equal(dinput8Only.installed, false)
    assert.deepEqual(dinput8Only.existingLoaderFiles, ['dinput8.dll'])
    assert.match(dinput8Only.requirement.notice.title, /dinput8\.dll/)
    assert.match(dinput8Only.requirement.notice.content, isLauncher ? /EAC/ : /链式加载/)
    extraExistingFiles.clear()
    missing = new Set()

    // 3. Managed loader marker intact, only modengine.toml manually modified
    badConfig = true
    const editedToml = await adapter.getExtensionRequiredMods(context)
    assert.equal(editedToml.installed, false)
    assert.deepEqual(editedToml.existingLoaderFiles, [config])
    assert.match(editedToml.requirement.notice.title, /已被修改/)
    assert.match(editedToml.requirement.notice.content, /手动/)
    badConfig = false
  })
}
