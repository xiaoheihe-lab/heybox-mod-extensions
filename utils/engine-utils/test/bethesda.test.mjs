import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import {
  analyzePluginLoadOrder,
  autoSortPlugins,
  backdateVanillaArchives,
  buildBareXsePluginInstructions,
  buildBethesdaCustomRootInstructions,
  buildBethesdaDataInstructions,
  buildEnbInstructions,
  buildRootInjectorInstructions,
  buildScriptExtenderInstructions,
  computeArchiveFilesFingerprint,
  createBethesdaModTypeIds,
  createScriptExtenderRequirementSupport,
  detectBethesdaStore,
  detectInstalledScriptExtenderDlls,
  ensureBethesdaArchiveInvalidation,
  expandWindowsEnvVars,
  findBethesdaDataRoots,
  gameVersionsMatch,
  getArchiveInvalidationStatus,
  isBareXsePluginArchive,
  isBethesdaDataArchive,
  isEnbArchive,
  isRootInjectorArchive,
  isScriptExtenderArchive,
  mergeBethesdaIni,
  needsScriptExtender,
  parseBethesdaPluginBuffer,
  parseLoadOrderTxt,
  parsePeFileVersionBuffer,
  parsePluginsTxt,
  patchIni,
  readDiskPluginOrder,
  readNativePlugins,
  readPeFileVersion,
  registerBethesdaInstallers,
  registerBethesdaTools,
  resolveBethesdaFomodDependencies,
  resolveLocalAppDataDir,
  resolveMyGamesDir,
  serializePluginsTxt,
  shouldPromptBethesdaArchiveRoot,
  transformBethesdaFomodInstructions,
  validatePluginOrder,
  writeBethesdaPluginLists,
} from '../dist/bethesda/index.js'

function buildSyntheticTes4Plugin({
  flags = 0,
  formVersion = 44,
  numRecords = 5,
  author = 'Author',
  description = 'Test Plugin',
  masters = [],
} = {}) {
  const subrecords = []
  const pushSub = (type, payload) => {
    const hdr = Buffer.alloc(6)
    hdr.write(type, 0, 4, 'ascii')
    hdr.writeUInt16LE(payload.length, 4)
    subrecords.push(hdr, payload)
  }

  const hedr = Buffer.alloc(12)
  hedr.writeFloatLE(1.7, 0)
  hedr.writeUInt32LE(numRecords, 4)
  hedr.writeUInt32LE(0x800, 8)
  pushSub('HEDR', hedr)

  if (author) pushSub('CNAM', Buffer.from(`${author}\0`, 'utf8'))
  if (description) pushSub('SNAM', Buffer.from(`${description}\0`, 'utf8'))
  for (const master of masters) {
    pushSub('MAST', Buffer.from(`${master}\0`, 'utf8'))
    pushSub('DATA', Buffer.alloc(8))
  }

  const data = Buffer.concat(subrecords)
  const header = Buffer.alloc(24)
  header.write('TES4', 0, 4, 'ascii')
  header.writeUInt32LE(data.length, 4)
  header.writeUInt32LE(flags, 8)
  header.writeUInt32LE(0, 12)
  header.writeUInt32LE(0, 16)
  header.writeUInt16LE(formVersion, 20)
  header.writeUInt16LE(0, 22)
  return Buffer.concat([header, data])
}

function buildSyntheticPeWithVersion(major, minor, build, revision) {
  const buf = Buffer.alloc(0x600)
  // DOS header
  buf.write('MZ', 0, 2, 'ascii')
  const peOffset = 0x80
  buf.writeUInt32LE(peOffset, 0x3c)
  // PE signature + COFF header
  buf.write('PE\0\0', peOffset, 4, 'ascii')
  buf.writeUInt16LE(1, peOffset + 6) // NumberOfSections = 1
  const optSize = 240 // PE32+
  buf.writeUInt16LE(optSize, peOffset + 20)
  const optOffset = peOffset + 24
  buf.writeUInt16LE(0x20b, optOffset) // PE32+
  // DataDirectory[2] = Resource Directory at optOffset + 112 + 16
  const rsrcRva = 0x2000
  const rsrcRaw = 0x200
  const rsrcSize = 0x200
  buf.writeUInt32LE(rsrcRva, optOffset + 112 + 16)
  buf.writeUInt32LE(rsrcSize, optOffset + 112 + 20)

  // Section header (.rsrc)
  const secOffset = optOffset + optSize
  buf.write('.rsrc\0\0\0', secOffset, 8, 'ascii')
  buf.writeUInt32LE(rsrcSize, secOffset + 8)
  buf.writeUInt32LE(rsrcRva, secOffset + 12)
  buf.writeUInt32LE(rsrcSize, secOffset + 16)
  buf.writeUInt32LE(rsrcRaw, secOffset + 20)

  // Resource tree inside rsrcRaw:
  // Level 1 dir at +0x00 (1 id entry: id=16 RT_VERSION -> dir at +0x20)
  buf.writeUInt16LE(1, rsrcRaw + 0x00 + 14)
  buf.writeUInt32LE(16, rsrcRaw + 0x00 + 16)
  buf.writeUInt32LE((0x80000000 | 0x20) >>> 0, rsrcRaw + 0x00 + 20)
  // Level 2 dir at +0x20 (1 id entry: id=1 -> dir at +0x40)
  buf.writeUInt16LE(1, rsrcRaw + 0x20 + 14)
  buf.writeUInt32LE(1, rsrcRaw + 0x20 + 16)
  buf.writeUInt32LE((0x80000000 | 0x40) >>> 0, rsrcRaw + 0x20 + 20)
  // Level 3 dir at +0x40 (1 id entry: lang=1033 -> data entry at +0x60)
  buf.writeUInt16LE(1, rsrcRaw + 0x40 + 14)
  buf.writeUInt32LE(1033, rsrcRaw + 0x40 + 16)
  buf.writeUInt32LE(0x60, rsrcRaw + 0x40 + 20)
  // IMAGE_RESOURCE_DATA_ENTRY at +0x60 -> data at RVA rsrcRva + 0x80
  buf.writeUInt32LE(rsrcRva + 0x80, rsrcRaw + 0x60)
  buf.writeUInt32LE(0x40, rsrcRaw + 0x60 + 4)
  // VS_FIXEDFILEINFO at +0x80
  const verPos = rsrcRaw + 0x80
  buf.writeUInt32LE(0xfeef04bd, verPos)
  buf.writeUInt32LE(((major & 0xffff) << 16) | (minor & 0xffff), verPos + 8)
  buf.writeUInt32LE(((build & 0xffff) << 16) | (revision & 0xffff), verPos + 12)
  return buf
}

