import fs from 'node:fs'
import path from 'node:path'
import { atomicWrite, readText } from './files.js'
import { resolveArchiveInvalidationIniPath, resolveMyGamesDir, resolvePrefsIniPath } from './paths.js'
import type { BethesdaGameProfile, BethesdaMergeContext, BethesdaMergeResult, BethesdaRuntime } from './types.js'

export interface IniChange {
  section: string
  key: string
  value: string | null
}

export function iniKey(section: string, key: string): string {
  return `${section.trim().toLowerCase()}\0${key.trim().toLowerCase()}`
}

export function parseIniValues(text: string): Map<string, IniChange> {
  const values = new Map<string, IniChange>()
  let section = ''
  for (const rawLine of String(text || '').replace(/^\uFEFF/, '').split(/\r?\n/)) {
    const header = /^\s*\[([^\]]+)\]/.exec(rawLine)
    if (header) {
      section = header[1].trim()
      continue
    }
    const pair = /^\s*([^;#=\s][^=]*)=(.*)$/.exec(rawLine)
    if (!pair) continue
    const key = pair[1].trim()
    const value = pair[2].trim()
    values.set(iniKey(section, key), { section, key, value })
  }
  return values
}

/**
 * Patches INI keys while preserving comments, formatting, and unrelated sections.
 */
export function patchIni(text: string, changes: Iterable<IniChange>): string {
  const pending = new Map<string, IniChange>()
  for (const change of changes) {
    pending.set(iniKey(change.section, change.key), {
      section: change.section.trim(),
      key: change.key.trim(),
      value: change.value,
    })
  }
  const output: string[] = []
  const written = new Set<string>()
  let currentSection = ''
  let lastEmittedSection = ''

  const flushSection = () => {
    if (!currentSection) return
    const targetSection = currentSection.toLowerCase()
    for (const [id, change] of pending) {
      if (change.section.toLowerCase() !== targetSection) continue
      if (change.value !== null && !written.has(id)) {
        output.push(`${change.key}=${change.value}`)
      }
      pending.delete(id)
    }
  }

  for (const line of String(text || '').replace(/^\uFEFF/, '').split(/\r?\n/)) {
    const header = /^\s*\[([^\]]+)\]/.exec(line)
    if (header) {
      flushSection()
      currentSection = header[1].trim()
      lastEmittedSection = currentSection
      output.push(line)
      continue
    }
    const pair = /^\s*([^;#=\s][^=]*)=(.*)$/.exec(line)
    if (pair) {
      const id = iniKey(currentSection, pair[1].trim())
      const change = pending.get(id)
      if (change) {
        if (!written.has(id)) {
          if (change.value !== null) output.push(`${pair[1].trim()}=${change.value}`)
          written.add(id)
        }
        pending.delete(id)
        continue
      }
    }
    output.push(line)
  }
  flushSection()

  for (const change of pending.values()) {
    if (change.value === null) continue
    if (lastEmittedSection.toLowerCase() !== change.section.toLowerCase()) {
      if (output.length > 0 && output[output.length - 1] !== '') output.push('')
      output.push(`[${change.section}]`)
      lastEmittedSection = change.section
    }
    output.push(`${change.key}=${change.value}`)
  }

  const trimmed = output.join('\r\n').replace(/^(?:\r\n)+/, '').replace(/(?:\r\n)+$/, '')
  return trimmed ? `${trimmed}\r\n` : ''
}

export interface ArchiveInvalidationStatus {
  enabled: boolean
  iniPath: string
  prefsPath?: string
  missingKeys: string[]
}

export async function getArchiveInvalidationStatus(
  profile: BethesdaGameProfile,
  gamePath?: string,
): Promise<ArchiveInvalidationStatus> {
  const iniPath = await resolveArchiveInvalidationIniPath(profile, gamePath)
  const raw = (await readText(iniPath)) || ''
  const values = parseIniValues(raw)
  const missingKeys: string[] = []

  const invalidate = values.get(iniKey('Archive', 'bInvalidateOlderFiles'))
  if (invalidate?.value !== '1') {
    missingKeys.push(`${profile.archiveInvalidationIni}: [Archive] bInvalidateOlderFiles=1`)
  }
  const dataDirs = values.get(iniKey('Archive', 'sResourceDataDirsFinal'))
  if (!dataDirs || dataDirs.value !== '') {
    missingKeys.push(`${profile.archiveInvalidationIni}: [Archive] sResourceDataDirsFinal=`)
  }

  let prefsPath: string | undefined
  if (profile.requireEnableFileSelection && profile.prefsIni) {
    prefsPath = await resolvePrefsIniPath(profile, gamePath)
    const prefsRaw = (await readText(prefsPath)) || ''
    const prefsValues = parseIniValues(prefsRaw)
    const selection = prefsValues.get(iniKey('Launcher', 'bEnableFileSelection'))
    if (selection?.value !== '1') {
      missingKeys.push(`${profile.prefsIni}: [Launcher] bEnableFileSelection=1`)
    }
  }

  return {
    enabled: missingKeys.length === 0,
    iniPath,
    prefsPath,
    missingKeys,
  }
}

export async function ensureBethesdaArchiveInvalidation(
  profile: BethesdaGameProfile,
  gamePath?: string,
): Promise<{ updated: boolean; iniPath: string; prefsPath?: string }> {
  const iniPath = await resolveArchiveInvalidationIniPath(profile, gamePath)
  const before = (await readText(iniPath)) || ''
  const after = patchIni(before, [
    { section: 'Archive', key: 'bInvalidateOlderFiles', value: '1' },
    { section: 'Archive', key: 'sResourceDataDirsFinal', value: '' },
  ])
  let updated = false
  if (after !== before) {
    await atomicWrite(iniPath, after, 'utf8')
    updated = true
  }

  let prefsPath: string | undefined
  if (profile.requireEnableFileSelection && profile.prefsIni) {
    prefsPath = await resolvePrefsIniPath(profile, gamePath)
    if (prefsPath) {
      const prefsBefore = (await readText(prefsPath)) || ''
      const prefsAfter = patchIni(prefsBefore, [
        { section: 'Launcher', key: 'bEnableFileSelection', value: '1' },
      ])
      if (prefsAfter !== prefsBefore) {
        await atomicWrite(prefsPath, prefsAfter, 'utf8')
        updated = true
      }
    }
  }

  return { updated, iniPath, prefsPath }
}

const ARCHIVE_TARGET_AGE = new Date(2008, 10, 1) // 2008-11-01, matching Vortex gamebryo-archive-invalidation

export function isVanillaBethesdaArchive(profile: BethesdaGameProfile, fileName: string): boolean {
  const lower = fileName.toLowerCase()
  if (!lower.endsWith(profile.archiveExtension)) return false
  return profile.vanillaArchivePrefixes.some((prefix) => lower.startsWith(prefix.toLowerCase()))
}

/**
 * Backdates vanilla `.bsa`/`.ba2` archives so loose mod files are always considered newer.
 * Best-effort: ignores ENOENT/EPERM errors.
 */
export async function backdateVanillaArchives(
  profile: BethesdaGameProfile,
  gamePath: string,
): Promise<number> {
  if (!gamePath || profile.vanillaArchivePrefixes.length === 0) return 0
  const dataDir = path.join(gamePath, 'Data')
  let names: string[] = []
  try {
    names = await fs.promises.readdir(dataDir)
  } catch {
    return 0
  }
  const targetSec = ARCHIVE_TARGET_AGE.getTime() / 1000
  let updated = 0
  for (const name of names) {
    if (!isVanillaBethesdaArchive(profile, name)) continue
    const fullPath = path.join(dataDir, name)
    try {
      const stat = await fs.promises.stat(fullPath)
      if (!stat.isFile() || stat.mtimeMs <= ARCHIVE_TARGET_AGE.getTime()) continue
      await fs.promises.utimes(fullPath, targetSec, targetSec)
      updated += 1
    } catch {
      // Ignore read-only or unavailable archive files
    }
  }
  return updated
}

function hydrateOverrides(raw: unknown): Map<string, IniChange> {
  const map = new Map<string, IniChange>()
  if (!Array.isArray(raw)) return map
  for (const item of raw as IniChange[]) {
    if (!item || typeof item.section !== 'string' || typeof item.key !== 'string') continue
    map.set(iniKey(item.section, item.key), {
      section: item.section,
      key: item.key,
      value: item.value === null ? null : String(item.value),
    })
  }
  return map
}

export async function mergeBethesdaIni(
  context: BethesdaMergeContext,
  profile: BethesdaGameProfile,
): Promise<BethesdaMergeResult> {
  const base = (await readText(context.baseFile)) || ''
  const baseValues = parseIniValues(base)
  const previous = await readText(context.previousFile)
  const live = await readText(context.liveFile)
  const baseOverrides = hydrateOverrides(context.state?.baseOverrides)
  const modOverrides = hydrateOverrides(context.state?.modOverrides)

  if (previous !== undefined && live !== undefined) {
    const oldValues = parseIniValues(previous)
    const newValues = parseIniValues(live)
    for (const id of new Set([...oldValues.keys(), ...newValues.keys()])) {
      const before = oldValues.get(id)
      const after = newValues.get(id)
      if (before?.value === after?.value) continue
      const next: IniChange = after || { section: before!.section, key: before!.key, value: null }
      if (baseValues.has(id) || baseOverrides.has(id) || !before) baseOverrides.set(id, next)
      else modOverrides.set(id, next)
    }
  }

  const contributedIds = new Set<string>()
  const parsedSources = await Promise.all(
    context.files.map(async (source) => {
      const values = parseIniValues((await readText(source.path)) || '')
      for (const id of values.keys()) contributedIds.add(id)
      return values
    }),
  )

  const baseData = patchIni(base, baseOverrides.values())
  let data = baseData
  for (const values of parsedSources) data = patchIni(data, values.values())
  data = patchIni(data, baseOverrides.values())
  const activeModOverrides = [...modOverrides.entries()]
    .filter(([id]) => contributedIds.has(id))
    .map(([, value]) => value)
  data = patchIni(data, activeModOverrides)

  // Always preserve loose-file Archive Invalidation on the primary Archive Invalidation INI.
  if (path.basename(context.targetPath).toLowerCase() === profile.archiveInvalidationIni.toLowerCase()) {
    data = patchIni(data, [
      { section: 'Archive', key: 'bInvalidateOlderFiles', value: '1' },
      { section: 'Archive', key: 'sResourceDataDirsFinal', value: '' },
    ])
  }

  return {
    data,
    baseData,
    state: {
      baseOverrides: [...baseOverrides.values()],
      modOverrides: [...modOverrides.values()],
    },
  }
}

export function registerBethesdaIniMergers(
  runtime: BethesdaRuntime,
  profile: BethesdaGameProfile,
  resolveGamePath: () => Promise<string | undefined>,
): void {
  if (typeof runtime.registerFileMerge !== 'function') return
  const allowedNames = new Set(
    (profile.mergeableIniNames || [profile.archiveInvalidationIni, profile.prefsIni].filter(Boolean) as string[])
      .map((name) => name.toLowerCase()),
  )
  if (allowedNames.size === 0) return

  runtime.registerFileMerge({
    id: `bethesda-ini-${profile.steamAppId}`,
    test: async (targetPath, gamePath) => {
      const baseName = path.basename(targetPath).toLowerCase()
      if (!allowedNames.has(baseName)) return false
      const myGamesDir = await resolveMyGamesDir(profile, gamePath || (await resolveGamePath()))
      return path.dirname(path.resolve(targetPath)).toLowerCase() === path.resolve(myGamesDir).toLowerCase()
    },
    merge: (mergeContext) => mergeBethesdaIni(mergeContext, profile),
  })
}
