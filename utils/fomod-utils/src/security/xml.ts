export const MAX_XML_BYTES = 2 * 1024 * 1024
export const MAX_OPTIONS = 2000

export interface AssertSupportedXmlFeaturesOptions {
  allowExtendedDependencies?: boolean
}

export function decodeXmlContent(raw: string | Buffer | Uint8Array): string {
  if (typeof raw === 'string') return raw.replace(/^\uFEFF/, '')
  const buf = Buffer.isBuffer(raw) ? raw : Buffer.from(raw)
  if (buf.length >= 2) {
    // UTF-16LE BOM
    if (buf[0] === 0xff && buf[1] === 0xfe) {
      return buf.subarray(2).toString('utf16le').replace(/^\uFEFF/, '')
    }
    // UTF-16BE BOM
    if (buf[0] === 0xfe && buf[1] === 0xff) {
      const swapped = Buffer.allocUnsafe(buf.length - 2)
      for (let i = 2; i + 1 < buf.length; i += 2) {
        swapped[i - 2] = buf[i + 1]
        swapped[i - 1] = buf[i]
      }
      return swapped.toString('utf16le').replace(/^\uFEFF/, '')
    }
  }
  if (buf.length >= 3 && buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf) {
    return buf.subarray(3).toString('utf8')
  }
  // Heuristic for BOM-less UTF-16LE XML (e.g. "<\0?\0x\0m\0l\0" or "<\0c\0o\0n\0f\0i\0g\0")
  if (buf.length >= 4 && buf[0] === 0x3c && buf[1] === 0x00 && buf[3] === 0x00) {
    return buf.toString('utf16le').replace(/^\uFEFF/, '')
  }
  return buf.toString('utf8').replace(/^\uFEFF/, '')
}

export function assertSafeXml(xml: string): void {
  if (Buffer.byteLength(xml, 'utf8') > MAX_XML_BYTES) throw new Error('FOMOD ModuleConfig.xml exceeds 2 MiB')
  if (/<!DOCTYPE|<!ENTITY/i.test(xml)) throw new Error('FOMOD DTD and ENTITY declarations are not supported')
}

export function assertSupportedXmlFeatures(xml: string, options: AssertSupportedXmlFeaturesOptions = {}): void {
  const unsupported: Array<[RegExp, string]> = [
    ...(!options.allowExtendedDependencies ? [
      [/<\s*gameDependency\b/i, 'gameDependency'] as [RegExp, string],
      [/<\s*fommDependency\b/i, 'fommDependency'] as [RegExp, string],
      [/<\s*fileDependency\b[^>]*\bstate\s*=\s*["']Inactive["']/i, 'fileDependency Inactive state'] as [RegExp, string],
    ] : []),
    [/<\s*enableplugin\b/i, 'enableplugin'],
    [/<\s*enableallplugins\b/i, 'enableallplugins'],
    [/<\s*iniedit\b/i, 'iniedit'],
    [/<\s*generatefile\b/i, 'generatefile'],
  ]
  const match = unsupported.find(([pattern]) => pattern.test(xml))
  if (!match) return
  const error = new Error(`Unsupported FOMOD feature: ${match[1]}`) as Error & { code?: string }
  error.code = 'FOMOD_UNSUPPORTED_FEATURE'
  throw error
}
