import path from 'node:path'
import type { MergeContext, MergeResult, WitcherRuntime } from './runtime'
import { readText } from './files'
import { iniValues, patchIni, iniKey, iniEntryId, type IniMode, type IniValue } from './ini'
import { resolveModsSettingsPath } from './loadOrder'
import { isRemastered } from './edition'

export const MATRIX_PATH = 'bin/config/r4game/user_config_matrix/pc'
const nativeXml = ['audio', 'display', 'gameplay', 'gamma', 'graphics', 'graphicsdx11', 'hdr', 'hidden', 'hud', 'input', 'localization']
export const documentSettings = ['input.settings', 'user.settings', 'dx12user.settings']

export function isNativeMenuXml(target: string, gamePath?: string): boolean {
  let normalized = target.replace(/\\/g, '/')
  if (path.win32.isAbsolute(normalized) || path.posix.isAbsolute(normalized)) {
    if (!gamePath) return false
    const paths = /^[a-z]:[\\/]|^[/\\]{2}/i.test(gamePath) ? path.win32 : path.posix
    normalized = paths.relative(gamePath, target).replace(/\\/g, '/')
    if (path.win32.isAbsolute(normalized) || path.posix.isAbsolute(normalized)) return false
  }
  normalized = normalized.replace(/^\.\/+/, '').toLowerCase()
  if (!normalized.startsWith(`${MATRIX_PATH}/`)) return false
  const rest = normalized.slice(MATRIX_PATH.length + 1)
  if (!rest || rest.includes('/') || !rest.endsWith('.xml')) return false
  return nativeXml.includes(rest.slice(0, -4))
}

async function orderedSources(context: MergeContext) {
  const settings = iniValues(await readText(await resolveModsSettingsPath()) || '')
  const priority = (source: MergeContext['files'][number]) => {
    const names = source.metaInfo.witcher3ModNames
    if (!Array.isArray(names) || names.length === 0) return Number.MAX_SAFE_INTEGER
    const priorities = names.map(name => {
      const raw = settings.get(iniKey(String(name), 'Priority'))?.value
      const value = typeof raw === 'string' && /^-?\d+$/.test(raw) ? Number(raw) : Number.MAX_SAFE_INTEGER
      return Number.isFinite(value) ? value : Number.MAX_SAFE_INTEGER
    })
    return Math.min(...priorities)
  }
  // Smaller priority wins: apply it last. Unlisted contributions keep deployment order.
  return context.files.map((source, index) => ({ source, index }))
    .sort((a, b) => priority(b.source) - priority(a.source) || a.index - b.index).map(item => item.source)
}

export async function mergeMenuXml(context: MergeContext, api: WitcherRuntime): Promise<MergeResult> {
  const parser = api.api.util.fileParseApi
  let base = await readText(context.baseFile)
  const sources = await orderedSources(context)
  if (base === undefined && sources.length > 0) {
    const response = await api.api.util.ui.request({
      type: 'generic', title: '缺少巫师3原始菜单配置',
      content: `游戏中不存在 ${path.basename(context.targetPath)}。是否使用 Mod 提供的配置？`,
      confirm: { text: '使用 Mod 配置' }, cancel: { text: '取消安装' },
    })
    if (!response.confirmed) throw new Error('未使用缺少原始文件的菜单配置')
    base = await readText(sources[0].path)
  }
  if (base === undefined) return { data: '' }
  const output: any = await parser.parseXmlToObject(base)
  if (!Array.isArray(output.UserConfig?.Group)) throw new Error(`无效菜单 XML：${path.basename(context.targetPath)}`)
  for (const source of sources) {
    const mod: any = await parser.parseXmlToObject(await readText(source.path) || '')
    if (!Array.isArray(mod.UserConfig?.Group)) throw new Error('Mod 菜单 XML 缺少 UserConfig/Group')
    for (const group of mod.UserConfig.Group) {
      const existing = output.UserConfig.Group.find((item: any) => item.$?.id === group.$?.id)
      if (!existing) { output.UserConfig.Group.push(group); continue }
      const vars = group.VisibleVars?.[0]?.Var || []
      existing.VisibleVars ||= [{}]
      existing.VisibleVars[0].Var ||= []
      const current = existing.VisibleVars[0].Var
      for (const variable of vars) {
        const index = current.findIndex((item: any) => item.$?.id === variable.$?.id)
        if (index < 0) current.push(variable)
        else Object.assign(current[index], variable)
      }
    }
  }
  return { data: await parser.buildXmlFromObject(output) }
}

