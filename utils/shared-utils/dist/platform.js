/**
 * 多平台扩展公共类型与路径/平台辅助模块。
 *
 * 与 `heybox-mod-api`（1.26+）及 `hb-pc-mod-sdk` 多平台运行时契约严格对齐，
 * 同时对旧版仅支持 `GameStoreHelper.findByAppId` 的宿主运行时保持 100% 向后兼容。
 */
/** 读取当前 Worker 冻结的平台上下文；旧宿主未注入时返回 undefined。 */
export function getActivePlatformContext(context) {
    const candidate = context?.platform;
    if (!candidate || typeof candidate !== 'object')
        return undefined;
    if (typeof candidate.platform !== 'string' || !candidate.platform.trim())
        return undefined;
    return candidate;
}
/** 读取当前激活平台标识，缺省兼容回落为 `'steam'`。 */
export function getActivePlatform(context) {
    return getActivePlatformContext(context)?.platform || 'steam';
}
/** 判断当前实例是否为 Steam 平台。 */
export function isSteamPlatform(context) {
    return getActivePlatform(context) === 'steam';
}
/** 根据配置与当前激活平台构造有序多商店查询列表。 */
export function buildStoreQueries(config, preferredPlatform) {
    const steamQueries = (config.steamAppIds ?? [])
        .map((id) => String(id).trim())
        .filter(Boolean)
        .map((appId) => ({ store: 'steam', appId }));
    const epicQueries = [
        ...(config.epicCatalogNamespaces ?? [])
            .map((ns) => String(ns).trim())
            .filter(Boolean)
            .map((catalogNamespace) => ({ store: 'epic', catalogNamespace })),
        ...(config.epicAppNames ?? [])
            .map((name) => String(name).trim())
            .filter(Boolean)
            .map((appName) => ({ store: 'epic', appName })),
        ...(config.epicCatalogItemIds ?? [])
            .map((id) => String(id).trim())
            .filter(Boolean)
            .map((catalogItemId) => ({ store: 'epic', catalogItemId })),
    ];
    const gogQueries = (config.gogProductIds ?? [])
        .map((id) => String(id).trim())
        .filter(Boolean)
        .map((productId) => ({ store: 'gog', productId }));
    const xboxQueries = (config.xboxPackageFamilyNames ?? [])
        .map((id) => String(id).trim())
        .filter(Boolean)
        .map((packageFamilyName) => ({ store: 'xbox', packageFamilyName }));
    const extraQueries = [...(config.extraQueries ?? [])];
    if (preferredPlatform === 'epic') {
        return [...epicQueries, ...steamQueries, ...gogQueries, ...xboxQueries, ...extraQueries];
    }
    if (preferredPlatform === 'gog') {
        return [...gogQueries, ...steamQueries, ...epicQueries, ...xboxQueries, ...extraQueries];
    }
    if (preferredPlatform === 'xbox') {
        return [...xboxQueries, ...steamQueries, ...epicQueries, ...gogQueries, ...extraQueries];
    }
    return [...steamQueries, ...epicQueries, ...gogQueries, ...xboxQueries, ...extraQueries];
}
/**
 * 统一的多平台游戏目录解析器：
 * 1. 优先采用宿主/SDK 显式注入的 `queryContext.gamePath` 或 `context.platform.gamePath`；
 * 2. 若新版 SDK 提供 `GameStoreHelper.findByStore`，按当前平台优先顺序并发/有序查找 Steam、Epic 等全商店；
 * 3. 旧版 SDK 无 `findByStore` 时，自动向后兼容回退到 `GameStoreHelper.findByAppId(steamAppIds)`。
 */
export async function resolveMultiPlatformGamePath(context, config, queryContext) {
    const injectedFromQuery = typeof queryContext?.gamePath === 'string' ? queryContext.gamePath.trim() : '';
    if (injectedFromQuery)
        return injectedFromQuery;
    const activeCtx = getActivePlatformContext(context);
    const injectedFromContext = typeof activeCtx?.gamePath === 'string' ? activeCtx.gamePath.trim() : '';
    if (injectedFromContext)
        return injectedFromContext;
    const storeHelper = context?.api?.util?.GameStoreHelper;
    if (!storeHelper)
        return undefined;
    const preferredPlatform = queryContext?.platform ?? activeCtx?.platform;
    const queries = buildStoreQueries(config, preferredPlatform);
    if (typeof storeHelper.findByStore === 'function' && queries.length > 0) {
        try {
            const found = await storeHelper.findByStore(queries);
            if (found?.gamePath && found.gamePath.trim()) {
                return found.gamePath.trim();
            }
        }
        catch {
            // 回落到旧接口
        }
    }
    const rawSteamIds = (config.steamAppIds ?? []).filter((id) => String(id ?? '').trim().length > 0);
    if (rawSteamIds.length > 0 && typeof storeHelper.findByAppId === 'function') {
        const candidates = [
            rawSteamIds.length === 1 ? rawSteamIds[0] : [...rawSteamIds],
        ];
        if (rawSteamIds.length === 1) {
            const single = rawSteamIds[0];
            const alt = typeof single === 'number'
                ? String(single)
                : (/^[1-9]\d*$/.test(single) ? Number(single) : undefined);
            if (alt !== undefined)
                candidates.push(alt);
        }
        for (const arg of candidates) {
            try {
                const found = await storeHelper.findByAppId(arg);
                if (found?.gamePath && found.gamePath.trim()) {
                    return found.gamePath.trim();
                }
            }
            catch {
                // try next representation
            }
        }
    }
    return undefined;
}
/** 在非 Steam 平台调用启动参数引导；旧宿主无该 API 时静默返回 false。 */
export async function guideNonSteamLaunchArguments(context, input) {
    const launchUtil = context?.api?.util?.launch;
    if (typeof launchUtil?.guideLaunchArguments !== 'function')
        return false;
    try {
        await launchUtil.guideLaunchArguments(input);
        return true;
    }
    catch {
        return false;
    }
}
