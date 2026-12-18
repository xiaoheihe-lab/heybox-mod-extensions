/**
 * 多平台扩展公共类型与路径/平台辅助模块。
 *
 * 与 `heybox-mod-api`（1.26+）及 `hb-pc-mod-sdk` 多平台运行时契约严格对齐，
 * 同时对旧版仅支持 `GameStoreHelper.findByAppId` 的宿主运行时保持 100% 向后兼容。
 */

export type ModPlatformId =
  | 'steam'
  | 'epic'
  | 'gog'
  | 'xbox'
  | 'heybox'
  | 'wegame'
  | 'battlenet'
  | 'local'
  | (string & {})

export type PlatformSupportLevel = 'full' | 'partial' | 'unverified' | 'unsupported'

export type PlatformDeploymentMode = 'auto' | 'hardlink' | 'copy'

export interface SteamPlatformManifestConfig {
  readonly ids: readonly string[]
  readonly support?: PlatformSupportLevel
  readonly layoutGroup?: string
  readonly deploymentMode?: PlatformDeploymentMode
  readonly limitations?: readonly string[]
}

export interface EpicPlatformManifestConfig {
  readonly catalogNamespaces?: readonly string[]
  readonly appNames?: readonly string[]
  readonly catalogItemIds?: readonly string[]
  readonly support?: PlatformSupportLevel
  readonly layoutGroup?: string
  readonly deploymentMode?: PlatformDeploymentMode
  readonly limitations?: readonly string[]
}

export interface GenericPlatformManifestConfig {
  readonly ids?: readonly string[]
  readonly packageFamilyNames?: readonly string[]
  readonly support?: PlatformSupportLevel
  readonly layoutGroup?: string
  readonly deploymentMode?: PlatformDeploymentMode
  readonly limitations?: readonly string[]
}

export interface ExtensionPlatformsManifest {
  readonly steam?: SteamPlatformManifestConfig
  readonly epic?: EpicPlatformManifestConfig
  readonly gog?: GenericPlatformManifestConfig
  readonly xbox?: GenericPlatformManifestConfig
  readonly heybox?: GenericPlatformManifestConfig
  readonly wegame?: GenericPlatformManifestConfig
  readonly battlenet?: GenericPlatformManifestConfig
  readonly local?: GenericPlatformManifestConfig
  readonly [platform: string]:
    | SteamPlatformManifestConfig
    | EpicPlatformManifestConfig
    | GenericPlatformManifestConfig
    | undefined
}

export interface PlatformSourceEntry {
  readonly namespace: string
  readonly externalId: string
}

export interface IExtensionPlatformContext {
  readonly platform: ModPlatformId
  readonly instanceKey: string
  readonly gameKey: string
  readonly platformAppId?: string
  readonly gamePath?: string
  readonly executablePath?: string
  readonly writableContentRoot?: string
  readonly discoverySource?: 'host' | 'store-scan' | 'manual' | 'extension' | 'ledger'
  readonly sources?: readonly PlatformSourceEntry[]
}

export interface ExtensionQueryPathContext {
  readonly platform?: ModPlatformId
  readonly instanceKey?: string
  readonly gameKey?: string
  readonly platformAppId?: string
  readonly gamePath?: string
  readonly executablePath?: string
  readonly sources?: readonly PlatformSourceEntry[]
}

export type StoreQuery =
  | { readonly store: 'steam'; readonly appId: string | number }
  | {
      readonly store: 'epic'
      readonly catalogNamespace?: string
      readonly appName?: string
      readonly catalogItemId?: string
    }
  | { readonly store: 'gog'; readonly productId: string }
  | { readonly store: 'xbox'; readonly packageFamilyName: string }
  | { readonly store: 'registry'; readonly subKey: string; readonly valueName?: string }

export interface DiscoveredStoreGame {
  readonly store: ModPlatformId
  readonly appId: string
  readonly gamePath: string
  readonly executablePath?: string
  readonly displayName?: string
  readonly catalogNamespace?: string
  readonly appName?: string
  readonly catalogItemId?: string
}