const FO4_PROFILE = {
  steamAppId: 377160,
  name: 'Fallout 4',
  shortName: 'Fallout 4',
  nexusGameDomainName: 'fallout4',
  executable: 'Fallout4.exe',
  myGamesFolder: 'Fallout4',
  localAppDataFolder: 'Fallout4',
  storeFolderOverrides: {
    epic: { myGamesFolder: 'Fallout4 EPIC', localAppDataFolder: 'Fallout4 EPIC' },
    xbox: { myGamesFolder: 'Fallout4 MS', localAppDataFolder: 'Fallout4 MS' },
  },
  envDocumentsKey: 'FALLOUT4_DOCUMENTS_ROOT',
  envLocalAppDataKey: 'FALLOUT4_LOCALAPPDATA_ROOT',
  archiveInvalidationIni: 'Fallout4Custom.ini',
  prefsIni: 'Fallout4Prefs.ini',
  mergeableIniNames: ['Fallout4Custom.ini', 'Fallout4.ini', 'Fallout4Prefs.ini'],
  pluginTxtFormat: 'fallout4',
  cccFile: 'Fallout4.ccc',
  nativePlugins: ['fallout4.esm', 'dlcrobot.esm', 'dlcworkshop01.esm'],
  nativePluginPatterns: [/^cc[a-z0-9_]+\.es[lm]$/i],
  supportsEsl: true,
  maxFullPlugins: 254,
  maxLightPlugins: 4096,
  archiveExtension: '.ba2',
  vanillaArchivePrefixes: ['fallout4 - ', 'dlcrobot - '],
  scriptExtender: {
    id: 'f4se',
    name: 'Fallout 4 Script Extender (F4SE)',
    shortName: 'F4SE',
    loaderExe: 'f4se_loader.exe',
    dllPrefix: 'f4se_',
    dataFolder: 'F4SE',
    fomodTag: 'f4se',
    website: 'https://f4se.silverlock.org/',
  },
  ignoreConflictFilenames: ['PersistantSubgraphInfoAndOffsetData.txt'],
  tools: [],
}

const SKYRIM_SE_PROFILE = {
  ...FO4_PROFILE,
  steamAppId: 489830,
  name: 'Skyrim Special Edition',
  shortName: 'Skyrim SE',
  nexusGameDomainName: 'skyrimspecialedition',
  executable: 'SkyrimSE.exe',
  myGamesFolder: 'Skyrim Special Edition',
  localAppDataFolder: 'Skyrim Special Edition',
  storeFolderOverrides: {
    gog: { myGamesFolder: 'Skyrim Special Edition GOG', localAppDataFolder: 'Skyrim Special Edition GOG' },
  },
  envDocumentsKey: 'SKYRIMSE_DOCUMENTS_ROOT',
  envLocalAppDataKey: 'SKYRIMSE_LOCALAPPDATA_ROOT',
  archiveInvalidationIni: 'Skyrim.ini',
  prefsIni: 'SkyrimPrefs.ini',
  mergeableIniNames: ['SkyrimCustom.ini', 'Skyrim.ini', 'SkyrimPrefs.ini'],
  cccFile: 'Skyrim.ccc',
  nativePlugins: ['skyrim.esm', 'update.esm', 'dawnguard.esm', 'hearthfires.esm', 'dragonborn.esm'],
  minPluginRevision: 44,
  archiveExtension: '.bsa',
  vanillaArchivePrefixes: ['skyrim - '],
  scriptExtender: {
    id: 'skse64',
    name: 'Skyrim Script Extender 64 (SKSE64)',
    shortName: 'SKSE64',
    loaderExe: 'skse64_loader.exe',
    dllPrefix: 'skse64_',
    dataFolder: 'SKSE',
    fomodTag: 'skse',
    website: 'https://skse.silverlock.org/',
  },
  ignoreConflictFilenames: [],
}

const SKYRIM_LE_PROFILE = {
  ...SKYRIM_SE_PROFILE,
  steamAppId: 72850,
  name: 'The Elder Scrolls V: Skyrim',
  shortName: 'Skyrim LE',
  nexusGameDomainName: 'skyrim',
  executable: 'TESV.exe',
  myGamesFolder: 'Skyrim',
  localAppDataFolder: 'Skyrim',
  envDocumentsKey: 'SKYRIM_DOCUMENTS_ROOT',
  envLocalAppDataKey: 'SKYRIM_LOCALAPPDATA_ROOT',
  requireEnableFileSelection: true,
  pluginTxtFormat: 'original',
  cccFile: undefined,
  nativePlugins: ['skyrim.esm', 'update.esm'],
  nativePluginPatterns: [],
  supportsEsl: false,
  maxFullPlugins: 255,
  maxLightPlugins: 0,
  minPluginRevision: undefined,
  scriptExtender: {
    id: 'skse',
    name: 'Skyrim Script Extender (SKSE)',
    shortName: 'SKSE',
    loaderExe: 'skse_loader.exe',
    dllPrefix: 'skse_',
    dataFolder: 'SKSE',
    fomodTag: 'skse',
    website: 'https://skse.silverlock.org/',
  },
}

test('peVersion extracts PE32+ FileVersion and detects xSE runtime DLL compatibility', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'bethesda-pe-'))
  try {
    const peBuf = buildSyntheticPeWithVersion(1, 6, 1170, 0)
    assert.equal(parsePeFileVersionBuffer(peBuf), '1.6.1170.0')
    const exePath = path.join(dir, 'SkyrimSE.exe')
    await fs.writeFile(exePath, peBuf)
    assert.equal(await readPeFileVersion(exePath), '1.6.1170.0')

    await fs.writeFile(path.join(dir, 'skse64_1_6_1170.dll'), 'stub')
    await fs.writeFile(path.join(dir, 'skse64_steam_loader.dll'), 'stub')
    const dlls = await detectInstalledScriptExtenderDlls(dir, 'skse64_')
    assert.deepEqual(dlls, [{ dllName: 'skse64_1_6_1170.dll', targetGameVersion: '1.6.1170' }])
    assert.equal(gameVersionsMatch('1.6.1170.0', '1.6.1170'), true)
    assert.equal(gameVersionsMatch('1.6.1170.0', '1.5.97'), false)
  } finally {
    await fs.rm(dir, { recursive: true, force: true })
  }
})

test('TES4 plugin parser reads flags, form version, masters, and dummy status', () => {
  const espfe = buildSyntheticTes4Plugin({
    flags: 0x0200, // light only (ESL-flagged ESP)
    formVersion: 44,
    numRecords: 12,
    author: 'Modder',
    description: 'Light ESP',
    masters: ['Skyrim.esm', 'Update.esm'],
  })
  const parsed = parseBethesdaPluginBuffer(espfe, 'MyLightMod.esp', true)
  assert.equal(parsed.isMaster, false)
  assert.equal(parsed.isLight, true)
  assert.equal(parsed.formVersion, 44)
  assert.equal(parsed.isDummy, false)
  assert.deepEqual(parsed.masterList, ['Skyrim.esm', 'Update.esm'])

  // Oldrim Form 43 plugin on Skyrim SE
  const oldrim = buildSyntheticTes4Plugin({ flags: 0, formVersion: 43, numRecords: 0, masters: ['Skyrim.esm'] })
  const parsedOld = parseBethesdaPluginBuffer(oldrim, 'OldMod.esp', true)
  assert.equal(parsedOld.formVersion, 43)
  assert.equal(parsedOld.isDummy, true)

  // Invalid buffer gracefully degrades to extension defaults
  const broken = parseBethesdaPluginBuffer(Buffer.from('NOT_TES4'), 'Broken.esm', true)
  assert.equal(broken.parseFailed, true)
  assert.equal(broken.isMaster, true)
})

