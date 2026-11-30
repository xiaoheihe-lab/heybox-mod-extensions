import fs from 'node:fs'
import path from 'node:path'
import { EXECUTABLES } from './constants'
import { atomicWrite, readText } from './files'
import { iniValues, iniKey, patchIni } from './ini'
import { resolveModsSettingsPath } from './loadOrder'

export function isRemastered(gamePath: string): boolean {
  if (!gamePath) return false
  const exists = (relative: string) => fs.existsSync(path.join(gamePath, relative))
  return !exists(EXECUTABLES[0]) && (exists(EXECUTABLES[1]) || exists('dlc-tombstones') || exists('bin/config/base/freecamera.ini'))
}

/** Prefer DirectX 12 when present (4.x Next-Gen & 5.0 Remastered); fall back to DX11. */
export function determineExecutable(gamePath?: string): string {
  if (gamePath) {
    try {
      if (fs.existsSync(path.join(gamePath, EXECUTABLES[1]))) return EXECUTABLES[1]
    } catch { /* fall through to default */ }
  }
  return EXECUTABLES[0]
}

export type LocalModSwitchState = 'not-applicable' | 'missing-file' | 'disabled' | 'ok'

export async function resolveDx12UserSettingsPath(): Promise<string> {
  return path.join(path.dirname(await resolveModsSettingsPath()), 'dx12user.settings')
}

export async function getLocalModSwitchState(gamePath: string): Promise<LocalModSwitchState> {
  if (!isRemastered(gamePath)) return 'not-applicable'
  const text = await readText(await resolveDx12UserSettingsPath())
  if (text === undefined) return 'missing-file'
  const values = iniValues(text)
  const disabled = ['Enabled', 'EnabledLocal'].some(key => /^(false|0)$/i.test(values.get(iniKey('ContentManager/Mods', key))?.value || ''))
  return disabled ? 'disabled' : 'ok'
}

export async function enableLocalModsInSettings(gamePath: string): Promise<{ updated: boolean; filePath: string }> {
  const filePath = await resolveDx12UserSettingsPath()
  if (!isRemastered(gamePath)) return { updated: false, filePath }
  const text = await readText(filePath)
  if (text === undefined) throw new Error('缺少 dx12user.settings，请先运行一次游戏以生成设置文件')
  const patched = patchIni(text, [
    { section: 'ContentManager/Mods', key: 'Enabled', value: 'true' },
    { section: 'ContentManager/Mods', key: 'EnabledLocal', value: 'true' },
  ])
  if (patched === text) return { updated: false, filePath }
  await atomicWrite(filePath, patched)
  return { updated: true, filePath }
}

export async function gameWarnings(gamePath: string, modNames: string[]): Promise<string[]> {
  if (!isRemastered(gamePath)) return []
  const warnings: string[] = []
  const state = await getLocalModSwitchState(gamePath)
  if (state === 'missing-file') warnings.push('请先运行一次游戏以生成设置文件')
  else if (state === 'disabled') warnings.push('游戏内已关闭 Mod 或本地 Mod，请在游戏设置中开启')
  const longNames = modNames.filter(name => name.length > 63)
  if (longNames.length) warnings.push(`Mod 文件夹名称超过 63 个字符，游戏可能忽略：${longNames.join('、')}`)
  return warnings
}