export interface MultiPlatformGameStoreHelper {
  findByAppId(appId: string | number | Array<string | number>): Promise<{ gamePath?: string } | null | undefined>
  findByStore?(query: StoreQuery | readonly StoreQuery[]): Promise<DiscoveredStoreGame | null | undefined>
  findAll?(queries: readonly StoreQuery[]): Promise<DiscoveredStoreGame[]>
  detectStoreFromPath?(gamePath: string): Promise<ModPlatformId>
  getActivePlatformContext?(): Promise<IExtensionPlatformContext | null | undefined>
}

export interface LaunchArgumentsGuideInput {
  readonly args: string
  readonly reason: string
  readonly alternativeExecutable?: string
}

export interface ExtensionLaunchUtil {
  guideLaunchArguments?(input: LaunchArgumentsGuideInput): Promise<{ guided?: boolean } | void>
}

export interface MultiPlatformLookupConfig {
  readonly steamAppIds?: readonly (string | number)[]
  readonly epicCatalogNamespaces?: readonly string[]
  readonly epicAppNames?: readonly string[]
  readonly epicCatalogItemIds?: readonly string[]
  readonly gogProductIds?: readonly string[]
  readonly xboxPackageFamilyNames?: readonly string[]
  readonly extraQueries?: readonly StoreQuery[]
}

type ContextLike = {
  readonly platform?: IExtensionPlatformContext
  readonly api?: {
    readonly util?: {
      readonly GameStoreHelper?: MultiPlatformGameStoreHelper
      readonly launch?: ExtensionLaunchUtil
    }
  }
}

/** 读取当前 Worker 冻结的平台上下文；旧宿主未注入时返回 undefined。 */
export function getActivePlatformContext(context: unknown): IExtensionPlatformContext | undefined {
  const candidate = (context as ContextLike | null | undefined)?.platform
  if (!candidate || typeof candidate !== 'object') return undefined
  if (typeof candidate.platform !== 'string' || !candidate.platform.trim()) return undefined
  return candidate
}

/** 读取当前激活平台标识，缺省兼容回落为 `'steam'`。 */
export function getActivePlatform(context: unknown): ModPlatformId {
  return getActivePlatformContext(context)?.platform || 'steam'
}

/** 判断当前实例是否为 Steam 平台。 */
export function isSteamPlatform(context: unknown): boolean {
  return getActivePlatform(context) === 'steam'
}

/** 根据配置与当前激活平台构造有序多商店查询列表。 */
export function buildStoreQueries(
  config: MultiPlatformLookupConfig,
  preferredPlatform?: ModPlatformId,
): StoreQuery[] {
  const steamQueries: StoreQuery[] = (config.steamAppIds ?? [])
    .map((id) => String(id).trim())
    .filter(Boolean)
    .map((appId) => ({ store: 'steam' as const, appId }))

  const epicQueries: StoreQuery[] = [
    ...(config.epicCatalogNamespaces ?? [])
      .map((ns) => String(ns).trim())
      .filter(Boolean)
      .map((catalogNamespace) => ({ store: 'epic' as const, catalogNamespace })),
    ...(config.epicAppNames ?? [])
      .map((name) => String(name).trim())
      .filter(Boolean)
      .map((appName) => ({ store: 'epic' as const, appName })),
    ...(config.epicCatalogItemIds ?? [])
      .map((id) => String(id).trim())
      .filter(Boolean)
      .map((catalogItemId) => ({ store: 'epic' as const, catalogItemId })),
  ]

  const gogQueries: StoreQuery[] = (config.gogProductIds ?? [])
    .map((id) => String(id).trim())
    .filter(Boolean)
    .map((productId) => ({ store: 'gog' as const, productId }))

  const xboxQueries: StoreQuery[] = (config.xboxPackageFamilyNames ?? [])
    .map((id) => String(id).trim())
    .filter(Boolean)
    .map((packageFamilyName) => ({ store: 'xbox' as const, packageFamilyName }))

  const extraQueries = [...(config.extraQueries ?? [])]

  if (preferredPlatform === 'epic') {
    return [...epicQueries, ...steamQueries, ...gogQueries, ...xboxQueries, ...extraQueries]
  }
  if (preferredPlatform === 'gog') {
    return [...gogQueries, ...steamQueries, ...epicQueries, ...xboxQueries, ...extraQueries]
  }
  if (preferredPlatform === 'xbox') {
    return [...xboxQueries, ...steamQueries, ...epicQueries, ...gogQueries, ...extraQueries]
  }
  return [...steamQueries, ...epicQueries, ...gogQueries, ...xboxQueries, ...extraQueries]
}

