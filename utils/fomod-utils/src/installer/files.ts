import type { FileItem } from '../model/types.js'
import { joinArchivePath, normalizeArchivePath } from '../security/paths.js'

export interface CopyInstruction {
  type: 'copy'
  source: string
  destination: string
  verification: 'exists'
  conflictPolicy: 'overwrite'
}

export function expandFileItems(items: FileItem[], archiveFiles: string[], packageRoot: string): CopyInstruction[] {
  const byLower = new Map(archiveFiles.map((source) => [source.replace(/\\/g, '/').toLowerCase(), source]))
  const mappings: Array<{ source: string; destination: string; priority: number; order: number }> = []
  for (const item of items) {
    const sourceBase = joinArchivePath(packageRoot, item.source)
    if (item.kind === 'file') {
      const actual = byLower.get(sourceBase.toLowerCase())
      if (!actual) throw new Error(`FOMOD source file does not exist: ${item.source}`)
      const destination = item.destination || item.source.split('/').pop() || ''
      mappings.push({ source: actual, destination: normalizeArchivePath(destination), priority: item.priority, order: item.order })
      continue
    }
    const prefix = sourceBase ? `${sourceBase.toLowerCase().replace(/\/$/, '')}/` : ''
    const folderFiles = archiveFiles.filter((source) => {
      const normalized = source.replace(/\\/g, '/')
      if (normalized.endsWith('/')) return false
      const lower = normalized.toLowerCase()
      if (!prefix) {
        return lower !== 'fomod' && !lower.startsWith('fomod/')
      }
      return lower.startsWith(prefix)
    })
    for (const actual of folderFiles) {
      const normalizedActual = actual.replace(/\\/g, '/')
      const suffix = prefix ? normalizedActual.slice(sourceBase.length).replace(/^\//, '') : normalizedActual
      if (!suffix) continue
      mappings.push({
        source: actual,
        destination: joinArchivePath(item.destination, suffix),
        priority: item.priority,
        order: item.order,
      })
    }
  }
  mappings.sort((a, b) => a.priority - b.priority || a.order - b.order)
  const finalByDestination = new Map<string, typeof mappings[number]>()
  for (const mapping of mappings) finalByDestination.set(mapping.destination.toLowerCase(), mapping)
  return [...finalByDestination.values()]
    .sort((a, b) => a.priority - b.priority || a.order - b.order)
    .map((mapping) => ({
    type: 'copy',
    source: mapping.source,
    destination: mapping.destination,
    verification: 'exists',
    conflictPolicy: 'overwrite',
    }))
}
