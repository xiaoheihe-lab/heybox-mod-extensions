import path from 'node:path';
import { findPluginAssociatedArchives, scanDataArchives } from './archiveParser.js';
import { analyzePluginLoadOrder, autoSortPlugins, isPluginFilename, readDiskPluginOrder, readNativePlugins, scanDataPlugins, validatePluginOrder, writeBethesdaPluginLists, } from './plugins.js';
export const BETHESDA_LOAD_ORDER_PROVIDER_ID = 'bethesda-plugins';
export const BETHESDA_PLUGINS_ATTRIBUTE = 'bethesdaPluginFiles';
export const BETHESDA_SORT_ACTION_NAME = 'sortBethesdaLoadOrder';
export const BETHESDA_DEPLOY_ACTION_NAME = 'deployBethesdaLoadOrder';
function extractTopLevelDataPlugin(rawDestination, gamePath, supportsEsl = true) {
    let dest = String(rawDestination || '').replace(/\\/g, '/');
    if (path.win32.isAbsolute(dest) || path.posix.isAbsolute(dest)) {
        if (!gamePath)
            return null;
        const pathImpl = /^[a-z]:[\\/]|^[/\\]{2}/i.test(gamePath) ? path.win32 : path.posix;
        dest = pathImpl.relative(gamePath, dest).replace(/\\/g, '/');
        if (path.win32.isAbsolute(dest) || path.posix.isAbsolute(dest))
            return null;
    }
    const parts = dest.replace(/^\.\/+/, '').split('/').filter(Boolean);
    if (parts.some((segment) => segment === '.' || segment === '..'))
        return null;
    if (parts.length !== 2)
        return null;
    if (parts[0].toLowerCase() !== 'data')
        return null;
    const fileName = parts[1];
    return isPluginFilename(fileName, supportsEsl) ? fileName : null;
}
function getModPluginNames(mod, supportsEsl) {
    const result = new Map();
    const fromAttr = mod.metaInfo?.[BETHESDA_PLUGINS_ATTRIBUTE];
    if (Array.isArray(fromAttr)) {
        for (const raw of fromAttr) {
            const name = path.basename(String(raw || '').trim());
            if (name && isPluginFilename(name, supportsEsl)) {
                result.set(name.toLowerCase(), name);
            }
        }
    }
    const deployed = mod.deployedPaths;
    if (Array.isArray(deployed)) {
        for (const rel of deployed) {
            const name = extractTopLevelDataPlugin(rel, undefined, supportsEsl);
            if (name)
                result.set(name.toLowerCase(), name);
        }
    }
    return Array.from(result.values());
}
function formatPluginDisplayName(fileName, ownerModName) {
    const source = String(ownerModName || '').trim();
    if (!source)
        return fileName;
    const stem = path.basename(fileName, path.extname(fileName)).toLowerCase();
    if (source.toLowerCase() === fileName.toLowerCase() || source.toLowerCase() === stem)
        return fileName;
    return `${fileName}（来自 ${source}）`;
}
export async function deserializeBethesdaLoadOrder(context, profile, options) {
    const nativeOrder = await readNativePlugins(profile, context.gamePath);
    const nativeSet = new Set(nativeOrder);
    const [diskPlugins, diskOrder, dataArchives] = await Promise.all([
        scanDataPlugins(profile, context.gamePath),
        readDiskPluginOrder(profile, context.gamePath),
        profile.supportedArchiveVersions?.length
            ? scanDataArchives(context.gamePath)
            : Promise.resolve(new Map()),
    ]);
    const preferDisk = options?.preferDiskOrder === true;
    // Map winning owner mod for each plugin file (enabled mods take precedence over disabled ones).
    const ownerByPluginKey = new Map();
    const sortedMods = [...context.mods].sort((a, b) => Number(b.enabled) - Number(a.enabled));
    for (const mod of sortedMods) {
        for (const pluginName of getModPluginNames(mod, profile.supportsEsl)) {
            const key = pluginName.toLowerCase();
            if (!ownerByPluginKey.has(key)) {
                ownerByPluginKey.set(key, mod);
            }
        }
    }
    const recordsByKey = new Map();
    // 1. All plugins currently present in Data/
    for (const [key, disk] of diskPlugins) {
        const isNative = nativeSet.has(key);
        const owner = isNative ? undefined : ownerByPluginKey.get(key);
        const id = isNative
            ? `native:${key}`
            : owner
                ? `${owner.modKey}:${key}`
                : `external:${key}`;
        const savedToggle = context.savedEnabled?.[id];
        const diskEnabled = diskOrder.enabledByKey.get(key);
        let enabled;
        if (isNative) {
            enabled = true;
        }
        else if (owner) {
            if (!owner.enabled) {
                enabled = false;
            }
            else if (!preferDisk && context.deploymentStatus && context.deploymentStatus !== 'clean' && savedToggle !== undefined) {
                enabled = savedToggle;
            }
            else if (diskEnabled !== undefined) {
                enabled = diskEnabled;
            }
            else if (savedToggle !== undefined) {
                enabled = savedToggle;
            }
            else {
                enabled = true;
            }
        }
        else {
            if (!preferDisk && context.deploymentStatus && context.deploymentStatus !== 'clean' && savedToggle !== undefined) {
                enabled = savedToggle;
            }
            else if (diskEnabled !== undefined) {
                enabled = diskEnabled;
            }
            else {
                enabled = true;
            }
        }
        recordsByKey.set(key, {
            id,
            fileName: disk.fileName,
            ownerModKey: owner ? owner.modKey : '',
            ownerModName: owner ? String(owner.metaInfo?.name || owner.metaInfo?.title || '') : undefined,
            external: !owner,
            native: isNative,
            enabled,
            ownerEnabled: owner ? owner.enabled : true,
            header: disk.header,
            ...(!isNative && dataArchives.size > 0
                ? { archives: findPluginAssociatedArchives(disk.fileName, dataArchives) }
                : null),
            existsOnDisk: true,
        });
    }
    // 2. Disabled managed mods whose plugins are not currently on disk still retain their order slot.
    for (const [key, mod] of ownerByPluginKey) {
        if (recordsByKey.has(key) || nativeSet.has(key))
            continue;
        const pluginName = getModPluginNames(mod, profile.supportsEsl).find((name) => name.toLowerCase() === key);
        if (!pluginName)
            continue;
        recordsByKey.set(key, {
            id: `${mod.modKey}:${key}`,
            fileName: pluginName,
            ownerModKey: mod.modKey,
            ownerModName: String(mod.metaInfo?.name || mod.metaInfo?.title || ''),
            external: false,
            native: false,
            enabled: false,
            ownerEnabled: mod.enabled,
            existsOnDisk: false,
        });
    }
    const allRecords = Array.from(recordsByKey.values());
    const nativeRank = new Map(nativeOrder.map((key, idx) => [key, idx]));
    const diskRank = new Map(diskOrder.orderedKeys.map((key, idx) => [key, idx]));
    const savedRank = new Map(context.savedOrder.map((id, idx) => [id, idx]));
    const useSavedOrderFirst = Boolean(!preferDisk
        && context.savedOrder.length > 0
        && ((context.deploymentStatus && context.deploymentStatus !== 'clean') || diskOrder.orderedKeys.length === 0));
    const getRank = (record) => {
        if (record.native)
            return nativeRank.get(record.fileName.toLowerCase()) ?? Number.MAX_SAFE_INTEGER;
        const key = record.fileName.toLowerCase();
        if (useSavedOrderFirst) {
            return savedRank.get(record.id) ?? (diskRank.get(key) !== undefined ? 100_000 + diskRank.get(key) : 200_000);
        }
        if (diskRank.has(key))
            return diskRank.get(key);
        if (savedRank.has(record.id))
            return 100_000 + savedRank.get(record.id);
        return 200_000;
    };
    const isRecordMaster = (record) => {
        if (record.header)
            return record.header.isMaster;
        const ext = path.extname(record.fileName).toLowerCase();
        return ext === '.esm' || (profile.supportsEsl && ext === '.esl');
    };
    // Keep engine invariants intact: native plugins first, then Masters, then regular ESPs.
    allRecords.sort((a, b) => {
        if (a.native !== b.native)
            return a.native ? -1 : 1;
        if (a.native && b.native) {
            return (nativeRank.get(a.fileName.toLowerCase()) ?? 0) - (nativeRank.get(b.fileName.toLowerCase()) ?? 0);
        }
        const aMaster = isRecordMaster(a);
        const bMaster = isRecordMaster(b);
        if (aMaster !== bMaster)
            return aMaster ? -1 : 1;
        const rankDiff = getRank(a) - getRank(b);
        if (rankDiff !== 0)
            return rankDiff;
        return a.fileName.localeCompare(b.fileName, 'en');
    });
    const diagnostics = analyzePluginLoadOrder(allRecords, profile);
    return allRecords.map((record) => {
        const diag = diagnostics.get(record.id);
        const isMaster = isRecordMaster(record);
        const isLight = record.header?.isLight ?? (profile.supportsEsl && path.extname(record.fileName).toLowerCase() === '.esl');
        const data = {
            fileName: record.fileName,
            native: record.native,
            external: record.external,
            isMaster,
            isLight,
            masterList: record.header?.masterList || [],
        };
        return {
            id: record.id,
            ownerModKey: record.ownerModKey,
            name: formatPluginDisplayName(record.fileName, record.ownerModName),
            enabled: record.enabled,
            ...(record.external ? { external: true } : null),
            ...(record.native ? { locked: true, canToggle: false } : { canToggle: record.ownerEnabled && record.existsOnDisk }),
            ...(diag?.indexLabel ? { indexLabel: diag.indexLabel } : null),
            ...(diag?.badges?.length ? { badges: diag.badges } : null),
            ...(diag?.warning ? { warning: diag.warning } : null),
            data: data,
        };
    });
}
export function registerBethesdaLoadOrder(runtime, profile, modTypes, resolveGamePath) {
    let preferDiskCount = 0;
    const managedModTypes = [
        modTypes.fomod,
        modTypes.data,
        modTypes.rootInjector,
        modTypes.root,
        '*',
    ];
    const syncFromDisk = async () => {
        preferDiskCount += 1;
        try {
            return await runtime.api.loadOrder.deploy(BETHESDA_LOAD_ORDER_PROVIDER_ID);
        }
        finally {
            preferDiskCount = Math.max(0, preferDiskCount - 1);
        }
    };
    runtime.registerPostInstallerAttributeExtractor(100, (input) => {
        const { instructions, gamePath } = input;
        const found = new Map();
        for (const instruction of instructions) {
            if (instruction.type !== 'copy')
                continue;
            const pluginName = extractTopLevelDataPlugin(instruction.destination, gamePath, profile.supportsEsl);
            if (pluginName)
                found.set(pluginName.toLowerCase(), pluginName);
        }
        return found.size > 0 ? { [BETHESDA_PLUGINS_ATTRIBUTE]: Array.from(found.values()) } : {};
    });
    runtime.registerLoadOrder({
        id: BETHESDA_LOAD_ORDER_PROVIDER_ID,
        gameId: profile.steamAppId,
        title: `${profile.shortName} 插件加载顺序`,
        usageInstructions: [
            '越靠后的插件优先级越高（后者覆盖前者同记录）；ESM/ESL 主文件必须位于普通 ESP 之前。',
            profile.supportsEsl
                ? `官方主文件与 .ccc 扩展固定在顶部；常规插件上限 ${profile.maxFullPlugins}（00-FD），轻量 ESL 上限 ${profile.maxLightPlugins}（FE 000-FE FFF）。`
                : `官方主文件固定在顶部；插件上限 ${profile.maxFullPlugins}（00-FE）。`,
            `保存后会同步写入 LocalAppData\\${profile.localAppDataFolder}\\plugins.txt 与 loadorder.txt。`,
        ],
        modTypes: managedModTypes,
        allowExternalEntries: true,
        allowToggleEnabled: true,
        actions: [
            {
                id: 'auto-sort-bethesda-plugins',
                label: '按主文件依赖排序',
                actionName: BETHESDA_SORT_ACTION_NAME,
            },
        ],
        isModRelevant: (mod) => getModPluginNames(mod, profile.supportsEsl).length > 0,
        deserializeLoadOrder: (context) => deserializeBethesdaLoadOrder(context, profile, { preferDiskOrder: preferDiskCount > 0 }),
        validate: (_previous, current) => {
            const normalized = current.map((entry) => {
                const data = (entry.data || {});
                return {
                    fileName: String(data.fileName || entry.name),
                    enabled: entry.enabled,
                    native: Boolean(data.native || entry.locked),
                    isMaster: Boolean(data.isMaster),
                    masterList: Array.isArray(data.masterList) ? data.masterList : [],
                };
            });
            validatePluginOrder(normalized);
        },
        serializeLoadOrder: async (entries, context) => {
            const nativeOrder = await readNativePlugins(profile, context.gamePath);
            const nativeSet = new Set(nativeOrder);
            // Only write plugins that currently exist on disk (disabled VFS mods have their files removed from Data/).
            const diskPlugins = await scanDataPlugins(profile, context.gamePath);
            const toWrite = entries
                .map((entry) => ({
                fileName: String(entry.data?.fileName || ''),
                enabled: entry.enabled,
            }))
                .filter((item) => item.fileName && diskPlugins.has(item.fileName.toLowerCase()));
            await writeBethesdaPluginLists(profile, context.gamePath, toWrite, nativeSet);
        },
    });
    runtime.registerExtensionAction(profile.steamAppId, BETHESDA_DEPLOY_ACTION_NAME, () => (runtime.api.loadOrder.deploy(BETHESDA_LOAD_ORDER_PROVIDER_ID)));
    runtime.registerExtensionAction(profile.steamAppId, BETHESDA_SORT_ACTION_NAME, async () => {
        const gamePath = await resolveGamePath();
        if (!gamePath)
            throw new Error(`未找到 ${profile.name} 游戏目录`);
        const nativeOrder = await readNativePlugins(profile, gamePath);
        const nativeSet = new Set(nativeOrder);
        const diskPlugins = await scanDataPlugins(profile, gamePath);
        const diskOrder = await readDiskPluginOrder(profile, gamePath);
        const diskRank = new Map(diskOrder.orderedKeys.map((key, idx) => [key, idx]));
        const items = Array.from(diskPlugins.entries())
            .map(([key, info]) => ({
            fileName: info.fileName,
            native: nativeSet.has(key),
            isMaster: info.header.isMaster,
            masterList: info.header.masterList,
            enabled: nativeSet.has(key) ? true : (diskOrder.enabledByKey.get(key) ?? true),
            rank: diskRank.get(key) ?? Number.MAX_SAFE_INTEGER,
        }))
            .sort((a, b) => a.rank - b.rank || a.fileName.localeCompare(b.fileName, 'en'));
        const sorted = autoSortPlugins(items, nativeOrder);
        await writeBethesdaPluginLists(profile, gamePath, sorted, nativeSet);
        return await syncFromDisk();
    });
    return { syncFromDisk };
}
