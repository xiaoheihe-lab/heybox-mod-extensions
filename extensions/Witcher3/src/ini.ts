export type IniValue = { section: string; key: string; value: string | null; id?: string }
export type IniMode = 'standard' | 'input'

export const iniKey = (section: string, key: string) => `${section.toLowerCase()}\0${key.toLowerCase()}`

function inputBindingSignature(value: string): string {
  const action = /\bAction\s*=\s*([^,)\s]+)/i.exec(value)?.[1]?.toLowerCase()
  if (!action) return ''
  const state = /\bState\s*=\s*([^,)\s]+)/i.exec(value)?.[1]?.toLowerCase() || ''
  return `${action}\0${state}`
}

export function iniEntryId(section: string, key: string, value: string, mode: IniMode = 'standard'): string {
  if (mode !== 'input') return iniKey(section, key)
  const signature = inputBindingSignature(value)
  return signature ? `${iniKey(section, key)}\0${signature}` : iniKey(section, key)
}

export function iniValues(text: string, mode: IniMode = 'standard'): Map<string, IniValue> {
  const values = new Map<string, IniValue>()
  let section = ''
  for (const line of text.replace(/^\uFEFF/, '').split(/\r?\n/)) {
    const header = /^\s*\[([^\]]+)\]/.exec(line)
    if (header) { section = header[1].trim(); continue }
    const pair = /^\s*([^;#=\s][^=]*)=(.*)$/.exec(line)
    if (pair) {
      const key = pair[1].trim()
      const value = pair[2].trim()
      const id = iniEntryId(section, key, value, mode)
      values.set(id, { section, key, value, id })
    }
  }
  return values
}

export interface PatchIniOptions {
  mode?: IniMode
  keepSections?: ReadonlySet<string>
}

/** Patch known values while retaining unrelated lines, sections and comments. */
export function patchIni(text: string, changes: Iterable<IniValue>, options: PatchIniOptions = {}): string {
  const mode = options.mode || 'standard'
  const keepSections = options.keepSections
  const pending = new Map<string, IniValue>()
  for (const value of changes) {
    const id = value.id || iniEntryId(value.section, value.key, value.value ?? '', mode)
    pending.set(id, { ...value, id })
  }
  const output: string[] = []
  const written = new Set<string>()
  let section = ''
  let emittedSection = ''
  let keepCurrent = true
  const flush = () => {
    if (!keepCurrent || !section) return
    for (const [id, value] of pending) if (value.section.toLowerCase() === section.toLowerCase()) {
      if (value.value !== null && !written.has(id)) output.push(`${value.key}=${value.value}`)
      pending.delete(id)
    }
  }
  for (const line of text.replace(/^\uFEFF/, '').split(/\r?\n/)) {
    const header = /^\s*\[([^\]]+)\]/.exec(line)
    if (header) {
      flush()
      section = header[1].trim()
      keepCurrent = !keepSections || keepSections.has(section.toLowerCase())
      if (keepCurrent) {
        if (output.length > 0 && output[output.length - 1] === '' && emittedSection && output.length > 1 && output[output.length - 2] === '') {
          output.pop()
        }
        output.push(line)
        emittedSection = section
      }
      continue
    }
    if (!keepCurrent) continue
    const pair = /^\s*([^;#=\s][^=]*)=(.*)$/.exec(line)
    const id = pair && iniEntryId(section, pair[1].trim(), pair[2].trim(), mode)
    const value = id ? pending.get(id) : undefined
    if (!value) output.push(line)
    else if (!written.has(id!)) {
      if (value.value !== null) output.push(`${pair![1]}=${value.value}`)
      written.add(id!)
    }
  }
  flush()
  for (const value of pending.values()) {
    if (value.value === null) continue
    if (keepSections && !keepSections.has(value.section.toLowerCase())) continue
    if (emittedSection.toLowerCase() !== value.section.toLowerCase()) {
      if (output.length > 0 && output[output.length - 1] !== '') output.push('')
      output.push(`[${value.section}]`)
      emittedSection = value.section
    }
    output.push(`${value.key}=${value.value}`)
  }
  const trimmed = output.join('\r\n').replace(/^(?:\r\n)+/, '').replace(/(?:\r\n)+$/, '')
  return trimmed ? `${trimmed}\r\n` : ''
}
