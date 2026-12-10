export interface ModPathEntry {
  name: string
  hasModInfo: boolean
}

export interface ScannedMods {
  modEntries: ModPathEntry[]
  dlls: string[]
}

/** Natural string comparison supporting Chinese numeric prefixes like `3npc类` before `10家具类`. */
export function naturalCompare(a: string, b: string): number {
  return a.localeCompare(b, 'zh-CN', { numeric: true, sensitivity: 'base' }) || a.localeCompare(b)
}