test('INI patcher, Archive Invalidation, vanilla backdating, and FileMerge work cleanly', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'bethesda-ini-'))
  const oldDocs = process.env.SKYRIM_DOCUMENTS_ROOT
  process.env.SKYRIM_DOCUMENTS_ROOT = path.join(dir, 'Docs')
  try {
    const patched = patchIni('; comment\r\n[General]\r\nsLanguage=ENGLISH\r\n', [
      { section: 'Archive', key: 'bInvalidateOlderFiles', value: '1' },
      { section: 'Archive', key: 'sResourceDataDirsFinal', value: '' },
    ])
    assert.match(patched, /; comment/)
    assert.match(patched, /\[Archive\]\r\nbInvalidateOlderFiles=1\r\nsResourceDataDirsFinal=/)

    const beforeStatus = await getArchiveInvalidationStatus(SKYRIM_LE_PROFILE, dir)
    assert.equal(beforeStatus.enabled, false)
    assert.equal(beforeStatus.missingKeys.length, 3)

    const result = await ensureBethesdaArchiveInvalidation(SKYRIM_LE_PROFILE, dir)
    assert.equal(result.updated, true)
    const afterStatus = await getArchiveInvalidationStatus(SKYRIM_LE_PROFILE, dir)
    assert.equal(afterStatus.enabled, true)
    const prefsText = await fs.readFile(result.prefsPath, 'utf8')
    assert.match(prefsText, /bEnableFileSelection=1/)

    // Backdate only vanilla BSA, never mod BSA
    const dataDir = path.join(dir, 'Data')
    await fs.mkdir(dataDir, { recursive: true })
    const vanillaBsa = path.join(dataDir, 'Skyrim - Textures.bsa')
    const modBsa = path.join(dataDir, 'CoolMod.bsa')
    await fs.writeFile(vanillaBsa, 'bsa')
    await fs.writeFile(modBsa, 'bsa')
    const modMtimeBefore = (await fs.stat(modBsa)).mtimeMs
    const count = await backdateVanillaArchives(SKYRIM_LE_PROFILE, dir)
    assert.equal(count, 1)
    assert.ok((await fs.stat(vanillaBsa)).mtimeMs <= new Date(2008, 10, 2).getTime())
    assert.equal((await fs.stat(modBsa)).mtimeMs, modMtimeBefore)

    // INI FileMerge preserves player edits and enforces Archive Invalidation
    const baseFile = path.join(dir, 'base.ini')
    const prevFile = path.join(dir, 'prev.ini')
    const liveFile = path.join(dir, 'Fallout4Custom.ini')
    const modA = path.join(dir, 'modA.ini')
    await fs.writeFile(baseFile, '[Display]\r\nfDefaultFOV=80\r\n')
    await fs.writeFile(prevFile, '[Display]\r\nfDefaultFOV=80\r\n')
    await fs.writeFile(liveFile, '[Display]\r\nfDefaultFOV=95\r\n')
    await fs.writeFile(modA, '[Archive]\r\nbInvalidateOlderFiles=0\r\n[General]\r\nbUseCombinedObjects=0\r\n')
    const merged = await mergeBethesdaIni(
      {
        gamePath: dir,
        targetPath: liveFile,
        reason: 'enable',
        baseFile,
        previousFile: prevFile,
        liveFile,
        files: [{ modKey: '1_1', path: modA, metaInfo: {} }],
      },
      FO4_PROFILE,
    )
    assert.match(merged.data, /fDefaultFOV=95/)
    assert.match(merged.data, /bUseCombinedObjects=0/)
    assert.match(merged.data, /bInvalidateOlderFiles=1/)
  } finally {
    if (oldDocs === undefined) delete process.env.SKYRIM_DOCUMENTS_ROOT
    else process.env.SKYRIM_DOCUMENTS_ROOT = oldDocs
    await fs.rm(dir, { recursive: true, force: true })
  }
})

test('plugins.txt & loadorder.txt round-trip for both fallout4 (*) and original (Skyrim LE) formats', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'bethesda-lo-'))
  const oldFo4 = process.env.FALLOUT4_LOCALAPPDATA_ROOT
  const oldLe = process.env.SKYRIM_LOCALAPPDATA_ROOT
  process.env.FALLOUT4_LOCALAPPDATA_ROOT = path.join(dir, 'LocalFo4')
  process.env.SKYRIM_LOCALAPPDATA_ROOT = path.join(dir, 'LocalLe')
  try {
    // Fallout 4 format
    const fo4Game = path.join(dir, 'fo4')
    await fs.mkdir(path.join(fo4Game, 'Data'), { recursive: true })
    await fs.writeFile(path.join(fo4Game, 'Fallout4.ccc'), 'ccBGSFO4001.esl\r\n')
    const natives = await readNativePlugins(FO4_PROFILE, fo4Game)
    assert.ok(natives.includes('fallout4.esm'))
    assert.ok(natives.includes('ccbgsfo4001.esl'))

    const nativeSet = new Set(natives)
    await writeBethesdaPluginLists(
      FO4_PROFILE,
      fo4Game,
      [
        { fileName: 'Fallout4.esm', enabled: true },
        { fileName: 'ccBGSFO4001.esl', enabled: true },
        { fileName: 'ModA.esp', enabled: true },
        { fileName: 'ModB.esp', enabled: false },
      ],
      nativeSet,
    )
    const fo4Text = serializePluginsTxt(
      [
        { fileName: 'Fallout4.esm', enabled: true },
        { fileName: 'ModA.esp', enabled: true },
        { fileName: 'ModB.esp', enabled: false },
      ],
      'fallout4',
      nativeSet,
    )
    assert.doesNotMatch(fo4Text, /Fallout4\.esm/)
    assert.match(fo4Text, /\*ModA\.esp/)
    assert.match(fo4Text, /\r\nModB\.esp\r\n/)

    const diskFo4 = await readDiskPluginOrder(FO4_PROFILE, fo4Game)
    assert.equal(diskFo4.enabledByKey.get('moda.esp'), true)
    assert.equal(diskFo4.enabledByKey.get('modb.esp'), false)

    // Original Skyrim LE format
    const leGame = path.join(dir, 'le')
    await fs.mkdir(path.join(leGame, 'Data'), { recursive: true })
    await fs.writeFile(path.join(leGame, 'Data', 'Skyrim.esm'), 'stub')
    await fs.writeFile(path.join(leGame, 'Data', 'Dawnguard.esm'), 'stub')
    await fs.writeFile(path.join(leGame, 'Data', 'Disabled.esp'), 'stub')
    const leNativeSet = new Set(SKYRIM_LE_PROFILE.nativePlugins)
    await writeBethesdaPluginLists(
      SKYRIM_LE_PROFILE,
      leGame,
      [
        { fileName: 'Skyrim.esm', enabled: true },
        { fileName: 'Dawnguard.esm', enabled: true },
        { fileName: 'Disabled.esp', enabled: false },
      ],
      leNativeSet,
    )
    const lePluginsRaw = await fs.readFile(path.join(dir, 'LocalLe', 'Skyrim', 'plugins.txt'), 'latin1')
    const leLoadOrderRaw = await fs.readFile(path.join(dir, 'LocalLe', 'Skyrim', 'loadorder.txt'), 'utf8')
    assert.deepEqual(parsePluginsTxt(lePluginsRaw, 'original').map((e) => e.fileName), ['Skyrim.esm', 'Dawnguard.esm'])
    assert.deepEqual(parseLoadOrderTxt(leLoadOrderRaw), ['Skyrim.esm', 'Dawnguard.esm', 'Disabled.esp'])
    const m0 = (await fs.stat(path.join(leGame, 'Data', 'Skyrim.esm'))).mtimeMs
    const m1 = (await fs.stat(path.join(leGame, 'Data', 'Dawnguard.esm'))).mtimeMs
    assert.ok(m1 > m0, 'Skyrim LE plugins should have ascending mtimes')
  } finally {
    if (oldFo4 === undefined) delete process.env.FALLOUT4_LOCALAPPDATA_ROOT
    else process.env.FALLOUT4_LOCALAPPDATA_ROOT = oldFo4
    if (oldLe === undefined) delete process.env.SKYRIM_LOCALAPPDATA_ROOT
    else process.env.SKYRIM_LOCALAPPDATA_ROOT = oldLe
    await fs.rm(dir, { recursive: true, force: true })
  }
})

