import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import {
  createBethesdaModTypeIds,
  createScriptExtenderRequirementSupport,
  deserializeBethesdaLoadOrder,
  findIncompatibleDataArchives,
  isBethesdaArchiveCompatible,
  parseBethesdaArchiveHeader,
  parseBethesdaArchiveHeaderBuffer,
  registerBethesdaTools,
} from '../dist/bethesda/index.js'

const require = createRequire(import.meta.url)
const { SKYRIM_SE_PROFILE } = require('../../../dist/SkyrimSE/index.cjs')
const { FALLOUT4_PROFILE } = require('../../../dist/Fallout4/index.cjs')

function makeTes4Plugin({ formVersion = 44, flags = 0, masters = ['Skyrim.esm'] } = {}) {
  const subs = []
  const hedr = Buffer.alloc(12)
  hedr.writeFloatLE(1.7, 0)
  hedr.writeUInt32LE(5, 4)
  hedr.writeUInt32LE(0x800, 8)
  const hedrHdr = Buffer.alloc(6)
  hedrHdr.write('HEDR', 0, 'ascii')
  hedrHdr.writeUInt16LE(hedr.length, 4)
  subs.push(hedrHdr, hedr)

  for (const master of masters) {
    const data = Buffer.from(`${master}\0`, 'utf8')
    const hdr = Buffer.alloc(6)
    hdr.write('MAST', 0, 'ascii')
    hdr.writeUInt16LE(data.length, 4)
    subs.push(hdr, data)
  }

  const body = Buffer.concat(subs)
  const header = Buffer.alloc(24)
  header.write('TES4', 0, 'ascii')
  header.writeUInt32LE(body.length, 4)
  header.writeUInt32LE(flags, 8)
  header.writeUInt16LE(formVersion, 20)
  return Buffer.concat([header, body])
}

function makeBsaHeader(version) {
  const buf = Buffer.alloc(16)
  buf[0] = 0x42 // B
  buf[1] = 0x53 // S
  buf[2] = 0x41 // A
  buf[3] = 0x00 // \0
  buf.writeUInt32LE(version, 4)
  return buf
}

function makeBa2Header(version) {
  const buf = Buffer.alloc(16)
  buf.write('BTDX', 0, 'ascii')
  buf.writeUInt32LE(version, 4)
  return buf
}

test('parseBethesdaArchiveHeaderBuffer parses BSA and BA2 versions and detects invalid headers', () => {
  const bsa104 = parseBethesdaArchiveHeaderBuffer(makeBsaHeader(104), 'Oldrim.bsa')
  assert.deepEqual(bsa104, { fileName: 'Oldrim.bsa', format: 'bsa', version: 104 })

  const bsa105 = parseBethesdaArchiveHeaderBuffer(makeBsaHeader(105), 'SkyrimSE.bsa')
  assert.deepEqual(bsa105, { fileName: 'SkyrimSE.bsa', format: 'bsa', version: 105 })

  const ba2v8 = parseBethesdaArchiveHeaderBuffer(makeBa2Header(8), 'NextGen.ba2')
  assert.deepEqual(ba2v8, { fileName: 'NextGen.ba2', format: 'ba2', version: 8 })

  const broken = parseBethesdaArchiveHeaderBuffer(Buffer.from('NOT_BSA!'), 'Broken.bsa')
  assert.equal(broken.format, 'unknown')
  assert.equal(broken.parseFailed, true)

  assert.equal(isBethesdaArchiveCompatible(bsa105, SKYRIM_SE_PROFILE).compatible, true)
  assert.equal(isBethesdaArchiveCompatible(bsa104, SKYRIM_SE_PROFILE).compatible, false)
  assert.equal(isBethesdaArchiveCompatible(ba2v8, SKYRIM_SE_PROFILE).compatible, false)
  assert.equal(isBethesdaArchiveCompatible(ba2v8, FALLOUT4_PROFILE).compatible, true)
  assert.equal(isBethesdaArchiveCompatible(bsa104, FALLOUT4_PROFILE).compatible, false)
})

