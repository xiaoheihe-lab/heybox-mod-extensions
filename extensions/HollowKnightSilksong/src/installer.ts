export const GAME_ID = 1030300
export const PLUGIN_TYPE = `${GAME_ID}-bepinex-plugin`

type Entry = { source: string; parts: string[] }
type Route = 'plugins' | 'patchers' | 'config'
type Payload = { source: string; route: Route; relative: string }
type Copy = { type: 'copy'; source: string; destination: string }

const metadata = /^(?:manifest\.json|icon\.png|(?:readme|changes|changelog|licen[cs]e|copying|third.party.notices?|使用说明|安装说明|说明)(?:[._ -].*)?|(?:preview|screenshot)\.(?:png|jpe?g|webp))$/i
const deviceName = /^(?:con|prn|aux|nul|conin\$|conout\$|(?:com|lpt)[1-9¹²³]) *(?:\.|$)/i
const invalidCharacter = /[<>:"|?*\x00-\x1f]/
const foreignFolder = /^(?:core|monomod|managed|monobleedingedge|doorstop_libs|melonloader|mlloader|mods|userdata|userlibs|.+_data)$/i
const runtimeFile = /^(?:winhttp\.dll|version\.dll|dxgi\.dll|doorstop_config\.ini|\.doorstop_version|bepinex\.dll|0harmony\.dll|unityplayer\.dll|assembly-csharp\.dll)$/i
const systemFile = /^(?:\.ds_store|thumbs\.db|desktop\.ini|\._.*)$/i
const saveFile = /^user\d+\.dat(?:\.bak\d*)?$/i

function readEntries(files: string[]) {
  const entries: Entry[] = []
  const paths = new Set<string>()
  for (const source of files) {
    const path = source.replaceAll('\\', '/').replace(/^(?:\.\/)+/, '')
    if (!path) continue
    const directory = path.endsWith('/')
    const parts = (directory ? path.slice(0, -1) : path).split('/')
    if (parts.some(part => !part || part === '.' || part === '..' || /[. ]$/.test(part)
      || invalidCharacter.test(part) || deviceName.test(part))) {
      throw new Error('压缩包路径无效：' + source)
    }
    const name = parts.at(-1)!
    if (directory || parts.some(part => part.toLowerCase() === '__macosx') || systemFile.test(name)) continue
    const key = path.toLowerCase()
    if (paths.has(key)) throw new Error('压缩包文件重复：' + source)
    paths.add(key)
    if (runtimeFile.test(name) || /\.(?:bat|cmd|exe|ps1|sh|msi|mm\.dll)$/i.test(name)) {
      throw new Error('此压缩包包含加载器或其他安装程序：' + source)
    }
    entries.push({ source, parts })
  }
  return entries
}

function routeOf(parts: string[]) {
  const offset = parts[0].toLowerCase() === 'bepinex' ? 1 : 0
  const route = parts[offset]?.toLowerCase()
  if (parts.length > offset + 1 && (route === 'plugins' || route === 'patchers' || route === 'config')) {
    return { route, offset: offset + 1 } as const
  }
}

function isAttachment(parts: string[], outsidePayload: boolean) {
  if (/^(?:docs?|screenshots?|artwork)$/i.test(parts[0]) && outsidePayload) return true
  if (parts.length !== 1) return false
  const name = parts[0]
  return metadata.test(name) || /\.md$/i.test(name) || saveFile.test(name)
    || (outsidePayload && /\.(?:txt|png|jpe?g|webp|dat)$/i.test(name))
}

function findPackageRoot(entries: Entry[]) {
  let folder: string | undefined
  let scoped = entries
  while (true) {
    const dlls = scoped.filter(entry => /\.dll$/i.test(entry.parts.at(-1)!))
    if (!dlls.length) throw new Error('没有找到 BepInEx 插件 DLL')
    if (scoped.some(entry => routeOf(entry.parts)) || dlls.some(entry => entry.parts.length === 1)) break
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
    scoped = scoped.filter(sameFolder).map(entry => ({ source: entry.source, parts: entry.parts.slice(1) }))
    folder = next
  }
  return { scoped, folder, siblings: false }
}

function privatePluginFolder(payload: Payload[]) {
  const plugins = payload.filter(file => file.route === 'plugins')
  const names = new Set(plugins.map(file => file.relative.toLowerCase()))
  const dlls = plugins.map(file => file.relative).filter(name => !name.includes('/') && /\.dll$/i.test(name)).sort()
  if (!dlls.length) return
  const stems = dlls.map(name => name.slice(0, -4))
  const stem = stems.find(name => names.has(name.toLowerCase() + '.deps.json'))
    ?? stems.find(name => names.has(name.toLowerCase() + '.pdb')) ?? stems[0]
  const symbols = [stem + '.dll', stem + '.pdb', stem + '.xml'].map(name => name.toLowerCase())
  if (plugins.every(file => symbols.includes(file.relative.toLowerCase()))) return
  if (!stem || /[. ]$/.test(stem) || deviceName.test(stem)) throw new Error('插件名称不能用作目录：' + stem)
  return stem
}

function planCopies(files: string[]) {
  const { scoped, folder, siblings } = findPackageRoot(readEntries(files))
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
  const payload: Payload[] = []
  for (const { source, parts } of scoped) {
    const explicit = packageRoute(parts)
    if (!explicit && mirroredResources.has(parts.join('/'))) continue
    if (!explicit && parts.length === 1 && saveFile.test(parts[0])) continue
    if (!explicit && !(folder && !hasExplicit) && isAttachment(parts, !looseDll)) continue
    if (!explicit && ((!looseDll && !siblings) || foreignFolder.test(parts[0]) || /^bepinex$/i.test(parts[0]))) {
      throw new Error('无法确定文件的安装目录：' + source)
    }
    const relative = parts.slice(explicit?.offset ?? 0)
    if (relative.slice(0, -1).some(part => /^(?:bepinex|monobleedingedge|melonloader|.+_data)$/i.test(part))) {
      throw new Error('插件目录中包含另一套安装布局：' + source)
    }
    const route = explicit?.route ?? 'plugins'
    if (route === 'config' && (/\.dll$/i.test(relative.at(-1)!) || relative.join('/').toLowerCase() === 'bepinex.cfg')) {
      throw new Error('不支持此 BepInEx 配置文件：' + source)
    }
    payload.push({ source, route, relative: relative.join('/') })
  }
  if (!payload.some(file => file.route !== 'config' && /\.dll$/i.test(file.relative))) throw new Error('没有找到 BepInEx 插件 DLL')

  const pluginFolder = !hasExplicit && folder ? folder : privatePluginFolder(payload)
  const copies: Copy[] = []
  const destinations = new Set<string>()
  const directories = new Set<string>()
  for (const { source, route, relative } of payload) {
    const destination = ['BepInEx', route, ...(route === 'plugins' && pluginFolder ? [pluginFolder] : []), relative].join('/')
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
    copies.push({ type: 'copy', source, destination })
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
