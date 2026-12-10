export const GAME_ID = 1030300
export const DATA_FOLDER = 'Hollow Knight Silksong_Data'

export const FOMOD_TYPE = `${GAME_ID}-fomod`
export const BRIDGE_TYPE = `${GAME_ID}-melon-bepinex-bridge`
export const BEPINEX_RUNTIME_TYPE = `${GAME_ID}-bepinex-runtime`
export const MELONLOADER_RUNTIME_TYPE = `${GAME_ID}-melonloader-runtime`
export const GAME_DATA_TYPE = `${GAME_ID}-game-data`
export const ASSEMBLY_TYPE = `${GAME_ID}-assembly-dll`
export const MELON_MOD_TYPE = `${GAME_ID}-melonloader-mod`
export const PLUGIN_TYPE = `${GAME_ID}-bepinex-plugin`
export const SKIN_TYPE = `${GAME_ID}-skin`
export const ASSETS_TYPE = `${GAME_ID}-assets`

export type InstallerKind =
  | 'bridge'
  | 'bepinex-runtime'
  | 'melonloader-runtime'
  | 'game-data'
  | 'assembly-dll'
  | 'melonloader-mod'
  | 'bepinex-plugin'
  | 'skin'
  | 'assets'

export type MelonTargetLayout = 'mlloader' | 'standalone'
export type DllLoaderHint = 'bepinex-plugin' | 'bepinex-patcher' | 'melon-mod' | 'melon-plugin' | 'unknown'

export type CopyInstruction = {
  type: 'copy'
  source: string
  destination: string
  verification?: 'hash' | 'exists'
  conflictPolicy?: 'prompt' | 'overwrite'
}

export type GenerateInstruction = {
  type: 'generatefile'
  destination: string
  data: string
}

export type InstallInstruction = CopyInstruction | GenerateInstruction

export type InstallResult = {
  instructions: InstallInstruction[]
  modType: string
}

export const INSTALLER_SPECS: ReadonlyArray<{ kind: InstallerKind; modType: string; priority: number; name: string }> = [
  { kind: 'bridge', modType: BRIDGE_TYPE, priority: 100, name: 'BepInEx 5 + MelonLoader Bridge' },
  { kind: 'bepinex-runtime', modType: BEPINEX_RUNTIME_TYPE, priority: 90, name: 'BepInEx 框架' },
  { kind: 'melonloader-runtime', modType: MELONLOADER_RUNTIME_TYPE, priority: 89, name: 'MelonLoader 框架' },
  { kind: 'game-data', modType: GAME_DATA_TYPE, priority: 70, name: '游戏数据 / 根目录 Mod' },
  { kind: 'assembly-dll', modType: ASSEMBLY_TYPE, priority: 65, name: 'Assembly 程序集替换' },
  { kind: 'melonloader-mod', modType: MELON_MOD_TYPE, priority: 55, name: 'MelonLoader 模组' },
  { kind: 'bepinex-plugin', modType: PLUGIN_TYPE, priority: 40, name: 'BepInEx 插件' },
  { kind: 'skin', modType: SKIN_TYPE, priority: 30, name: '皮肤 Mod (Customizer)' },
  { kind: 'assets', modType: ASSETS_TYPE, priority: 20, name: 'Unity 资产替换' },
]

type Entry = { source: string; parts: string[]; lower: string[] }
type BepRoute = 'plugins' | 'patchers' | 'config'
type BepPayload = { source: string; route: BepRoute; relative: string }
type MelonRoute = 'Mods' | 'Plugins' | 'UserData' | 'UserLibs'
type MelonPayload = { source: string; route: MelonRoute; relative: string }

