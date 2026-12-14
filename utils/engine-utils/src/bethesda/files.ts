import fs from 'node:fs'
import path from 'node:path'
import { randomUUID } from 'node:crypto'

export async function readText(filePath: string | undefined, encoding: BufferEncoding = 'utf8'): Promise<string | undefined> {
  if (!filePath) return undefined
  try {
    return await fs.promises.readFile(filePath, encoding)
  } catch (error) {
    if ((error as NodeJS.ErrnoException)?.code === 'ENOENT') return undefined
    throw error
  }
}

export async function atomicWrite(filePath: string, content: string | Buffer, encoding: BufferEncoding = 'utf8'): Promise<void> {
  const dir = path.dirname(filePath)
  await fs.promises.mkdir(dir, { recursive: true })
  const tmpPath = path.join(dir, `.${path.basename(filePath)}.${process.pid}.${randomUUID()}.tmp`)
  try {
    if (Buffer.isBuffer(content)) {
      await fs.promises.writeFile(tmpPath, content)
    } else {
      await fs.promises.writeFile(tmpPath, content, encoding)
    }
    await fs.promises.rename(tmpPath, filePath)
  } catch (error) {
    await fs.promises.rm(tmpPath, { force: true }).catch(() => undefined)
    throw error
  }
}

export async function isRegularFile(filePath: string): Promise<boolean> {
  if (!filePath) return false
  try {
    return (await fs.promises.stat(filePath)).isFile()
  } catch {
    return false
  }
}

export async function isDirectory(dirPath: string): Promise<boolean> {
  if (!dirPath) return false
  try {
    return (await fs.promises.stat(dirPath)).isDirectory()
  } catch {
    return false
  }
}

export function normalizeSlash(value: string): string {
  return String(value || '').replace(/\\/g, '/')
}

export function normalizeArchiveEntryPath(raw: string): string | null {
  const text = String(raw || '').replace(/\\/g, '/').trim()
  if (!text || text.includes('\0') || text.includes('://')) return null
  if (text.endsWith('/')) return null
  if (text.startsWith('/') || /^[a-zA-Z]:/.test(text)) return null
  const segments = text.replace(/^(\.\/)+/, '').split('/').filter(Boolean)
  if (segments.length === 0) return null
  if (segments.some((segment) => segment === '.' || segment === '..' || /[\u0000-\u001f]/.test(segment))) {
    return null
  }
  return segments.join('/')
}

export function isJunkArchiveEntry(relativePath: string): boolean {
  const segments = relativePath.split('/')
  const base = (segments[segments.length - 1] || '').toLowerCase()
  if (segments.some((segment) => segment.toLowerCase() === '__macosx')) return true
  return base === '.ds_store' || base === 'thumbs.db' || base === 'desktop.ini'
}