test('plugin diagnostics, validation, and topological auto-sort enforce Bethesda engine rules', () => {
  const records = [
    {
      id: 'native:skyrim.esm',
      fileName: 'Skyrim.esm',
      ownerModKey: '',
      external: true,
      native: true,
      enabled: true,
      ownerEnabled: true,
      existsOnDisk: true,
      header: { fileName: 'Skyrim.esm', isMaster: true, isLight: false, isLocalized: false, isDummy: false, hasMasterFlag: true, hasLightFlag: false, formVersion: 44, author: '', description: '', masterList: [] },
    },
    {
      id: '1_1:patch.esp',
      fileName: 'Patch.esp',
      ownerModKey: '1_1',
      external: false,
      native: false,
      enabled: true,
      ownerEnabled: true,
      existsOnDisk: true,
      header: { fileName: 'Patch.esp', isMaster: false, isLight: true, isLocalized: false, isDummy: false, hasMasterFlag: false, hasLightFlag: true, formVersion: 43, author: '', description: '', masterList: ['Skyrim.esm', 'Core.esp', 'Missing.esm'] },
    },
    {
      id: '2_1:core.esp',
      fileName: 'Core.esp',
      ownerModKey: '2_1',
      external: false,
      native: false,
      enabled: true,
      ownerEnabled: true,
      existsOnDisk: true,
      header: { fileName: 'Core.esp', isMaster: false, isLight: false, isLocalized: false, isDummy: false, hasMasterFlag: false, hasLightFlag: false, formVersion: 44, author: '', description: '', masterList: ['Skyrim.esm'] },
    },
  ]

  const diag = analyzePluginLoadOrder(records, SKYRIM_SE_PROFILE)
  assert.equal(diag.get('native:skyrim.esm').indexLabel, '00')
  assert.equal(diag.get('1_1:patch.esp').indexLabel, 'FE 000')
  assert.equal(diag.get('2_1:core.esp').indexLabel, '01')
  assert.match(diag.get('1_1:patch.esp').warning, /缺少前置：Missing\.esm/)
  assert.match(diag.get('1_1:patch.esp').warning, /必须排在 Core\.esp 之后/)
  assert.match(diag.get('1_1:patch.esp').warning, /Form 43/)

  assert.throws(() => validatePluginOrder([
    { fileName: 'Skyrim.esm', enabled: true, native: true, isMaster: true, masterList: [] },
    { fileName: 'Normal.esp', enabled: true, native: false, isMaster: false, masterList: [] },
    { fileName: 'LateMaster.esm', enabled: true, native: false, isMaster: true, masterList: [] },
  ]), /不能排在普通 ESP 插件之后/)

  assert.throws(() => validatePluginOrder([
    { fileName: 'Skyrim.esm', enabled: true, native: true, isMaster: true, masterList: [] },
    { fileName: 'Patch.esp', enabled: true, native: false, isMaster: false, masterList: ['Core.esp'] },
    { fileName: 'Core.esp', enabled: true, native: false, isMaster: false, masterList: [] },
  ]), /必须排在 Core\.esp 之后/)

  const sorted = autoSortPlugins([
    { fileName: 'Patch.esp', native: false, isMaster: false, masterList: ['Core.esp', 'Lib.esm'] },
    { fileName: 'Core.esp', native: false, isMaster: false, masterList: ['Lib.esm'] },
    { fileName: 'Lib.esm', native: false, isMaster: true, masterList: ['Skyrim.esm'] },
    { fileName: 'Skyrim.esm', native: true, isMaster: true, masterList: [] },
  ], ['skyrim.esm'])
  assert.deepEqual(sorted.map((p) => p.fileName), ['Skyrim.esm', 'Lib.esm', 'Core.esp', 'Patch.esp'])
})

