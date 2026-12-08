export const GAME_ID = 1030300
export const PLUGIN_TYPE = `${GAME_ID}-bepinex-plugin`

type Entry = { source: string; path: string; parts: string[] }
type Copy = { type: 'copy'; source: string; destination: string }

const metadata = /^(?:manifest\.json|icon\.png|(?:readme|changelog|licen[cs]e|copying)(?:\.[^/]+)?)$/i
const deviceName = /^(?:con|prn|aux|nul|conin\$|conout\$|(?:com|lpt)[1-9¹²³]) *(?:\.|$)/i
const invalidCharacter = /[<>:"|?*\x00-\x1f]/
const reservedFolder = /^(?:bepinex|core|patchers|config|managed|monobleedingedge|doorstop_libs|melonloader|.+_data)$/i
const runtimeFile = /^(?:winhttp\.dll|version\.dll|dxgi\.dll|doorstop_config\.ini|\.doorstop_version|bepinex\.dll|0harmony\.dll|unityplayer\.dll|assembly-csharp\.dll)$/i

function readEntries(files: string[]) {
  const entries: Entry[] = []
  for (const source of files) {
    const path = source.replaceAll('\\', '/').replace(/^(?:\.\/)+/, '')
    if (!path) continue
    const directory = path.endsWith('/')
    const parts = (directory ? path.slice(0, -1) : path).split('/')
    if (parts.some(part => !part || part === '.' || part === '..' || /[. ]$/.test(part)
      || invalidCharacter.test(part) || deviceName.test(part))) {
      throw new Error(`压缩包路径无效：${source}`)
    }
    if (!directory) entries.push({ source, path, parts })
  }
  return entries
}

function planCopies(files: string[]) {
  const entries = readEntries(files)
  const dlls = entries.filter(entry => /\.dll$/i.test(entry.path))
  const dll = dlls.find(entry => entry.parts.slice(0, -1).some(part => part.toLowerCase() === 'plugins')) ?? dlls[0]
  if (!dll) throw new Error('没有找到 BepInEx 插件 DLL')
  const folders = dll.parts.slice(0, -1)
  const anchor = folders.findIndex(part => part.toLowerCase() === 'plugins')
  const explicit = anchor >= 0
  const root = folders.slice(0, anchor + 1).join('/').toLowerCase()
  const wrapper = explicit ? folders.slice(0, anchor) : folders.slice(0, 1)
  if (explicit && wrapper.at(-1)?.toLowerCase() === 'bepinex') wrapper.pop()
  if (wrapper.some(part => reservedFolder.test(part))) {
    throw new Error('此目录结构不属于通用 BepInEx 插件')
  }
  const pluginFolder = folders[0]?.toLowerCase()
  const dllStem = dll.path.slice(0, -4).toLowerCase()
  const copies: Copy[] = []
  const destinations = new Set<string>()
  const directories = new Set<string>()
  for (const entry of entries) {
    const lower = entry.path.toLowerCase()
    const name = entry.parts.at(-1)!
    const directory = entry.parts.slice(0, -1).join('/').toLowerCase()
    let relative = entry.path
    if (explicit && lower.startsWith(root + '/')) {
      relative = entry.parts.slice(anchor + 1).join('/')
    } else if (metadata.test(name) && (!directory || (explicit && (root + '/').startsWith(directory + '/')))) {
      continue
    } else {
      const inPluginFolder = pluginFolder && lower.startsWith(pluginFolder + '/')
      const standaloneFile = !pluginFolder && (entry === dll || lower === dllStem + '.pdb' || lower === dllStem + '.xml')
      if (explicit || !(inPluginFolder || standaloneFile)) {
        throw new Error(`无法确定文件的插件安装目录：${entry.source}`)
      }
    }
    const relativeFolders = relative.split('/').slice(0, -1)
    if (relativeFolders.some(part => /^(?:bepinex|monobleedingedge|.+_data)$/i.test(part))) {
      throw new Error(`插件目录中包含另一套安装布局：${entry.source}`)
    }
    if (runtimeFile.test(name) || /\.(?:bat|cmd|exe|ps1|sh)$/i.test(name)) {
      throw new Error(`此压缩包包含加载器或安装程序：${entry.source}`)
    }
    const destination = `BepInEx/plugins/${relative}`
    const key = destination.toLowerCase()
    if (destinations.has(key) || directories.has(key)) throw new Error(`目标路径重复：${destination}`)
    const pieces = key.split('/')
    pieces.pop()
    while (pieces.length) {
      const parent = pieces.join('/')
      if (destinations.has(parent)) throw new Error(`文件阻挡了目标目录：${destination}`)
      directories.add(parent)
      pieces.pop()
    }
    destinations.add(key)
    copies.push({ type: 'copy', source: entry.source, destination })
  }
  if (!explicit && pluginFolder && !entries.some(entry => entry.parts.length === 2 && /\.dll$/i.test(entry.path))) {
    throw new Error('缺少位于插件目录中的 DLL')
  }
  return copies
}

export function testPlugin(files: string[], gameId: number | string) {
  let supported = false
  if (String(gameId) === String(GAME_ID)) {
    try {
      supported = planCopies(files).length > 0
    } catch {
      supported = false
    }
  }
  return { supported, requiredFiles: [] }
}

export function installPlugin(files: string[]) {
  return { instructions: planCopies(files), modType: PLUGIN_TYPE }
}
