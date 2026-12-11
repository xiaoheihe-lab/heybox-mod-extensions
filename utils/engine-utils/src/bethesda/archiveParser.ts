import fs from 'node:fs'
import path from 'node:path'
import { isVanillaBethesdaArchive } from './ini.js'
import type { BethesdaArchiveFormat, BethesdaArchiveHeader, BethesdaGameProfile } from './types.js'

const ARCHIVE_HEADER_BYTES = 8
const ARCHIVE_SCAN_CONCURRENCY = 16

export interface BethesdaArchiveCompatibility {
  compatible: boolean
  badgeLabel?: string
  reason?: string
}

export interface BethesdaArchiveCompatibilityIssue {
  header: BethesdaArchiveHeader
  badgeLabel: string
  reason: string
}

/**
 * Pure-JS Bethesda BSA / BA2 binary header parser (reads only the first 8 bytes, zero native deps).
 * - BSA magic: `BSA\0` + UInt32LE version (103 = Oblivion, 104 = FO3/FNV/Skyrim LE, 105 = Skyrim SE/AE/VR)
 * - BA2 magic: `BTDX` + UInt32LE version (1/7/8 = Fallout 4, 1/2/3 = Starfield)
 */
export function parseBethesdaArchiveHeaderBuffer(
  buf: Buffer,
  fileName: string,
): BethesdaArchiveHeader {
  if (!Buffer.isBuffer(buf) || buf.length < ARCHIVE_HEADER_BYTES) {
    return {
      fileName,
      format: 'unknown',
      version: 0,
      parseFailed: true,
    }
  }

  let format: BethesdaArchiveFormat = 'unknown'
  if (buf[0] === 0x42 && buf[1] === 0x53 && buf[2] === 0x41 && buf[3] === 0x00) {
    format = 'bsa'
  } else if (buf.toString('ascii', 0, 4) === 'BTDX') {
    format = 'ba2'
  }

  if (format === 'unknown') {
    return {
      fileName,
      format: 'unknown',
      version: 0,
      parseFailed: true,
    }
  }

  const version = buf.readUInt32LE(4)
  return {
    fileName,
    format,
    version,
  }
}

export async function parseBethesdaArchiveHeader(filePath: string): Promise<BethesdaArchiveHeader> {
  const fileName = path.basename(filePath)
  try {
    const handle = await fs.promises.open(filePath, 'r')
    try {
      const buf = Buffer.alloc(ARCHIVE_HEADER_BYTES)
      const { bytesRead } = await handle.read(buf, 0, ARCHIVE_HEADER_BYTES, 0)
      return parseBethesdaArchiveHeaderBuffer(buf.subarray(0, bytesRead), fileName)
    } finally {
      await handle.close()
    }
  } catch {
    return {
      fileName,
      format: 'unknown',
      version: 0,
      parseFailed: true,
    }
  }
}

export function describeBethesdaArchiveOrigin(header: BethesdaArchiveHeader): string {
  if (header.format === 'bsa') {
    if (header.version === 103) return '上古卷轴 4 (Oblivion)'
    if (header.version === 104) return '上古卷轴 5 原版 (Skyrim LE) / 辐射 3 / 新维加斯'
    if (header.version === 105) return '上古卷轴 5 特别版 / 周年版 (Skyrim SE/AE)'
  } else if (header.format === 'ba2') {
    if (header.version === 1) return '辐射 4 / 星空 (BA2 v1)'
    if (header.version === 2 || header.version === 3) return '星空 (Starfield)'
    if (header.version === 7 || header.version === 8) return '辐射 4 次世代版 (Fallout 4 Next-Gen)'
  }
  return '其他或未知游戏'
}