/**
 * 统一的多平台游戏目录解析器：
 * 1. 优先采用宿主/SDK 显式注入的 `queryContext.gamePath` 或 `context.platform.gamePath`；
 * 2. 若新版 SDK 提供 `GameStoreHelper.findByStore`，按当前平台优先顺序并发/有序查找 Steam、Epic 等全商店；
 * 3. 旧版 SDK 无 `findByStore` 时，自动向后兼容回退到 `GameStoreHelper.findByAppId(steamAppIds)`。
 */
export async function resolveMultiPlatformGamePath(
  context: unknown,
  config: MultiPlatformLookupConfig,
  queryContext?: ExtensionQueryPathContext,
): Promise<string | undefined> {
  const injectedFromQuery = typeof queryContext?.gamePath === 'string' ? queryContext.gamePath.trim() : ''
  if (injectedFromQuery) return injectedFromQuery

  const activeCtx = getActivePlatformContext(context)
  const injectedFromContext = typeof activeCtx?.gamePath === 'string' ? activeCtx.gamePath.trim() : ''
  if (injectedFromContext) return injectedFromContext

  const storeHelper = (context as ContextLike | null | undefined)?.api?.util?.GameStoreHelper
  if (!storeHelper) return undefined

  const preferredPlatform = queryContext?.platform ?? activeCtx?.platform
  const queries = buildStoreQueries(config, preferredPlatform)

  if (typeof storeHelper.findByStore === 'function' && queries.length > 0) {
    try {
      const found = await storeHelper.findByStore(queries)
      if (found?.gamePath && found.gamePath.trim()) {
        return found.gamePath.trim()
      }
    } catch {
      // 回落到旧接口
    }
  }

  const rawSteamIds = (config.steamAppIds ?? []).filter((id) => String(id ?? '').trim().length > 0)
  if (rawSteamIds.length > 0 && typeof storeHelper.findByAppId === 'function') {
    const candidates: Array<string | number | Array<string | number>> = [
      rawSteamIds.length === 1 ? rawSteamIds[0]! : [...rawSteamIds],
    ]
    if (rawSteamIds.length === 1) {
      const single = rawSteamIds[0]!
      const alt = typeof single === 'number'
        ? String(single)
        : (/^[1-9]\d*$/.test(single) ? Number(single) : undefined)
      if (alt !== undefined) candidates.push(alt)
    }
    for (const arg of candidates) {
      try {
        const found = await storeHelper.findByAppId(arg)
        if (found?.gamePath && found.gamePath.trim()) {
          return found.gamePath.trim()
        }
      } catch {
        // try next representation
      }
    }
  }

  return undefined
}

/** 在非 Steam 平台调用启动参数引导；旧宿主无该 API 时静默返回 false。 */
export async function guideNonSteamLaunchArguments(
  context: unknown,
  input: LaunchArgumentsGuideInput,
): Promise<boolean> {
  const launchUtil = (context as ContextLike | null | undefined)?.api?.util?.launch
  if (typeof launchUtil?.guideLaunchArguments !== 'function') return false
  try {
    await launchUtil.guideLaunchArguments(input)
    return true
  } catch {
    return false
  }
}