test('Skyrim SE load order and SKSE64 tool status flag BSA v104 (LE) and wrong-format BA2 while allowing BSA v105', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'bethesda-bsa-check-'))
  const oldDocs = process.env.SKYRIMSE_DOCUMENTS_ROOT
  const oldLocal = process.env.SKYRIMSE_LOCALAPPDATA_ROOT
  process.env.SKYRIMSE_DOCUMENTS_ROOT = path.join(dir, 'Docs')
  process.env.SKYRIMSE_LOCALAPPDATA_ROOT = path.join(dir, 'Local')

  try {
    const gamePath = path.join(dir, 'Game')
    const dataDir = path.join(gamePath, 'Data')
    await fs.mkdir(dataDir, { recursive: true })
    await fs.writeFile(path.join(gamePath, 'SkyrimSE.exe'), 'stub')
    await fs.writeFile(path.join(gamePath, 'skse64_loader.exe'), 'stub')
    await fs.writeFile(path.join(dataDir, 'Skyrim.esm'), makeTes4Plugin({ formVersion: 44, flags: 1, masters: [] }))
    await fs.writeFile(path.join(dataDir, 'Skyrim - Misc.bsa'), 'vanilla stub should be ignored')

    // Compatible SE mod with BSA v105
    await fs.writeFile(path.join(dataDir, 'GoodSE.esp'), makeTes4Plugin({ formVersion: 44 }))
    await fs.writeFile(path.join(dataDir, 'GoodSE.bsa'), makeBsaHeader(105))
    await fs.writeFile(path.join(dataDir, 'GoodSE - Textures.bsa'), makeBsaHeader(105))

    // Incompatible Skyrim LE mod with BSA v104
    await fs.writeFile(path.join(dataDir, 'OldrimMod.esp'), makeTes4Plugin({ formVersion: 44 }))
    await fs.writeFile(path.join(dataDir, 'OldrimMod.bsa'), makeBsaHeader(104))

    // Standalone incompatible LE archive not tied to a plugin
    await fs.writeFile(path.join(dataDir, 'StandaloneLE.bsa'), makeBsaHeader(104))

    const parsed = await parseBethesdaArchiveHeader(path.join(dataDir, 'OldrimMod.bsa'))
    assert.equal(parsed.format, 'bsa')
    assert.equal(parsed.version, 104)

    const entries = await deserializeBethesdaLoadOrder(
      {
        gamePath,
        mods: [
          { modKey: '1_1', enabled: true, metaInfo: { name: 'Good SE Mod', bethesdaPluginFiles: ['GoodSE.esp'] } },
          { modKey: '2_2', enabled: true, metaInfo: { name: 'Oldrim Mod', bethesdaPluginFiles: ['OldrimMod.esp'] } },
        ],
        savedOrder: [],
      },
      SKYRIM_SE_PROFILE,
    )

    const goodEntry = entries.find((e) => e.id === '1_1:goodse.esp')
    assert.ok(goodEntry)
    assert.equal(goodEntry.warning, undefined)
    assert.equal(Boolean(goodEntry.badges?.some((b) => b.tone === 'danger')), false)

    const badEntry = entries.find((e) => e.id === '2_2:oldrimmod.esp')
    assert.ok(badEntry)
    assert.ok(badEntry.badges?.some((b) => b.tone === 'danger' && b.label.includes('BSA v104')))
    assert.match(String(badEntry.warning || ''), /OldrimMod\.bsa.*BSA v104.*Skyrim LE.*BSA v105/)

    const issues = await findIncompatibleDataArchives(SKYRIM_SE_PROFILE, gamePath)
    assert.deepEqual(
      issues.map((i) => i.header.fileName).sort(),
      ['OldrimMod.bsa', 'StandaloneLE.bsa'],
    )

    // Tool status also surfaces incompatible BSAs
    const registeredTools = new Map()
    const mockRuntime = {
      registerExtensionAction: () => {},
      registerModTool: (reg) => { registeredTools.set(reg.id, reg) },
      api: { loadOrder: { deploy: async () => ({}) } },
    }
    registerBethesdaTools(mockRuntime, SKYRIM_SE_PROFILE, async () => gamePath)
    const skseTool = registeredTools.get('skse64')
    const status = await skseTool.status({ gamePath, mods: [] })
    assert.equal(status.attention, true)
    assert.ok(status.warnings.some((w) => w.includes('OldrimMod.bsa') && w.includes('StandaloneLE.bsa')))
  } finally {
    if (oldDocs === undefined) delete process.env.SKYRIMSE_DOCUMENTS_ROOT
    else process.env.SKYRIMSE_DOCUMENTS_ROOT = oldDocs
    if (oldLocal === undefined) delete process.env.SKYRIMSE_LOCALAPPDATA_ROOT
    else process.env.SKYRIMSE_LOCALAPPDATA_ROOT = oldLocal
    await fs.rm(dir, { recursive: true, force: true })
  }
})

test('createScriptExtenderRequirementSupport supports complex requirementConfig with mutually exclusive modId-fileId groups', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'bethesda-complex-req-'))
  try {
    const profile = {
      ...SKYRIM_SE_PROFILE,
      scriptExtender: {
        ...SKYRIM_SE_PROFILE.scriptExtender,
        requirementConfig: {
          mode: 'complex',
          title: '选择对应平台的 SKSE64',
          groups: [
            {
              id: 'skse64-platform',
              title: '游戏版本 / 平台',
              selectionMode: 'single',
              options: [
                { id: 'steam-ae', modId: '200001', fileId: '300001', label: 'Steam AE 1.6.1170', recommended: true },
                { id: 'steam-se', modId: '200001', fileId: '300002', label: 'Steam SE 1.5.97' },
                { id: 'gog-ae', modId: '200002', fileId: '400001', label: 'GOG AE 1.6.1179' },
              ],
            },
          ],
        },
      },
    }

    const modTypes = createBethesdaModTypeIds(profile.steamAppId)
    const support = createScriptExtenderRequirementSupport(profile, modTypes, async () => dir)
    assert.equal(support.requirementConfigured, true)

    const features = support.getLocalModFeatures()
    assert.deepEqual(features.map((f) => f.modId).sort((a, b) => a - b), [200001, 200002])

    const missing = await support.getRequiredMods(dir)
    assert.equal(missing.code, 'EXTENSION_REQUIRED_MODS_MISSING')
    assert.equal(missing.mode, 'complex')
    assert.equal(missing.requirement.mode, 'complex')
    assert.equal(missing.requirement.groups.length, 1)
    assert.equal(missing.requirement.groups[0].selectionMode, 'single')
    assert.equal(missing.requirement.groups[0].options[0].modId, '200001')
    assert.equal(missing.requirement.groups[0].options[0].fileId, '300001')

    await assert.rejects(
      () => support.assertInstalledForInstructions([
        { type: 'copy', source: 'a.dll', destination: 'Data/SKSE/Plugins/a.dll' },
      ]),
      (err) => err?.code === 'EXTENSION_REQUIRED_MODS_MISSING'
        && err?.result?.mode === 'complex'
        && err?.result?.groups?.[0]?.options?.length === 3,
    )
  } finally {
    await fs.rm(dir, { recursive: true, force: true })
  }
})