export function isBethesdaArchiveCompatible(
  header: BethesdaArchiveHeader,
  profile: BethesdaGameProfile,
): BethesdaArchiveCompatibility {
  const supportedVersions = profile.supportedArchiveVersions
  if (!Array.isArray(supportedVersions) || supportedVersions.length === 0) {
    return { compatible: true }
  }

  const expectedFormat: BethesdaArchiveFormat = profile.archiveExtension === '.bsa' ? 'bsa' : 'ba2'
  const expectedUpper = expectedFormat.toUpperCase()
  const expectedVersionsText = supportedVersions.join('/')

  if (header.parseFailed || header.format === 'unknown') {
    return {
      compatible: false,
      badgeLabel: `${expectedUpper} 头异常`,
      reason: `${header.fileName} 归档头无效或已损坏（${profile.shortName} 需要 ${expectedUpper} v${expectedVersionsText}），加载可能导致游戏闪退`,
    }
  }

  const actualUpper = header.format.toUpperCase()
  if (header.format !== expectedFormat) {
    return {
      compatible: false,
      badgeLabel: `${actualUpper} 格式不兼容`,
      reason: `${header.fileName} 为 ${actualUpper} v${header.version}（适用于${describeBethesdaArchiveOrigin(header)}），而 ${profile.shortName} 仅支持 ${expectedUpper} v${expectedVersionsText}，加载会导致游戏闪退`,
    }
  }

  if (!supportedVersions.includes(header.version)) {
    return {
      compatible: false,
      badgeLabel: `${expectedUpper} v${header.version} 不兼容`,
      reason: `${header.fileName} 为 ${expectedUpper} v${header.version}（适用于${describeBethesdaArchiveOrigin(header)}），与 ${profile.shortName} 不兼容（需要 ${expectedUpper} v${expectedVersionsText}），加载会导致游戏闪退`,
    }
  }

  return { compatible: true }
}

export async function scanDataArchives(
  gamePath: string,
): Promise<Map<string, BethesdaArchiveHeader>> {
  const result = new Map<string, BethesdaArchiveHeader>()
  if (!gamePath) return result
  const dataDir = path.join(gamePath, 'Data')
  let entries: fs.Dirent[]
  try {
    entries = await fs.promises.readdir(dataDir, { withFileTypes: true })
  } catch {
    return result
  }

  const archiveNames = entries
    .filter((entry) => {
      if (!entry.isFile()) return false
      const ext = path.extname(entry.name).toLowerCase()
      return ext === '.bsa' || ext === '.ba2'
    })
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b, 'en'))

  for (let start = 0; start < archiveNames.length; start += ARCHIVE_SCAN_CONCURRENCY) {
    const batch = archiveNames.slice(start, start + ARCHIVE_SCAN_CONCURRENCY)
    const headers = await Promise.all(
      batch.map((name) => parseBethesdaArchiveHeader(path.join(dataDir, name))),
    )
    for (let i = 0; i < batch.length; i += 1) {
      result.set(batch[i].toLowerCase(), headers[i])
    }
  }
  return result
}

/**
 * Finds `.bsa`/`.ba2` archives in `Data/` that the Bethesda engine automatically loads
 * alongside `pluginFileName` (`<stem>.bsa` or `<stem> - <suffix>.bsa`).
 */
export function findPluginAssociatedArchives(
  pluginFileName: string,
  archives: ReadonlyMap<string, BethesdaArchiveHeader>,
): BethesdaArchiveHeader[] {
  const pluginStem = path.basename(pluginFileName, path.extname(pluginFileName)).toLowerCase().normalize('NFC')
  if (!pluginStem) return []
  const matched: BethesdaArchiveHeader[] = []
  for (const header of archives.values()) {
    const archiveStem = path.basename(header.fileName, path.extname(header.fileName)).toLowerCase().normalize('NFC')
    if (archiveStem === pluginStem || archiveStem.startsWith(`${pluginStem} - `)) {
      matched.push(header)
    }
  }
  return matched
}

export async function findIncompatibleDataArchives(
  profile: BethesdaGameProfile,
  gamePath: string,
): Promise<BethesdaArchiveCompatibilityIssue[]> {
  if (!profile.supportedArchiveVersions?.length || !gamePath) return []
  const archives = await scanDataArchives(gamePath)
  const issues: BethesdaArchiveCompatibilityIssue[] = []
  for (const header of archives.values()) {
    if (isVanillaBethesdaArchive(profile, header.fileName)) continue
    const check = isBethesdaArchiveCompatible(header, profile)
    if (!check.compatible) {
      issues.push({
        header,
        badgeLabel: check.badgeLabel || '归档不兼容',
        reason: check.reason || `${header.fileName} 归档版本不兼容`,
      })
    }
  }
  return issues
}