test('Bethesda archive installers route xSE, ENB, Root Injector, Bare xSE Plugin, Data, Multi-Variant, and FOMOD', async () => {
  // 1. Script Extender
  const f4seFiles = [
    'f4se_0_7_2/f4se_loader.exe',
    'f4se_0_7_2/f4se_1_10_984.dll',
    'f4se_0_7_2/Data/Scripts/Actor.pex',
    'f4se_0_7_2/src/f4se/main.cpp',
    'f4se_0_7_2/f4se_readme.txt',
  ]
  assert.equal(isScriptExtenderArchive(f4seFiles, FO4_PROFILE), true)
  const f4seInst = buildScriptExtenderInstructions(f4seFiles, FO4_PROFILE)
  assert.deepEqual(f4seInst.map((i) => i.destination), [
    'f4se_loader.exe',
    'f4se_1_10_984.dll',
    'Data/Scripts/Actor.pex',
  ])

  // 2. ENB WrapperVersion preference
  const enbFiles = [
    'WrapperVersion/d3d11.dll',
    'WrapperVersion/d3dcompiler_46e.dll',
    'WrapperVersion/enbseries.ini',
    'InjectorVersion/ENBInjector.exe',
  ]
  assert.equal(isEnbArchive(enbFiles), true)
  const enbInst = buildEnbInstructions(enbFiles, FO4_PROFILE)
  assert.deepEqual(enbInst.map((i) => i.destination), ['d3d11.dll', 'd3dcompiler_46e.dll', 'enbseries.ini'])
  assert.equal(enbInst[2].verification, 'exists')

  // 3. Root Injector with mixed Root/ and Data/
  const rootFiles = [
    'EngineFixes/Root/d3dx9_42.dll',
    'EngineFixes/Root/tbb.dll',
    'EngineFixes/Data/SKSE/Plugins/EngineFixes.dll',
  ]
  assert.equal(isRootInjectorArchive(rootFiles, SKYRIM_SE_PROFILE), true)
  const rootInst = buildRootInjectorInstructions(rootFiles, SKYRIM_SE_PROFILE)
  assert.deepEqual(rootInst.map((i) => i.destination), [
    'd3dx9_42.dll',
    'tbb.dll',
    'Data/SKSE/Plugins/EngineFixes.dll',
  ])

  // Nested `root` folder inside Data/ or stop folders (e.g. tree root meshes/textures) must NOT trigger Root Injector
  const treeRootMod = [
    'Data/MyTrees.esp',
    'Data/meshes/landscape/trees/root/tree_root01.nif',
    'Data/textures/clutter/root/root.dds',
  ]
  assert.equal(isRootInjectorArchive(treeRootMod, SKYRIM_SE_PROFILE), false)
  assert.equal(isBethesdaDataArchive(treeRootMod, SKYRIM_SE_PROFILE), true)
  assert.deepEqual(
    buildBethesdaDataInstructions(treeRootMod, SKYRIM_SE_PROFILE).map((i) => i.destination),
    [
      'Data/MyTrees.esp',
      'Data/meshes/landscape/trees/root/tree_root01.nif',
      'Data/textures/clutter/root/root.dds',
    ],
  )
  assert.equal(isRootInjectorArchive(['meshes/root/bark.nif', 'textures/root/bark.dds'], SKYRIM_SE_PROFILE), false)
  assert.equal(isRootInjectorArchive(['Data/root/custom.nif'], SKYRIM_SE_PROFILE), false)

  // 4. Bare xSE Plugin
  const bareXse = ['Plugins/MyTweaks.dll', 'Plugins/MyTweaks.toml']
  assert.equal(isBareXsePluginArchive(bareXse, SKYRIM_SE_PROFILE), true)
  assert.deepEqual(
    buildBareXsePluginInstructions(bareXse, SKYRIM_SE_PROFILE).map((i) => i.destination),
    ['Data/SKSE/Plugins/MyTweaks.dll', 'Data/SKSE/Plugins/MyTweaks.toml'],
  )

  // 5. Standard Data mod + Fallout 4 ignoreConflictFilename
  const dataFiles = [
    'CoolMod v1/Data/CoolMod.esp',
    'CoolMod v1/Data/meshes/weapon.nif',
    'CoolMod v1/Data/PersistantSubgraphInfoAndOffsetData.txt',
    'CoolMod v1/Fallout4Custom.ini',
    '__MACOSX/._CoolMod.esp',
  ]
  assert.equal(isBethesdaDataArchive(dataFiles, FO4_PROFILE), true)
  const dataInst = buildBethesdaDataInstructions(dataFiles, FO4_PROFILE, { myGamesDir: 'C:/Docs/My Games/Fallout4' })
  assert.equal(dataInst.find((i) => i.destination === 'Data/CoolMod.esp')?.source, 'CoolMod v1/Data/CoolMod.esp')
  assert.equal(
    dataInst.find((i) => i.destination === 'Data/PersistantSubgraphInfoAndOffsetData.txt')?.conflictPolicy,
    'overwrite',
  )
  assert.equal(
    dataInst.find((i) => i.source === 'CoolMod v1/Fallout4Custom.ini')?.destination,
    path.join('C:/Docs/My Games/Fallout4', 'Fallout4Custom.ini'),
  )

  // 6. Multi-variant sibling Data roots
  const multiFiles = [
    'Option A 2K/Data/textures/a.dds',
    'Option B 4K/Data/textures/a.dds',
  ]
  const roots = findBethesdaDataRoots(multiFiles, SKYRIM_SE_PROFILE)
  assert.equal(roots.length, 2)
  assert.deepEqual(roots.map((r) => r.label), ['Option A 2K', 'Option B 4K'])
  const chosenB = buildBethesdaDataInstructions(multiFiles, SKYRIM_SE_PROFILE, { selectedPrefix: roots[1].prefixSegments })
  assert.deepEqual(chosenB, [{ type: 'copy', source: 'Option B 4K/Data/textures/a.dds', destination: 'Data/textures/a.dds' }])

  // 7. FOMOD transform prevents double Data/Data/ and routes root/INI files
  const transformed = transformBethesdaFomodInstructions(
    [
      { type: 'copy', source: '00 Core/Mod.esp', destination: 'Mod.esp' },
      { type: 'copy', source: '01 Data/Data/meshes/x.nif', destination: 'Data/meshes/x.nif' },
      { type: 'copy', source: '02 ENB/enbseries.ini', destination: 'enbseries.ini' },
      { type: 'copy', source: '03 INI/Fallout4Custom.ini', destination: 'Fallout4Custom.ini' },
      { type: 'attribute', key: 'fomod', value: { configHash: 'abc' } },
    ],
    FO4_PROFILE,
    'C:/Docs/My Games/Fallout4',
  )
  assert.equal(transformed[0].destination, 'Data/Mod.esp')
  assert.equal(transformed[1].destination, 'Data/meshes/x.nif')
  assert.equal(transformed[2].destination, 'enbseries.ini')
  assert.equal(transformed[3].destination, path.join('C:/Docs/My Games/Fallout4', 'Fallout4Custom.ini'))
  assert.equal(transformed[4].type, 'attribute')

  // 8. FOMOD live dependency resolver (Active / Inactive / Missing + PE gameVersion + SKSE version)
  const gameDir = await fs.mkdtemp(path.join(os.tmpdir(), 'bethesda-fomod-deps-'))
  const oldLocal = process.env.SKYRIMSE_LOCALAPPDATA_ROOT
  process.env.SKYRIMSE_LOCALAPPDATA_ROOT = path.join(gameDir, 'Local')
  try {
    await fs.mkdir(path.join(gameDir, 'Data'), { recursive: true })
    await fs.writeFile(path.join(gameDir, 'SkyrimSE.exe'), buildSyntheticPeWithVersion(1, 6, 1170, 0))
    await fs.writeFile(path.join(gameDir, 'skse64_loader.exe'), buildSyntheticPeWithVersion(0, 2, 2, 6))
    await fs.writeFile(path.join(gameDir, 'Data', 'Skyrim.esm'), 'stub')
    await fs.writeFile(path.join(gameDir, 'Data', 'Enabled.esp'), 'stub')
    await fs.writeFile(path.join(gameDir, 'Data', 'Disabled.esp'), 'stub')
    await fs.mkdir(path.join(gameDir, 'Local', 'Skyrim Special Edition'), { recursive: true })
    await fs.writeFile(
      path.join(gameDir, 'Local', 'Skyrim Special Edition', 'plugins.txt'),
      '*Enabled.esp\r\nDisabled.esp\r\n',
      'latin1',
    )
    const deps = await resolveBethesdaFomodDependencies(SKYRIM_SE_PROFILE, gameDir, [
      'Skyrim.esm',
      'Enabled.esp',
      'Disabled.esp',
      'NotHere.esp',
    ])
    assert.equal(deps.files['Skyrim.esm'], 'Active')
    assert.equal(deps.files['Enabled.esp'], 'Active')
    assert.equal(deps.files['Disabled.esp'], 'Inactive')
    assert.equal(deps.files['NotHere.esp'], 'Missing')
    assert.equal(deps.gameVersion, '1.6.1170.0')
    assert.equal(deps.extenderVersions.skse, '2.2.6')
    assert.equal(deps.extenderVersions.fose, '2.2.6')

    // Removing SKSE loader -> extenderVersions must be empty object {} (not undefined) so FOMOD evaluates missing extender as false
    await fs.rm(path.join(gameDir, 'skse64_loader.exe'))
    const depsNoSkse = await resolveBethesdaFomodDependencies(SKYRIM_SE_PROFILE, gameDir, ['Skyrim.esm'])
    assert.deepEqual(depsNoSkse.extenderVersions, {})
    assert.equal(
      expandWindowsEnvVars('%USERPROFILE%\\Documents', { USERPROFILE: 'D:\\Users\\Player' }, 'C:\\Fallback'),
      'D:\\Users\\Player\\Documents',
    )
  } finally {
    if (oldLocal === undefined) delete process.env.SKYRIMSE_LOCALAPPDATA_ROOT
    else process.env.SKYRIMSE_LOCALAPPDATA_ROOT = oldLocal
    await fs.rm(gameDir, { recursive: true, force: true })
  }
})