function hydrateOverrides(raw: unknown, mode: IniMode): Map<string, IniValue> {
  const map = new Map<string, IniValue>()
  if (!Array.isArray(raw)) return map
  for (const item of raw as IniValue[]) {
    if (!item || typeof item.section !== 'string' || typeof item.key !== 'string') continue
    const id = item.id || iniEntryId(item.section, item.key, item.value ?? '', mode)
    map.set(id, { ...item, id })
  }
  return map
}

export async function mergeMenuSettings(context: MergeContext): Promise<MergeResult> {
  const original = await readText(context.baseFile)
  if (original === undefined && context.files.length > 0) {
    throw new Error(`缺少 ${path.basename(context.targetPath)}，请先运行一次游戏生成设置，再启用菜单 Mod。`)
  }
  const mode: IniMode = path.basename(context.targetPath).toLowerCase() === 'input.settings' ? 'input' : 'standard'
  const base = original || ''
  const baseValues = iniValues(base, mode)
  const previous = await readText(context.previousFile)
  const live = await readText(context.liveFile)
  const baseOverrides = hydrateOverrides(context.state?.baseOverrides ?? context.state?.overrides, mode)
  const modOverrides = hydrateOverrides(context.state?.modOverrides, mode)
  if (previous !== undefined && live !== undefined) {
    const oldValues = iniValues(previous, mode), newValues = iniValues(live, mode)
    for (const id of new Set([...oldValues.keys(), ...newValues.keys()])) {
      const before = oldValues.get(id), after = newValues.get(id)
      if (before?.value === after?.value) continue
      const next = after || { ...before!, value: null }
      // Only edits to vanilla/player-owned entries belong in baseData; mod-only keys stay scoped to active mods.
      if (baseValues.has(id) || baseOverrides.has(id) || !before) baseOverrides.set(id, next)
      else modOverrides.set(id, next)
    }
  }
  const sources = await orderedSources(context)
  const contributedIds = new Set<string>()
  const parsedSources = await Promise.all(sources.map(async source => {
    const values = iniValues(await readText(source.path) || '', mode)
    for (const id of values.keys()) contributedIds.add(id)
    return values
  }))
  const baseData = patchIni(base, baseOverrides.values(), { mode })
  let data = baseData
  for (const values of parsedSources) data = patchIni(data, values.values(), { mode })
  data = patchIni(data, baseOverrides.values(), { mode })
  const activeModOverrides = [...modOverrides.entries()].filter(([id]) => contributedIds.has(id)).map(([, value]) => value)
  data = patchIni(data, activeModOverrides, { mode })
  // The game's master switches always remain controlled by the player, including on 5.0.
  const switches = [...iniValues(live || base).values()].filter(value => value.section.toLowerCase() === 'contentmanager/mods')
  data = patchIni(data, switches, { mode })
  return {
    data,
    baseData,
    state: {
      baseOverrides: [...baseOverrides.values()],
      modOverrides: [...modOverrides.values()],
    },
  }
}

export function registerMenuMergers(context: WitcherRuntime): void {
  context.registerFileMerge({
    id: 'witcher3-menu-xml',
    test: (target, gamePath) => isNativeMenuXml(target, gamePath) && !(isRemastered(gamePath) && path.basename(target).toLowerCase() === 'graphicsdx11.xml'),
    merge: input => mergeMenuXml(input, context),
  })
  context.registerFileMerge({
    id: 'witcher3-menu-settings',
    test: async target => {
      const root = path.dirname(await resolveModsSettingsPath())
      return path.dirname(path.resolve(target)).toLowerCase() === root.toLowerCase() && documentSettings.includes(path.basename(target).toLowerCase())
    },
    merge: mergeMenuSettings,
  })
}
