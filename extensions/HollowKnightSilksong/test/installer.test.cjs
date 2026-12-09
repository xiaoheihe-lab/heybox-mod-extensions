const assert = require('node:assert/strict')
const { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } = require('node:fs')
const { createRequire } = require('node:module')
const { tmpdir } = require('node:os')
const path = require('node:path')
const { dirname, join } = path
const { before, test } = require('node:test')
const { build } = createRequire(require.resolve('../../../internal/build/package.json'))('esbuild')

const appId = 1030300
let testPlugin
let installPlugin
let main

function register(util = {}) {
  const registrations = {}
  main({
    api: { util },
    registerGame(game) { registrations.game = game },
    registerModType(id, priority, supports, target, test) { registrations.modType = { id, supports, target, test } },
    registerInstaller(id, priority, test, install) { registrations.installer = { id, test, install } },
    registerExtensionAction(id, name, action) { registrations[name] = action },
  })
  return registrations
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
  const { installer, modType } = register()
  assert.equal(installer.id, modType.id)
  assert.equal(modType.target(), '{gamePath}')
  assert.equal(modType.supports(appId), true)
  assert.equal(modType.test(['Example.dll']), true)
  testPlugin = installer.test
  installPlugin = installer.install
})

test('Steam discovery, manual selection and BepInEx prerequisite use the selected game directory', async () => {
  const steam = '/steam-library/silksong'
  const manual = '/custom/silksong'
  const files = new Set([steam, manual].map(folder => path.posix.join(folder, 'Hollow Knight Silksong.exe')))
  const { game, getExtensionRequiredMods } = register({
    GameStoreHelper: { async findByAppId(id) { assert.equal(id, appId); return { gamePath: steam } } },
    path: path.posix,
    fs: { async stat(file) { return { isFile: files.has(file) } } },
  })
  assert.equal(await game.queryPath(), steam)
  assert.equal(game.details.customOpenModsPath, 'BepInEx/plugins')
  await assert.rejects(game.setup({ path: '/invalid' }), /Hollow Knight Silksong\.exe/)
  const missing = await game.setup({ gamePath: manual })
  assert.equal(missing.installed, false)
  assert.equal(missing.requirement.code, 'EXTENSION_REQUIRED_MODS_MISSING')
  assert.match(missing.requirement.requirements[0].url, /^https:\/\//)
  for (const file of ['winhttp.dll', 'doorstop_config.ini']) files.add(path.posix.join(manual, file))
  assert.equal((await getExtensionRequiredMods()).installed, false)
  files.add(path.posix.join(manual, 'BepInEx/core/BepInEx.dll'))
  assert.equal((await getExtensionRequiredMods()).installed, true)
  assert.equal(await game.queryPath(), manual)
})

async function checkCopies(files, expected) {
  assert.equal((await testPlugin(files, appId)).supported, true)
  const { instructions } = await installPlugin(files)
  assert.ok(instructions.every(instruction => instruction.type === 'copy'))
  assert.deepEqual(
    instructions.map(({ source, destination }) => [source, destination.replaceAll('\\', '/')]).sort(),
    expected.sort(),
  )
}

test('a loose plugin DLL is installed under BepInEx/plugins', async () => {
  const files = ['SilkTools.dll', 'manifest.json', 'README.md', 'icon.png']
  assert.equal((await testPlugin(files, String(appId))).supported, true)
  assert.equal((await testPlugin(files, 1)).supported, false)
  await checkCopies(files, [['SilkTools.dll', 'BepInEx/plugins/SilkTools.dll']])
})

test('a loose plugin may include matching symbols as in TimerMod 0.4.2', async () => {
  const files = ['icon.png', 'README.md', 'manifest.json', 'TimerMod.pdb', 'TimerMod.dll']
  await checkCopies(files, [
    ['TimerMod.dll', 'BepInEx/plugins/TimerMod.dll'],
    ['TimerMod.pdb', 'BepInEx/plugins/TimerMod.pdb'],
  ])
})

test('explicit plugin paths preserve libraries and assets through a wrapper directory', async () => {
  for (const anchor of ['BepInEx/plugins', 'plugins']) {
    const relative = ['SilkTools/SilkTools.dll', 'SilkTools/lib/Dependency.dll', 'SilkTools/assets/sprites.bundle']
    const sources = relative.map(file => `Release/${anchor}/${file}`.replaceAll('/', '\\'))
    await checkCopies([...sources, 'Release/README.md'], relative.map((file, i) => [sources[i], `BepInEx/plugins/${file}`]))
  }
})

test('a plugin folder without an explicit plugins root keeps its folder and payload', async () => {
  const payload = ['SilkTools/SilkTools.dll', 'SilkTools/Dependency.dll', 'SilkTools/assets/icons.bundle']
  await checkCopies([...payload, 'manifest.json'], payload.map(file => [file, `BepInEx/plugins/${file}`]))
})

test('files without plugin payload and unrelated loader packages are unsupported', async () => {
  for (const files of [
    ['README.md', 'manifest.json'],
    ['config/Mod.cfg'],
    ['plugins/MySkin/skin.png'],
    ['Mods/MelonMod.dll', 'MelonLoader/net35/MelonLoader.dll'],
    ['plugins/Mod.dll', 'Hollow Knight Silksong_Data/StreamingAssets/game.bundle'],
    ['winhttp.dll', 'doorstop_config.ini', 'BepInEx/core/BepInEx.dll'],
    ['INSTALL.bat', 'BepInEx/core/BepInEx.dll', 'BepInEx/plugins/Mod.dll'],
    ['Hollow Knight Silksong_Data/Managed/Assembly-CSharp.dll'],
    ['plugins/BepInEx/plugins/Mod.dll'],
  ]) {
    assert.equal((await testPlugin(files, appId)).supported, false, files.join(', '))
  }
})

test('loose audio and dependencies stay beside their owning DLL', async () => {
  for (const [folder, payload] of [
    ['Teleport', ['Teleport.dll', 'Gamesave.wav', 'manbo.wav']],
    ['SSMP', ['BouncyCastle.Cryptography.dll', 'SSMP.deps.json', 'SSMP.dll', 'SSMP.pdb', 'SSMP.xml']],
  ]) {
    const expected = payload.map(file => [file, `BepInEx/plugins/${folder}/${file}`])
    await checkCopies([...payload, 'manifest.json'], expected)
    await checkCopies([...payload].reverse(), expected)
  }
})

test('version wrappers, optional saves and OS metadata do not change the deployed payload', async () => {
  const files = ['AnySilkBoss.dll', 'Audio/track.flac']
  const prefix = 'AnySilkBoss-v0.2.2/AnySilkBoss/'
  await checkCopies([
    ...files.map(file => prefix + file), 'AnySilkBoss-v0.2.2/user4.dat', 'AnySilkBoss-v0.2.2/说明.txt',
    '__MACOSX/._manifest.json', prefix + '.DS_Store', prefix + 'Thumbs.db', 'preview.png',
  ], files.map(file => [prefix + file, 'BepInEx/plugins/AnySilkBoss/' + file]))
  await checkCopies(['PantheonOfPharloom.dll', 'user3.dat'], [
    ['PantheonOfPharloom.dll', 'BepInEx/plugins/PantheonOfPharloom.dll'],
  ])
})

test('patcher and config assets are routed independently, including a patcher-only release', async () => {
  const files = ['patchers/SilksongPrepatcher.dll', 'plugins/PrepatcherPlugin.dll', 'config/BenchScan/previews/bench.png']
  for (const prefix of ['', 'Release/BepInEx/']) {
    await checkCopies(files.map(file => prefix + file), files.map(file => [prefix + file, 'BepInEx/' + file]))
  }
  await checkCopies([files[0]], [[files[0], 'BepInEx/' + files[0]]])
})

test('flat plugins get independent language folders and explicit translations take precedence over loose mirrors', async () => {
  for (const name of ['DebugMod', 'Benchwarp']) {
    const dll = `plugins/${name}.dll`
    const lang = 'plugins/languages/en.json'
    const files = [dll, 'languages/en.json', lang, 'CHANGES.md']
    const expected = [[dll, `BepInEx/plugins/${name}/${name}.dll`], [lang, `BepInEx/plugins/${name}/languages/en.json`]]
    await checkCopies(files, expected)
    await checkCopies([...files].reverse(), expected)
  }
})

test('sibling plugin modules keep their own folders, config data and icons', async () => {
  const payload = ['MyMod/MyMod.dll', 'MyMod/icon.png', 'MyMod/config/balance.json',
    'MyMod.Tools/MyMod.Tools.dll', 'MyMod.Tools/languages/en.json']
  await checkCopies(['manifest.json', ...payload], payload.map(file => [file, 'BepInEx/plugins/' + file]))
})

test('unsafe paths and case-insensitive destination collisions cannot be installed', async () => {
  for (const entry of ['../outside.dll', 'BepInEx/plugins/../../outside.dll', 'C:\\outside.dll', '/outside.dll', 'BepInEx/plugins/CON.dll', 'BepInEx/plugins/Foo.dll:alternate', 'BepInEx/plugins/foo.DLL']) {
    const files = ['BepInEx/plugins/Foo.dll', entry]
    assert.equal((await testPlugin(files, appId)).supported, false, entry)
    await assert.rejects(async () => installPlugin(files), undefined, entry)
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
  const { game, installer } = register({
    path,
    GameStoreHelper: { async findByAppId() { return undefined } },
    fs: { async stat(filename) {
      if (denied && filename === target) throw Object.assign(new Error('access denied'), { code: 'EACCES' })
      const s = await lstat(filename)
      return { isFile: s.isFile(), isDirectory: s.isDirectory(), isSymbolicLink: s.isSymbolicLink() }
    } },
  })
  await assert.rejects(installer.install(files), /游戏目录/)
  writeFileSync(join(root, 'Hollow Knight Silksong.exe'), '')
  await game.setup({ path: root })
  const initial = await installer.install(files)
  assert.equal(initial.instructions.find(i => i.source === cfg).destination, 'BepInEx/config/SilkTools.cfg')
  mkdirSync(dirname(target), { recursive: true })
  writeFileSync(target, 'player setting')
  const update = await installer.install(files)
  assert.deepEqual(update.instructions.map(i => i.source), [dll, 'config/previews/bench.png'])
  assert.equal(readFileSync(target, 'utf8'), 'player setting')
  denied = true
  await assert.rejects(installer.install(files), /配置路径/)
})

test('copy instructions can be applied, updated and removed independently of other files', async t => {
  const game = mkdtempSync(join(tmpdir(), 'silksong-extension-'))
  t.after(() => rmSync(game, { recursive: true, force: true }))
  function write(path, contents) {
    const absolute = join(game, path)
    mkdirSync(dirname(absolute), { recursive: true })
    writeFileSync(absolute, contents)
  }

  const otherPlugin = 'BepInEx/plugins/OtherMod.dll'
  const playerConfig = 'BepInEx/config/SilkTools.cfg'
  write(otherPlugin, 'independent plugin')
  const payload = ['plugins/SilkTools/SilkTools.dll', 'plugins/SilkTools/assets/sprites.bundle']
  const { instructions } = await installPlugin(payload)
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