test('detectBethesdaStore resolves GOG/Epic/Xbox My Games and LocalAppData overrides', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'bethesda-store-'))
  const oldDocs = process.env.SKYRIMSE_DOCUMENTS_ROOT
  const oldLocal = process.env.SKYRIMSE_LOCALAPPDATA_ROOT
  process.env.SKYRIMSE_DOCUMENTS_ROOT = path.join(dir, 'Docs')
  process.env.SKYRIMSE_LOCALAPPDATA_ROOT = path.join(dir, 'Local')
  try {
    await fs.writeFile(path.join(dir, 'goggame-1711230643.info'), '{}')
    assert.equal(await detectBethesdaStore(dir), 'gog')
    assert.equal(
      await resolveMyGamesDir(SKYRIM_SE_PROFILE, dir),
      path.join(dir, 'Docs', 'My Games', 'Skyrim Special Edition GOG'),
    )
    assert.equal(
      await resolveLocalAppDataDir(SKYRIM_SE_PROFILE, dir),
      path.join(dir, 'Local', 'Skyrim Special Edition GOG'),
    )
  } finally {
    if (oldDocs === undefined) delete process.env.SKYRIMSE_DOCUMENTS_ROOT
    else process.env.SKYRIMSE_DOCUMENTS_ROOT = oldDocs
    if (oldLocal === undefined) delete process.env.SKYRIMSE_LOCALAPPDATA_ROOT
    else process.env.SKYRIMSE_LOCALAPPDATA_ROOT = oldLocal
    await fs.rm(dir, { recursive: true, force: true })
  }
})

test('registerBethesdaTools status exposes message, summary, warnings, and attention flag for ModTools UI', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'bethesda-tools-status-'))
  const oldDocs = process.env.FALLOUT4_DOCUMENTS_ROOT
  process.env.FALLOUT4_DOCUMENTS_ROOT = path.join(dir, 'Docs')
  try {
    await fs.writeFile(path.join(dir, 'Fallout4.exe'), buildSyntheticPeWithVersion(1, 10, 984, 0))
    await fs.writeFile(path.join(dir, 'f4se_loader.exe'), buildSyntheticPeWithVersion(0, 7, 2, 0))
    await fs.writeFile(path.join(dir, 'f4se_1_10_163.dll'), 'stub')

    const registeredTools = []
    const runtime = {
      registerExtensionAction() {},
      registerModTool(tool) {
        registeredTools.push(tool)
      },
      api: { loadOrder: { deploy: async () => undefined } },
    }
    const profileWithTool = {
      ...FO4_PROFILE,
      tools: [
        {
          id: 'fo4-bodyslide',
          title: 'BodySlide',
          description: '身形工具',
          candidatePaths: ['Data/Tools/BodySlide/BodySlide x64.exe'],
          relevantFilePattern: /bodyslide/i,
        },
      ],
    }
    registerBethesdaTools(runtime, profileWithTool, async () => dir)
    assert.equal(registeredTools.length, 2)

    const f4seStatus = await registeredTools[0].status({ gamePath: dir, mods: [] })
    assert.equal(f4seStatus.installed, true)
    assert.equal(f4seStatus.message, f4seStatus.summary)
    assert.match(f4seStatus.message, /F4SE/)
    assert.doesNotMatch(f4seStatus.message, /已检测到/)
    assert.equal(f4seStatus.attention, true)
    assert.ok(Array.isArray(f4seStatus.warnings) && f4seStatus.warnings.length >= 2)

    const bodySlideStatus = await registeredTools[1].status({
      gamePath: dir,
      mods: [{ enabled: true, deployedPaths: ['Data/Tools/BodySlide/SliderSets/Outfit.osp'] }],
    })
    assert.equal(bodySlideStatus.installed, false)
    assert.equal(bodySlideStatus.message, '身形工具')
    assert.equal(bodySlideStatus.message, bodySlideStatus.summary)
    assert.equal(bodySlideStatus.attention, true)
    assert.ok(bodySlideStatus.warnings?.length === 1)
  } finally {
    if (oldDocs === undefined) delete process.env.FALLOUT4_DOCUMENTS_ROOT
    else process.env.FALLOUT4_DOCUMENTS_ROOT = oldDocs
    await fs.rm(dir, { recursive: true, force: true })
  }
})