const metadata = /^(?:manifest\.json|icon\.png|(?:readme|changes|changelog|licen[cs]e|copying|third.party.notices?|使用说明|安装说明|说明)(?:[._ -].*)?|(?:preview|screenshot)\.(?:png|jpe?g|webp))$/i
const deviceName = /^(?:con|prn|aux|nul|conin\$|conout\$|(?:com|lpt)[1-9¹²³]) *(?:\.|$)/i
const invalidCharacter = /[<>:"|?*\x00-\x1f]/
const foreignFolder = /^(?:core|monomod|managed|monobleedingedge|doorstop_libs|melonloader|mlloader|mods|userdata|userlibs|.+_data)$/i
const runtimeFile = /^(?:winhttp\.dll|version\.dll|dxgi\.dll|d3d11\.dll|doorstop_config\.ini|\.doorstop_version|bepinex\.dll|bepinex\.core\.dll|0harmony\.dll|unityplayer\.dll)$/i
const assemblyFile = /^assembly-csharp(?:-firstpass)?\.dll$/i
const assetExt = /\.(?:assets|resource|ress)$/i
const scriptFile = /\.(?:bat|cmd|exe|ps1|sh|msi|mm\.dll)$/i
const systemFile = /^(?:\.ds_store|thumbs\.db|desktop\.ini|\._.*)$/i
const saveFile = /^user\d+\.dat(?:\.bak\d*)?$/i
const dataFolderLower = DATA_FOLDER.toLowerCase()

function readEntries(files: string[]): Entry[] {
  const entries: Entry[] = []
  const paths = new Set<string>()
  for (const source of files) {
    const normalized = source.replaceAll('\\', '/').replace(/^(?:\.\/)+/, '')
    if (!normalized) continue
    const directory = normalized.endsWith('/')
    const parts = (directory ? normalized.slice(0, -1) : normalized).split('/')
    if (parts.some(part => !part || part === '.' || part === '..' || /[. ]$/.test(part)
      || invalidCharacter.test(part) || deviceName.test(part))) {
      throw new Error('压缩包路径无效：' + source)
    }
    const name = parts.at(-1)!
    if (directory || parts.some(part => part.toLowerCase() === '__macosx') || systemFile.test(name)) continue
    const key = normalized.toLowerCase()
    if (paths.has(key)) throw new Error('压缩包文件重复：' + source)
    paths.add(key)
    if (scriptFile.test(name)) {
      throw new Error('此压缩包包含加载器或其他安装程序：' + source)
    }
    entries.push({ source, parts, lower: parts.map(part => part.toLowerCase()) })
  }
  return entries
}

function hasFomodConfig(entries: Entry[]): boolean {
  return entries.some(({ lower }) => lower.length >= 2
    && lower.at(-1) === 'moduleconfig.xml'
    && lower.at(-2) === 'fomod')
}

function hasPrefix(lower: string[], prefix: string[]): boolean {
  return lower.length > prefix.length && prefix.every((seg, idx) => lower[idx] === seg)
}

function hasSiblingDir(entries: Entry[], root: string[], dirName: string): boolean {
  const target = dirName.toLowerCase()
  return entries.some(({ lower }) => lower.length > root.length + 1
    && root.every((seg, idx) => lower[idx] === seg)
    && lower[root.length] === target)
}

function hasSiblingFile(entries: Entry[], root: string[], ...segments: string[]): boolean {
  const target = [...root, ...segments.map(seg => seg.toLowerCase())]
  return entries.some(({ lower }) => lower.length === target.length
    && target.every((seg, idx) => lower[idx] === seg))
}

function uniqueRoots(roots: string[][]): string[] | undefined {
  const unique = new Map<string, string[]>()
  for (const root of roots) unique.set(root.join('/'), root)
  if (unique.size !== 1) return undefined
  return [...unique.values()][0]
}

function findBridgeRoot(entries: Entry[]): string[] | undefined {
  const roots: string[][] = []
  for (const { lower } of entries) {
    if (lower.at(-1) !== 'winhttp.dll') continue
    const root = lower.slice(0, -1)
    if (hasSiblingDir(entries, root, 'bepinex') && hasSiblingDir(entries, root, 'mlloader')) {
      roots.push(root)
    }
  }
  return uniqueRoots(roots)
}

function findBepInExRuntimeRoot(entries: Entry[]): string[] | undefined {
  if (findBridgeRoot(entries) !== undefined) return undefined
  const roots: string[][] = []
  for (const { lower } of entries) {
    if (lower.at(-1) !== 'winhttp.dll') continue
    const root = lower.slice(0, -1)
    const hasCore = hasSiblingFile(entries, root, 'bepinex', 'core', 'bepinex.dll')
      || hasSiblingFile(entries, root, 'bepinex', 'core', 'bepinex.core.dll')
      || (hasSiblingFile(entries, root, 'doorstop_config.ini') && hasSiblingDir(entries, root, 'bepinex'))
    const hasMelonRuntime = hasSiblingFile(entries, root, 'version.dll') && hasSiblingDir(entries, root, 'melonloader')
    if (hasCore && !hasMelonRuntime) roots.push(root)
  }
  return uniqueRoots(roots)
}

function findMelonLoaderRuntimeRoot(entries: Entry[]): string[] | undefined {
  if (findBridgeRoot(entries) !== undefined || findBepInExRuntimeRoot(entries) !== undefined) return undefined
  const roots: string[][] = []
  for (const { lower } of entries) {
    if (lower.at(-1) !== 'version.dll') continue
    const root = lower.slice(0, -1)
    if (hasSiblingDir(entries, root, 'melonloader')) roots.push(root)
  }
  return uniqueRoots(roots)
}

function assertNoRuntimeFiles(entries: Entry[]) {
  for (const entry of entries) {
    const name = entry.parts.at(-1)!
    if (runtimeFile.test(name)) {
      throw new Error('此压缩包包含加载器或其他安装程序：' + entry.source)
    }
  }
}

function collectSafeCopies(items: Array<{ source: string; destination: string; mutable?: boolean }>): CopyInstruction[] {
  const copies: CopyInstruction[] = []
  const destinations = new Set<string>()
  const directories = new Set<string>()
  for (const { source, destination, mutable } of items) {
    const key = destination.toLowerCase()
    if (destinations.has(key) || directories.has(key)) throw new Error('目标路径重复：' + destination)
    const pieces = key.split('/')
    pieces.pop()
    while (pieces.length) {
      const parent = pieces.join('/')
      if (destinations.has(parent)) throw new Error('文件阻挡了目标目录：' + destination)
      directories.add(parent)
      pieces.pop()
    }
    destinations.add(key)
    copies.push({
      type: 'copy',
      source,
      destination,
      ...(mutable ? { verification: 'exists' as const, conflictPolicy: 'overwrite' as const } : {}),
    })
  }
  return copies
}

function planRuntime(entries: Entry[], root: string[]): CopyInstruction[] {
  const items: Array<{ source: string; destination: string; mutable?: boolean }> = []
  for (const entry of entries) {
    if (!hasPrefix(entry.lower, root)) continue
    const destination = entry.parts.slice(root.length).join('/')
    if (!destination) continue
    const destLower = destination.toLowerCase()
    const mutable = destLower === 'doorstop_config.ini'
      || destLower === 'bepinex/config/bepinex.cfg'
      || destLower === 'userdata/loader.cfg'
      || destLower === 'mlloader/userdata/loader.cfg'
    items.push({ source: entry.source, destination, mutable })
  }
  if (!items.length) throw new Error('框架压缩包内缺少有效文件')
  return collectSafeCopies(items)
}

function isAttachment(parts: string[], outsidePayload: boolean): boolean {
  if (/^(?:docs?|screenshots?|artwork)$/i.test(parts[0]) && outsidePayload) return true
  if (parts.length !== 1) return false
  const name = parts[0]
  return metadata.test(name) || /\.md$/i.test(name) || saveFile.test(name)
    || (outsidePayload && /\.(?:txt|png|jpe?g|webp|dat)$/i.test(name))
}

function findGameDataRoot(entries: Entry[]): string[] | undefined {
  const roots: string[][] = []
  for (const { lower } of entries) {
    const idx = lower.indexOf(dataFolderLower)
    if (idx >= 0 && idx < lower.length - 1) roots.push(lower.slice(0, idx))
  }
  return uniqueRoots(roots)
}

function planGameData(entries: Entry[]): InstallInstruction[] {
  assertNoRuntimeFiles(entries)
  const root = findGameDataRoot(entries)
  if (!root) throw new Error(`没有找到 ${DATA_FOLDER} 目录`)
  const items: Array<{ source: string; destination: string }> = []
  for (const entry of entries) {
    if (!hasPrefix(entry.lower, root)) {
      if (isAttachment(entry.parts, true)) continue
      throw new Error('无法确定文件的安装目录：' + entry.source)
    }
    const relParts = entry.parts.slice(root.length)
    const top = relParts[0].toLowerCase()
    if (top === dataFolderLower || top === 'bepinex' || top === 'mlloader') {
      if (top === 'bepinex' && relParts.slice(1).join('/').toLowerCase() === 'config/bepinex.cfg') {
        throw new Error('不支持此 BepInEx 配置文件：' + entry.source)
      }
      items.push({ source: entry.source, destination: relParts.join('/') })
    } else if (isAttachment(relParts, true)) {
      continue
    } else {
      throw new Error('无法确定文件的安装目录：' + entry.source)
    }
  }
  if (!items.length) throw new Error(`没有找到 ${DATA_FOLDER} 有效文件`)
  return appendSkinActiveFiles(collectSafeCopies(items))
}

function planAssembly(entries: Entry[]): CopyInstruction[] {
  assertNoRuntimeFiles(entries)
  const matches = entries.filter(({ parts }) => assemblyFile.test(parts.at(-1)!))
  if (!matches.length) throw new Error('没有找到 Assembly-CSharp 程序集文件')
  const root = uniqueRoots(matches.map(({ lower }) => lower.slice(0, -1)))
  if (!root) throw new Error('无法确定 Assembly 程序集根目录')
  const items: Array<{ source: string; destination: string }> = []
  for (const entry of entries) {
    if (!hasPrefix(entry.lower, root)) {
      if (isAttachment(entry.parts, true)) continue
      throw new Error('无法确定文件的安装目录：' + entry.source)
    }
    const relParts = entry.parts.slice(root.length)
    if (isAttachment(relParts, false)) continue
    items.push({
      source: entry.source,
      destination: [DATA_FOLDER, 'Managed', ...relParts].join('/'),
    })
  }
  return collectSafeCopies(items)
}

const bareAtlasPng = /^atlas\d*\.png$/i
const customizerPrefixLower = `${dataFolderLower}/mods/customizer/`

function appendSkinActiveFiles(copies: CopyInstruction[]): InstallInstruction[] {
  const customizerCopies = copies.filter(item => item.destination.toLowerCase().startsWith(customizerPrefixLower))
  if (!customizerCopies.length) return copies
  const hasExplicitActive = customizerCopies.some(item => item.destination.toLowerCase().endsWith('/active.txt'))
  if (hasExplicitActive) return copies

  const skinFolders = new Map<string, string>()
  for (const item of customizerCopies) {
    const rest = item.destination.slice(customizerPrefixLower.length)
    const slash = rest.indexOf('/')
    if (slash <= 0) continue
    const folder = rest.slice(0, slash)
    const key = folder.toLowerCase()
    if (key === 'texture2d') continue
    if (!skinFolders.has(key)) skinFolders.set(key, folder)
  }
  if (!skinFolders.size) return copies

  const instructions: InstallInstruction[] = [...copies]
  for (const folder of skinFolders.values()) {
    instructions.push({
      type: 'generatefile',
      destination: [DATA_FOLDER, 'Mods', 'Customizer', folder, 'active.txt'].join('/'),
      data: '',
    })
  }
  return instructions
}

function hasCustomizerFolder(entries: Entry[]): boolean {
  return !entries.some(({ lower }) => lower.at(-1)!.endsWith('.dll'))
    && entries.some(({ lower }) => {
      const idx = lower.indexOf('customizer')
      return idx >= 0 && idx < lower.length - 1
    })
}

function isTexture2DPng(entry: Entry): boolean {
  const idx = entry.lower.indexOf('texture2d')
  return idx >= 0 && idx < entry.lower.length - 1 && entry.lower.at(-1)!.endsWith('.png')
}

function hasSkinAssets(entries: Entry[]): boolean {
  if (entries.some(({ lower }) => lower.at(-1)!.endsWith('.dll'))) return false
  if (entries.some(isTexture2DPng)) return true
  if (entries.some(({ lower }) => lower.at(-1)!.endsWith('.png') && lower.at(-1)!.includes('atlas'))) return true
  const hasActiveTxt = entries.some(({ lower }) => lower.at(-1) === 'active.txt')
  const hasAnyPng = entries.some(({ lower }) => lower.at(-1)!.endsWith('.png'))
  return hasActiveTxt && hasAnyPng
}

function isSkinArchive(entries: Entry[]): boolean {
  if (hasCustomizerFolder(entries)) return true
  if (entries.some(({ lower }) => lower.includes('bepinex') || lower.includes('mlloader'))) return false
  return hasSkinAssets(entries)
}

function detectLooseSkinRoots(entries: Entry[]): string[][] {
  const rawRoots: string[][] = []
  for (const entry of entries) {
    const name = entry.lower.at(-1)!
    if (name === 'active.txt') {
      rawRoots.push(entry.lower.slice(0, -1))
      continue
    }
    if (isTexture2DPng(entry)) {
      rawRoots.push(entry.lower.slice(0, entry.lower.indexOf('texture2d')))
      continue
    }
    if (name.endsWith('.png') && name.includes('atlas')) {
      if (bareAtlasPng.test(name)) {
        // Bare atlas0.png lives inside <SkinName>/<CollectionDir>/atlas0.png
        rawRoots.push(entry.lower.length >= 2 ? entry.lower.slice(0, -2) : [])
      } else {
        // Prefixed Hornet_atlas0.png lives directly inside <SkinName>/Hornet_atlas0.png
        rawRoots.push(entry.lower.slice(0, -1))
      }
    }
  }
  const unique = new Map<string, string[]>()
  for (const root of rawRoots) unique.set(root.join('/'), root)
  const list = [...unique.values()]
  // Drop any root that is nested inside a shallower skin root (e.g. a collection subfolder next to Texture2D)
  return list.filter(root => !list.some(other =>
    other.length < root.length && other.every((seg, idx) => root[idx] === seg)))
}

function commonPathPrefix(paths: string[][]): string[] {
  if (!paths.length) return []
  const first = paths[0]
  let len = first.length
  for (const current of paths.slice(1)) {
    let i = 0
    while (i < len && i < current.length && first[i] === current[i]) i++
    len = i
  }
  return first.slice(0, len)
}

function deriveFlatSkinFolder(entries: Entry[]): string {
  const collectionDir = entries.find(entry =>
    entry.parts.length >= 2
    && entry.lower[0] !== 'texture2d'
    && !isAttachment(entry.parts, true))?.parts[0]
  if (collectionDir && !deviceName.test(collectionDir)) return collectionDir

  const firstPng = entries.find(entry => entry.lower.at(-1)!.endsWith('.png'))?.parts.at(-1)
  if (firstPng) {
    const stem = firstPng.slice(0, -4).replace(/[. ]+$/, '')
    if (stem && !deviceName.test(stem)) return stem
  }
  return 'CustomSkin'
}

function planSkin(entries: Entry[]): InstallInstruction[] {
  assertNoRuntimeFiles(entries)
  if (entries.some(({ lower }) => lower.at(-1)!.endsWith('.dll'))) {
    throw new Error('皮肤压缩包不应包含 DLL 文件')
  }
  const customizerRoots: string[][] = []
  for (const { lower } of entries) {
    const idx = lower.indexOf('customizer')
    if (idx >= 0 && idx < lower.length - 1) customizerRoots.push(lower.slice(0, idx + 1))
  }
  const explicitRoot = uniqueRoots(customizerRoots)
  const items: Array<{ source: string; destination: string }> = []
  if (explicitRoot) {
    for (const entry of entries) {
      if (!hasPrefix(entry.lower, explicitRoot)) continue
      const relParts = entry.parts.slice(explicitRoot.length)
      if (!relParts.length || isAttachment(relParts, false)) continue
      items.push({
        source: entry.source,
        destination: [DATA_FOLDER, 'Mods', 'Customizer', ...relParts].join('/'),
      })
    }
  } else {
    const skinRoots = detectLooseSkinRoots(entries)
    if (!skinRoots.length) throw new Error('没有找到皮肤贴图文件')
    if (skinRoots.some(root => root.length === 0)) {
      // Author zipped the contents of a skin folder directly at archive root (no outer skin name folder):
      // wrap inside a dedicated subfolder under Customizer/ so Customizer.dll & CustomizerT2D.dll can load it.
      const flatPayload = entries.filter(entry => !isAttachment(entry.parts, false))
      const skinFolder = deriveFlatSkinFolder(flatPayload)
      for (const entry of flatPayload) {
        items.push({
          source: entry.source,
          destination: [DATA_FOLDER, 'Mods', 'Customizer', skinFolder, ...entry.parts].join('/'),
        })
      }
    } else {
      const wrapper = commonPathPrefix(skinRoots.map(root => root.slice(0, -1)))
      for (const entry of entries) {
        if (!skinRoots.some(skinRoot => hasPrefix(entry.lower, skinRoot))) continue
        const relParts = entry.parts.slice(wrapper.length)
        if (!relParts.length || isAttachment(relParts, false)) continue
        items.push({
          source: entry.source,
          destination: [DATA_FOLDER, 'Mods', 'Customizer', ...relParts].join('/'),
        })
      }
    }
  }
  if (!items.length) throw new Error('没有找到可安装的皮肤文件')
  return appendSkinActiveFiles(collectSafeCopies(items))
}

function planAssets(entries: Entry[]): CopyInstruction[] {
  assertNoRuntimeFiles(entries)
  if (entries.some(({ lower }) => lower.at(-1)!.endsWith('.dll'))) {
    throw new Error('资产替换包不应包含 DLL 文件')
  }
  const assetEntries = entries.filter(({ parts }) => assetExt.test(parts.at(-1)!))
  if (!assetEntries.length) throw new Error('没有找到 Unity 资产文件')
  const firstDir = assetEntries[0].lower.slice(0, -1)
  let commonLen = firstDir.length
  for (const entry of assetEntries.slice(1)) {
    const dir = entry.lower.slice(0, -1)
    let i = 0
    while (i < commonLen && i < dir.length && firstDir[i] === dir[i]) i++
    commonLen = i
  }
  const root = firstDir.slice(0, commonLen)
  const items: Array<{ source: string; destination: string }> = []
  for (const entry of entries) {
    if (!hasPrefix(entry.lower, root)) continue
    const relParts = entry.parts.slice(root.length)
    if (!relParts.length || isAttachment(relParts, false)) continue
    items.push({
      source: entry.source,
      destination: [DATA_FOLDER, ...relParts].join('/'),
    })
  }
  if (!items.length) throw new Error('没有找到可安装的 Unity 资产文件')
  return collectSafeCopies(items)
}

function melonRouteOf(parts: string[]): { route: MelonRoute; offset: number } | undefined {
  const lower = parts.map(part => part.toLowerCase())
  const mlloaderIdx = lower.indexOf('mlloader')
  if (mlloaderIdx >= 0 && mlloaderIdx + 2 < parts.length) {
    const sub = lower[mlloaderIdx + 1]
    const route = canonicalMelonRoute(sub)
    if (route) return { route, offset: mlloaderIdx + 2 }
  }
  for (let i = 0; i < lower.length - 1; i++) {
    const seg = lower[i]
    if (seg === 'mods' || seg === 'userdata' || seg === 'userlibs') {
      if (seg === 'mods' && lower[i + 1] === 'customizer') return undefined
      return { route: canonicalMelonRoute(seg)!, offset: i + 1 }
    }
  }
  return undefined
}

function canonicalMelonRoute(segment: string): MelonRoute | undefined {
  switch (segment.toLowerCase()) {
    case 'mods': return 'Mods'
    case 'plugins': return 'Plugins'
    case 'userdata': return 'UserData'
    case 'userlibs': return 'UserLibs'
    default: return undefined
  }
}

function hasExplicitMelonStructure(entries: Entry[]): boolean {
  if (entries.some(({ lower }) => lower.includes('melonloader'))) return false
  if (entries.some(({ lower }) => lower.includes('bepinex'))) return false
  if (entries.some(({ parts }) => assemblyFile.test(parts.at(-1)!))) return false
  return entries.some(({ parts }) => melonRouteOf(parts) !== undefined)
}

function planMelonMod(entries: Entry[], layout: MelonTargetLayout = 'mlloader'): CopyInstruction[] {
  assertNoRuntimeFiles(entries)
  if (entries.some(({ lower }) => lower.includes('melonloader'))) {
    throw new Error('此压缩包包含不完整的 MelonLoader 框架目录')
  }
  if (entries.some(({ parts }) => assemblyFile.test(parts.at(-1)!))) {
    throw new Error('MelonLoader 模组不应包含 Assembly-CSharp 程序集')
  }
  // Compute common wrapper directory prefix before MelonLoader anchor folders so wrapper attachments
  // (e.g. Release/README.md) are cleanly ignored while stray payload files are still rejected.
  const anchorPrefixes: string[][] = []
  for (const { parts, lower } of entries) {
    const explicit = melonRouteOf(parts)
    if (!explicit) continue
    const anchorStart = lower.indexOf('mlloader') >= 0
      ? lower.indexOf('mlloader')
      : explicit.offset - 1
    anchorPrefixes.push(lower.slice(0, anchorStart))
  }
  const wrapper = anchorPrefixes.length ? uniqueRoots(anchorPrefixes) ?? [] : []

  const payloads: MelonPayload[] = []
  for (const entry of entries) {
    const explicit = melonRouteOf(entry.parts)
    if (!explicit) {
      const relParts = hasPrefix(entry.lower, wrapper) ? entry.parts.slice(wrapper.length) : entry.parts
      if (isAttachment(relParts, true)) continue
      // Allow top-level Plugins/ sibling alongside explicit Mods/UserData/UserLibs
      const pluginsIdx = entry.lower.indexOf('plugins')
      if (pluginsIdx >= 0 && pluginsIdx < entry.parts.length - 1) {
        payloads.push({
          source: entry.source,
          route: 'Plugins',
          relative: entry.parts.slice(pluginsIdx + 1).join('/'),
        })
        continue
      }
      throw new Error('无法确定 MelonLoader 模组文件的安装目录：' + entry.source)
    }
    const relative = entry.parts.slice(explicit.offset)
    if (relative.slice(0, -1).some(part => /^(?:bepinex|mlloader|melonloader|.+_data)$/i.test(part))) {
      throw new Error('MelonLoader 模组目录中包含另一套安装布局：' + entry.source)
    }
    payloads.push({
      source: entry.source,
      route: explicit.route,
      relative: relative.join('/'),
    })
  }
  if (!payloads.length) throw new Error('没有找到可安装的 MelonLoader 模组文件')
  const basePrefix = layout === 'standalone' ? [] : ['MLLoader']
  return collectSafeCopies(payloads.map(({ source, route, relative }) => ({
    source,
    destination: [...basePrefix, route, relative].join('/'),
  })))
}

function routeOf(parts: string[]) {
  const offset = parts[0].toLowerCase() === 'bepinex' ? 1 : 0
  const route = parts[offset]?.toLowerCase()
  if (parts.length > offset + 1 && (route === 'plugins' || route === 'patchers' || route === 'config')) {
    return { route, offset: offset + 1 } as const
  }
}

function findPackageRoot(entries: Entry[]) {
  let folder: string | undefined
  let scoped = entries
  while (true) {
    const dlls = scoped.filter(entry => /\.dll$/i.test(entry.parts.at(-1)!))
    const hasRoute = scoped.some(entry => routeOf(entry.parts))
    if (hasRoute || dlls.some(entry => entry.parts.length === 1)) break
    if (!dlls.length) {
      // Allow wrapper folder around explicit BepInEx/plugins|patchers|config even without a DLL
      const candidate = scoped.find(entry => entry.parts.length > 1 && !isAttachment(entry.parts, true))
      const next = candidate?.parts[0]
      if (!next || /^bepinex$/i.test(next) || foreignFolder.test(next)) {
        throw new Error('没有找到 BepInEx 插件 DLL')
      }
      const sameFolder = (entry: Entry) => entry.parts.length > 1 && entry.parts[0].toLowerCase() === next.toLowerCase()
      if (scoped.some(entry => !sameFolder(entry) && !isAttachment(entry.parts, true))) {
        throw new Error('没有找到 BepInEx 插件 DLL')
      }
      scoped = scoped.filter(sameFolder).map(entry => ({
        source: entry.source,
        parts: entry.parts.slice(1),
        lower: entry.lower.slice(1),
      }))
      folder = next
      continue
    }
    const pluginDirectories = new Set(dlls.filter(({ parts }) => parts.length === 2
      && !foreignFolder.test(parts[0]) && parts[1].toLowerCase() === parts[0].toLowerCase() + '.dll')
      .map(({ parts }) => parts[0].toLowerCase()))
    if (pluginDirectories.size > 1) {
      const inPlugin = ({ parts }: Entry) => parts.length > 1 && pluginDirectories.has(parts[0].toLowerCase())
      if (scoped.every(entry => inPlugin(entry) || isAttachment(entry.parts, true))) {
        return { scoped: scoped.filter(inPlugin), siblings: true, folder: undefined }
      }
    }
    const next = dlls[0].parts[0]
    const sameFolder = (entry: Entry) => entry.parts.length > 1 && entry.parts[0].toLowerCase() === next.toLowerCase()
    if (/^bepinex$/i.test(next) || foreignFolder.test(next)
      || scoped.some(entry => !sameFolder(entry) && !isAttachment(entry.parts, true))) {
      throw new Error('无法确定压缩包的插件根目录')
    }
    scoped = scoped.filter(sameFolder).map(entry => ({
      source: entry.source,
      parts: entry.parts.slice(1),
      lower: entry.lower.slice(1),
    }))
    folder = next
  }
  return { scoped, folder, siblings: false }
}

function privatePluginFolder(payload: BepPayload[], alwaysWrap: boolean) {
  const plugins = payload.filter(file => file.route === 'plugins')
  const names = new Set(plugins.map(file => file.relative.toLowerCase()))
  const dlls = plugins.map(file => file.relative).filter(name => !name.includes('/') && /\.dll$/i.test(name)).sort()
  if (!dlls.length) return
  const stems = dlls.map(name => name.slice(0, -4))
  const stem = stems.find(name => names.has(name.toLowerCase() + '.deps.json'))
    ?? stems.find(name => names.has(name.toLowerCase() + '.pdb')) ?? stems[0]
  if (!alwaysWrap) {
    const symbols = [stem + '.dll', stem + '.pdb', stem + '.xml'].map(name => name.toLowerCase())
    if (plugins.every(file => symbols.includes(file.relative.toLowerCase()))) return
  }
  if (!stem || /[. ]$/.test(stem) || deviceName.test(stem)) throw new Error('插件名称不能用作目录：' + stem)
  return stem
}

function melonManifest(name: string): string {
  return JSON.stringify(
    {
      name,
      version_number: '1.0.0',
      description: `${name} (installed by Heybox)`,
      dependencies: [],
    },
    null,
    2,
  )
}

function planBepInExPlugin(
  entries: Entry[],
  options?: { dllHint?: DllLoaderHint; melonLayout?: MelonTargetLayout },
): InstallResult {
  assertNoRuntimeFiles(entries)
  if (entries.some(({ parts }) => assemblyFile.test(parts.at(-1)!))) {
    throw new Error('此压缩包包含 Assembly 程序集替换文件')
  }
  const { scoped, folder, siblings } = findPackageRoot(entries)
  const looseDll = scoped.some(entry => entry.parts.length === 1 && /\.dll$/i.test(entry.parts[0]))
  const packageRoute = (parts: string[]) =>
    looseDll && folder && parts[0].toLowerCase() === 'config' ? undefined : routeOf(parts)
  const hasExplicit = scoped.some(entry => packageRoute(entry.parts))
  const mirroredResources = new Set<string>()
  for (const { parts } of scoped) {
    const explicit = routeOf(parts)
    if (explicit?.route !== 'plugins') continue
    const relative = parts.slice(explicit.offset).join('/')
    if (/^(?:languages\/[^/]+\.json|audio\/[^/]+\.wav)$/i.test(relative)) mirroredResources.add(relative)
  }
  const payload: BepPayload[] = []
  for (const { source, parts } of scoped) {
    const explicit = packageRoute(parts)
    if (!explicit && mirroredResources.has(parts.join('/'))) continue
    if (!explicit && parts.length === 1 && saveFile.test(parts[0])) continue
    if (!explicit && !(folder && !hasExplicit) && isAttachment(parts, !looseDll)) continue
    if (!explicit && ((!looseDll && !siblings) || foreignFolder.test(parts[0]) || /^bepinex$/i.test(parts[0]))) {
      throw new Error('无法确定文件的安装目录：' + source)
    }
    const relative = parts.slice(explicit?.offset ?? 0)
    if (relative.slice(0, -1).some(part => /^(?:bepinex|monobleedingedge|melonloader|mlloader|.+_data)$/i.test(part))) {
      throw new Error('插件目录中包含另一套安装布局：' + source)
    }
    const route = explicit?.route ?? 'plugins'
    if (route === 'config' && (/\.dll$/i.test(relative.at(-1)!) || relative.join('/').toLowerCase() === 'bepinex.cfg')) {
      throw new Error('不支持此 BepInEx 配置文件：' + source)
    }
    payload.push({ source, route, relative: relative.join('/') })
  }
  if (!payload.length) throw new Error('没有找到可安装的 BepInEx 插件文件')
  if (!hasExplicit && !payload.some(file => file.route !== 'config' && /\.dll$/i.test(file.relative))) {
    throw new Error('没有找到 BepInEx 插件 DLL')
  }

  const dllHint = options?.dllHint ?? 'unknown'
  const hasExplicitBepInExAnchor = scoped.some(({ lower }) => lower[0] === 'bepinex')

  // If DLL binary inspection identifies a loose (or ambiguous Plugins/) archive as MelonLoader,
  // route ONLY to MelonLoader (strictly NO dual copy).
  if (!hasExplicitBepInExAnchor && (dllHint === 'melon-mod' || dllHint === 'melon-plugin')) {
    const layout = options?.melonLayout ?? 'mlloader'
    const basePrefix = layout === 'standalone' ? [] : ['MLLoader']
    const melonRoute: MelonRoute = dllHint === 'melon-plugin' ? 'Plugins' : 'Mods'
    // Bridge bundles MelonLoader 0.5.7 (which only scans top-level Mods/*.dll), so strip
    // non-essential attachments (README/manifest/icon) and keep pure DLL-only loose mods flat
    // even if wrapped in a release folder; under standalone MelonLoader 0.6+/0.7+, wrap into a
    // per-mod folder with manifest.json.
    const melonPayload = layout === 'mlloader' && !hasExplicit
      ? payload.filter(item => !isAttachment(item.relative.split('/'), false))
      : payload
    const needsCompanionFolder = privatePluginFolder(melonPayload, false)
    const wrapFolder = layout === 'standalone'
      ? (!hasExplicit && folder ? folder : privatePluginFolder(melonPayload, !hasExplicit))
      : (needsCompanionFolder ? (!hasExplicit && folder ? folder : needsCompanionFolder) : undefined)
    const items = melonPayload.map(({ source, route, relative }) => {
      const targetRoute: MelonRoute = route === 'config' ? 'UserData' : melonRoute
      const destParts = [
        ...basePrefix,
        targetRoute,
        ...(targetRoute !== 'UserData' && wrapFolder ? [wrapFolder] : []),
        relative,
      ]
      return { source, destination: destParts.join('/') }
    })
    const instructions: InstallInstruction[] = collectSafeCopies(items)
    // Standalone MelonLoader skips wrapped subfolder mods unless manifest.json exists in the subfolder
    if (layout === 'standalone' && wrapFolder) {
      const hasManifest = items.some(item => item.destination.toLowerCase().endsWith('/manifest.json'))
      if (!hasManifest) {
        instructions.push({
          type: 'generatefile',
          destination: [...basePrefix, melonRoute, wrapFolder, 'manifest.json'].join('/'),
          data: melonManifest(wrapFolder),
        })
      }
    }
    return { instructions, modType: MELON_MOD_TYPE }
  }

  const pluginFolder = !hasExplicit && folder ? folder : privatePluginFolder(payload, !hasExplicit)
  const items = payload.map(({ source, route, relative }) => {
    const resolvedRoute: BepRoute = !hasExplicit && route === 'plugins' && dllHint === 'bepinex-patcher'
      ? 'patchers'
      : route
    const destination = [
      'BepInEx',
      resolvedRoute,
      ...(resolvedRoute === 'plugins' && pluginFolder ? [pluginFolder] : []),
      ...(resolvedRoute === 'patchers' && !hasExplicit && pluginFolder ? [pluginFolder] : []),
      relative,
    ].join('/')
    return { source, destination }
  })
  return { instructions: collectSafeCopies(items), modType: PLUGIN_TYPE }
}

export function detectDllLoaderFromText(contents: string[]): DllLoaderHint {
  let isBep = false
  let isBepPatcher = false
  let isMelon = false
  let isMelonPlugin = false
  for (const content of contents) {
    if (content.includes('BepInEx')) {
      isBep = true
      if (content.includes('BepInEx.Preloader.Core.Patching')) isBepPatcher = true
    } else if (content.includes('MelonLoader')) {
      isMelon = true
      if (content.includes('MelonPlugin')) isMelonPlugin = true
    }
  }
  if (isBep && !isMelon) return isBepPatcher ? 'bepinex-patcher' : 'bepinex-plugin'
  if (isMelon && !isBep) return isMelonPlugin ? 'melon-plugin' : 'melon-mod'
  return 'unknown'
}

export function classifyArchive(files: string[]): InstallerKind | undefined {
  let entries: Entry[]
  try {
    entries = readEntries(files)
  } catch {
    return undefined
  }
  if (!entries.length || hasFomodConfig(entries)) return undefined

  if (findBridgeRoot(entries) !== undefined) return 'bridge'
  if (findBepInExRuntimeRoot(entries) !== undefined) return 'bepinex-runtime'
  if (findMelonLoaderRuntimeRoot(entries) !== undefined) return 'melonloader-runtime'

  try {
    assertNoRuntimeFiles(entries)
  } catch {
    return undefined
  }

  if (findGameDataRoot(entries) !== undefined) {
    try {
      return planGameData(entries).length > 0 ? 'game-data' : undefined
    } catch {
      return undefined
    }
  }

  if (entries.some(({ parts }) => assemblyFile.test(parts.at(-1)!))) {
    try {
      return planAssembly(entries).length > 0 ? 'assembly-dll' : undefined
    } catch {
      return undefined
    }
  }

  if (isSkinArchive(entries)) {
    try {
      return planSkin(entries).length > 0 ? 'skin' : undefined
    } catch {
      return undefined
    }
  }

  if (hasExplicitMelonStructure(entries)) {
    try {
      return planMelonMod(entries).length > 0 ? 'melonloader-mod' : undefined
    } catch {
      return undefined
    }
  }

  try {
    if (planBepInExPlugin(entries).instructions.length > 0) return 'bepinex-plugin'
  } catch {
    // fall through to assets
  }

  if (entries.some(({ parts }) => assetExt.test(parts.at(-1)!))) {
    try {
      return planAssets(entries).length > 0 ? 'assets' : undefined
    } catch {
      return undefined
    }
  }

  return undefined
}

export function testKind(kind: InstallerKind, files: string[], gameId: number | string) {
  const supported = String(gameId) === String(GAME_ID) && classifyArchive(files) === kind
  return { supported, requiredFiles: [] }
}

export function installKind(
  kind: InstallerKind,
  files: string[],
  options?: { dllHint?: DllLoaderHint; melonLayout?: MelonTargetLayout },
): InstallResult {
  const entries = readEntries(files)
  if (!entries.length) throw new Error('压缩包内没有可安装的文件')
  if (hasFomodConfig(entries)) throw new Error('FOMOD 安装包应由 FOMOD 安装器处理')

  switch (kind) {
    case 'bridge': {
      const root = findBridgeRoot(entries)
      if (!root) throw new Error('没有找到 BepInEx + MLLoader Bridge 根目录')
      return { instructions: planRuntime(entries, root), modType: BRIDGE_TYPE }
    }
    case 'bepinex-runtime': {
      const root = findBepInExRuntimeRoot(entries)
      if (!root) throw new Error('没有找到 BepInEx 框架根目录')
      return { instructions: planRuntime(entries, root), modType: BEPINEX_RUNTIME_TYPE }
    }
    case 'melonloader-runtime': {
      const root = findMelonLoaderRuntimeRoot(entries)
      if (!root) throw new Error('没有找到 MelonLoader 框架根目录')
      return { instructions: planRuntime(entries, root), modType: MELONLOADER_RUNTIME_TYPE }
    }
    case 'game-data':
      return { instructions: planGameData(entries), modType: GAME_DATA_TYPE }
    case 'assembly-dll':
      return { instructions: planAssembly(entries), modType: ASSEMBLY_TYPE }
    case 'melonloader-mod':
      return {
        instructions: planMelonMod(entries, options?.melonLayout ?? 'mlloader'),
        modType: MELON_MOD_TYPE,
      }
    case 'bepinex-plugin':
      return planBepInExPlugin(entries, options)
    case 'skin':
      return { instructions: planSkin(entries), modType: SKIN_TYPE }
    case 'assets':
      return { instructions: planAssets(entries), modType: ASSETS_TYPE }
  }
}

export function testPlugin(files: string[], gameId: number | string) {
  return testKind('bepinex-plugin', files, gameId)
}

export function installPlugin(
  files: string[],
  options?: { dllHint?: DllLoaderHint; melonLayout?: MelonTargetLayout },
) {
  return installKind('bepinex-plugin', files, options)
}