test('conditional xSE prerequisite guard only intercepts Mods deploying xSE DLL plugins when loader is missing', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'bethesda-xse-req-'))
  try {
    const profileWithReq = {
      ...FO4_PROFILE,
      scriptExtender: {
        ...FO4_PROFILE.scriptExtender,
        requirementModId: '138821',
      },
    }
    const modTypes = createBethesdaModTypeIds(profileWithReq.steamAppId)
    const req = createScriptExtenderRequirementSupport(profileWithReq, modTypes, async () => dir)

    assert.equal(req.requirementConfigured, true)
    assert.deepEqual(req.getLocalModFeatures(), [
      { modId: 138821, marked: true, mark: { type: 'prerequisite', label: '前置框架' } },
    ])

    // Regular textures & .esp do NOT require F4SE
    const regularInstructions = [
      { type: 'copy', destination: 'Data/CoolMod.esp' },
      { type: 'copy', destination: 'Data/textures/armor.dds' },
      { type: 'copy', destination: 'Data/F4SE/Plugins/SomePreset.ini' },
    ]
    assert.equal(needsScriptExtender(regularInstructions, profileWithReq), false)
    await req.assertInstalledForInstructions(regularInstructions)

    // F4SE DLL plugins DO require F4SE
    const dllInstructions = [
      { type: 'copy', destination: 'Data/F4SE/Plugins/HighFPSPhysicsFix.dll' },
      { type: 'copy', destination: 'Data/F4SE/Plugins/HighFPSPhysicsFix.ini' },
    ]
    assert.equal(needsScriptExtender(dllInstructions, profileWithReq), true)

    const missing = await req.getRequiredMods()
    assert.equal(missing.installed, false)
    assert.equal(missing.code, 'EXTENSION_REQUIRED_MODS_MISSING')
    assert.equal(missing.requirements[0].modId, '138821')
    assert.equal(missing.requirements[0].openModDetailDialog, false)

    await assert.rejects(
      () => req.assertInstalledForInstructions(dllInstructions),
      (err) => (
        err?.code === 'EXTENSION_REQUIRED_MODS_MISSING'
        && err?.result?.code === 'EXTENSION_REQUIRED_MODS_MISSING'
        && err?.result?.requirements?.[0]?.modId === '138821'
        && err?.result?.requirements?.[0]?.openModDetailDialog === false
      ),
    )

    // Once f4se_loader.exe exists, both getRequiredMods and assertInstalledForInstructions succeed
    await fs.writeFile(path.join(dir, 'f4se_loader.exe'), 'loader')
    const installed = await req.getRequiredMods()
    assert.equal(installed.installed, true)
    assert.deepEqual(installed.requirements, [])
    await req.assertInstalledForInstructions(dllInstructions)

    // Unconfigured profile (e.g. Skyrim SE without requirementModId) never throws
    const noReq = createScriptExtenderRequirementSupport(SKYRIM_SE_PROFILE, createBethesdaModTypeIds(SKYRIM_SE_PROFILE.steamAppId), async () => dir)
    assert.equal(noReq.requirementConfigured, false)
    assert.deepEqual(noReq.getLocalModFeatures(), [])
    await noReq.assertInstalledForInstructions([{ type: 'copy', destination: 'Data/SKSE/Plugins/Foo.dll' }])
  } finally {
    await fs.rm(dir, { recursive: true, force: true })
  }
})

test('non-standard fallback archives trigger interactive archive_root_select, persist attribute, reuse stored root, and handle cancel/headless fallback', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'bethesda-archive-root-'))
  try {
    // 1. Standalone My Games INI should NOT prompt
    assert.equal(shouldPromptBethesdaArchiveRoot(['Fallout4Custom.ini'], FO4_PROFILE, path.join(dir, 'MyGames')), false)
    // 2. Non-standard loose archive SHOULD prompt
    const looseFiles = ['CustomPack/Sub/batch.txt', 'CustomPack/Sub/config.cfg', 'CustomPack/readme.md']
    assert.equal(shouldPromptBethesdaArchiveRoot(looseFiles, FO4_PROFILE, path.join(dir, 'MyGames')), true)

    // 3. Direct custom root builder emits both copy instructions and archiveRoot attribute (with optional selectedFiles subset)
    const built = buildBethesdaCustomRootInstructions(looseFiles, FO4_PROFILE, {
      prefix: 'CustomPack/Sub',
      targetId: 'gameRoot',
    })
    assert.deepEqual(
      built.filter((i) => i.type === 'copy').map((i) => i.destination),
      ['batch.txt', 'config.cfg'],
    )
    const attr = built.find((i) => i.type === 'attribute')
    assert.equal(attr?.key, 'archiveRoot')
    assert.deepEqual(attr?.value, {
      schemaVersion: 1,
      filesFingerprint: computeArchiveFilesFingerprint(looseFiles),
      prefix: 'CustomPack/Sub',
      targetId: 'gameRoot',
    })

    const builtSubset = buildBethesdaCustomRootInstructions(looseFiles, FO4_PROFILE, {
      prefix: 'CustomPack/Sub',
      targetId: 'data',
      selectedFiles: ['CustomPack/Sub/config.cfg'],
    })
    assert.deepEqual(
      builtSubset.filter((i) => i.type === 'copy').map((i) => i.destination),
      ['Data/config.cfg'],
    )
    assert.deepEqual(builtSubset.find((i) => i.type === 'attribute')?.value, {
      schemaVersion: 1,
      filesFingerprint: computeArchiveFilesFingerprint(looseFiles),
      prefix: 'CustomPack/Sub',
      targetId: 'data',
      selectedFiles: ['CustomPack/Sub/config.cfg'],
    })

    // 4. Full installer registration: interactive prompt -> confirm subset -> stored root reuse -> cancel
    const installers = []
    let uiRequestCalls = 0
    let nextUiResponse = {
      requestId: 'req-1',
      action: 'confirm',
      confirmed: true,
      payload: {
        prefix: 'CustomPack/Sub',
        targetId: 'gameRoot',
        selectedFiles: ['CustomPack/Sub/config.cfg'],
      },
    }
    const mockRuntime = {
      api: {
        util: {
          ui: {
            request: async (payload) => {
              uiRequestCalls += 1
              assert.equal(payload.type, 'archive_root_select')
              assert.equal(payload.appid, FO4_PROFILE.steamAppId)
              assert.equal(payload.suggestedPrefix, 'CustomPack')
              // Adapter only registers extra game-specific directories (Data); Game Root is built into the dialog.
              assert.equal(payload.targets.length, 1)
              assert.equal(payload.targets[0].id, 'data')
              return nextUiResponse
            },
          },
        },
      },
      registerModType() {},
      registerInstaller(typeId, priority, testFn, installFn) {
        installers.push({ typeId, priority, testFn, installFn })
      },
    }
    const modTypes = createBethesdaModTypeIds(FO4_PROFILE.steamAppId)
    registerBethesdaInstallers(mockRuntime, FO4_PROFILE, modTypes, async () => dir)
    const rootInstaller = installers.find((i) => i.typeId === modTypes.root)
    assert.ok(rootInstaller)

    const firstRes = await rootInstaller.installFn(looseFiles, dir, { mod: { name: 'Batch Pack' } })
    assert.equal(uiRequestCalls, 1)
    assert.deepEqual(
      firstRes.instructions.filter((i) => i.type === 'copy').map((i) => i.destination),
      ['config.cfg'],
    )
    const savedRoot = firstRes.instructions.find((i) => i.type === 'attribute')?.value
    assert.deepEqual(savedRoot?.selectedFiles, ['CustomPack/Sub/config.cfg'])

    // Re-enabling with storedArchiveRoot silently reuses prefix, targetId, and selectedFiles without prompting again
    const secondRes = await rootInstaller.installFn(looseFiles, dir, {
      mod: { name: 'Batch Pack' },
      storedArchiveRoot: savedRoot,
    })
    assert.equal(uiRequestCalls, 1)
    assert.deepEqual(
      secondRes.instructions.filter((i) => i.type === 'copy').map((i) => i.destination),
      ['config.cfg'],
    )

    // Cancelling dialog throws ARCHIVE_ROOT_CANCELLED
    nextUiResponse = { requestId: 'req-2', action: 'cancel', confirmed: false }
    await assert.rejects(
      () => rootInstaller.installFn(looseFiles, dir, { mod: { name: 'Batch Pack' } }),
      (err) => err?.code === 'ARCHIVE_ROOT_CANCELLED',
    )

    // Headless / unavailable UI falls back cleanly to heuristic Data/ instructions
    nextUiResponse = { requestId: 'req-3', action: 'unavailable', confirmed: false }
    const fallbackRes = await rootInstaller.installFn(looseFiles, dir, {})
    assert.deepEqual(
      fallbackRes.instructions.filter((i) => i.type === 'copy').map((i) => i.destination),
      ['Data/Sub/batch.txt', 'Data/Sub/config.cfg', 'Data/readme.md'],
    )
  } finally {
    await fs.rm(dir, { recursive: true, force: true })
  }
})

test('registerBethesdaTools wires installMod/downloadUrl/tier and respects customExecutablePath', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'bethesda-tools-meta-'))
  try {
    const customExe = path.join(dir, 'CustomTool', 'FO4Edit64.exe')
    await fs.mkdir(path.dirname(customExe), { recursive: true })
    await fs.writeFile(customExe, 'exe')

    const registeredTools = []
    const mockRuntime = {
      api: { loadOrder: { deploy: async () => undefined } },
      registerExtensionAction() {},
      registerModTool(tool) {
        registeredTools.push(tool)
      },
    }
    const profileWithMeta = {
      ...FO4_PROFILE,
      scriptExtender: {
        ...FO4_PROFILE.scriptExtender,
        requirementModId: '138821',
        requirementFileId: '5566',
      },
      tools: [
        {
          id: 'fallout4-fo4edit',
          title: 'FO4Edit',
          description: '冲突排查工具',
          downloadUrl: 'https://github.com/TES5Edit/TES5Edit/releases',
          candidatePaths: ['FO4Edit64.exe'],
        },
      ],
    }

    registerBethesdaTools(mockRuntime, profileWithMeta, async () => dir)
    const f4seTool = registeredTools.find((t) => t.id === 'f4se')
    const xeditTool = registeredTools.find((t) => t.id === 'fallout4-fo4edit')
    assert.equal(f4seTool?.tier, 'core')
    assert.equal(f4seTool?.downloadUrl, 'https://f4se.silverlock.org/')
    assert.deepEqual(f4seTool?.installMod, { source: 'heybox', modId: '138821', fileId: '5566' })

    assert.equal(xeditTool?.tier, 'optional')
    assert.equal(xeditTool?.downloadUrl, 'https://github.com/TES5Edit/TES5Edit/releases')

    const customStatus = await xeditTool.status({ gamePath: dir, mods: [], customExecutablePath: customExe })
    assert.equal(customStatus.installed, true)
    assert.equal(customStatus.executablePath, customExe)

    const customExec = await xeditTool.executable({ gamePath: dir, mods: [], customExecutablePath: customExe })
    assert.equal(customExec.path, customExe)
    assert.equal(customExec.cwd, path.dirname(customExe))
  } finally {
    await fs.rm(dir, { recursive: true, force: true })
  }
})

test('Bethesda Epic platform isolates externalRoots and blocks xSE DLL plugins cleanly', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'bethesda-epic-'))
  try {
    let registeredGame = null
    let registeredInstallers = []
    const epicProfile = {
      ...FO4_PROFILE,
      epicCatalogNamespaces: ['9c1a74145a9145ec803d7452e80819a0'],
      scriptExtender: {
        ...FO4_PROFILE.scriptExtender,
        requirementModId: '138821',
      },
    }
    const mockContext = {
      platform: {
        platform: 'epic',
        instanceKey: 'epic',
        gameKey: '377160',
        gamePath: dir,
      },
      api: {
        util: {
          GameStoreHelper: {
            findByAppId: async () => null,
            findByStore: async () => ({ store: 'epic', appId: '9c1a74145a9145ec803d7452e80819a0', gamePath: dir }),
          },
        },
      },
      registerGame(spec) { registeredGame = spec },
      registerModType() {},
      registerInstaller(id, _p, _t, install) { registeredInstallers.push({ id, install }) },
      registerLoadOrder() {},
      registerExtensionAction() {},
      registerExternalTool() {},
      registerFileMerge() {},
      registerPostInstallerAttributeExtractor() {},
      registerAttributeExtractor() {},
    }

    const { registerBethesdaGame, createScriptExtenderRequirementSupport, createBethesdaModTypeIds } = await import('../dist/bethesda/index.js')
    registerBethesdaGame(mockContext, epicProfile)

    assert.ok(registeredGame, 'should register game')
    assert.deepEqual(
      registeredGame.externalRoots.map((r) => r.subPath),
      ['Fallout4 EPIC', 'Fallout4 EPIC'],
      'Epic instance must only register EPIC external roots',
    )
    assert.equal(registeredGame.localModFeatures, undefined, 'Epic instance should not pin F4SE prerequisite badge')
    assert.equal(await registeredGame.queryPath({ platform: 'epic', gamePath: dir }), dir)

    const modTypes = createBethesdaModTypeIds(epicProfile.steamAppId)
    const epicReq = createScriptExtenderRequirementSupport(
      { ...epicProfile, activeStoreOverride: 'epic' },
      modTypes,
      async () => dir,
    )
    assert.deepEqual(epicReq.getLocalModFeatures(), [])
    const reqStatus = await epicReq.getRequiredMods(dir)
    assert.equal(reqStatus.unsupportedPlatform, 'epic')
    assert.deepEqual(reqStatus.requirements, [])

    await assert.rejects(
      () => epicReq.assertInstalledForInstructions([{ type: 'copy', destination: 'Data/F4SE/Plugins/Buffout4.dll' }]),
      (err) => err?.code === 'EXTENSION_PLATFORM_UNSUPPORTED' && /Epic/.test(String(err?.message)),
    )
  } finally {
    await fs.rm(dir, { recursive: true, force: true })
  }
})
