import { backdateVanillaArchives, ensureBethesdaArchiveInvalidation, registerBethesdaIniMergers } from './ini.js';
import { registerBethesdaInstallers } from './installers.js';
import { registerBethesdaLoadOrder } from './loadOrder.js';
import { discoverBethesdaGamePath, normalizeBethesdaStore } from './paths.js';
import { createScriptExtenderRequirementSupport } from './requirements.js';
import { registerBethesdaLaunchHooks } from './launchHooks.js';
import { registerBethesdaTools } from './tools.js';
import { createBethesdaModTypeIds, } from './types.js';
function buildBethesdaExternalRoots(profile, activeStore) {
    const roots = [];
    const seen = new Set();
    const add = (id, label, root, subPath) => {
        const clean = String(subPath || '').trim();
        if (!clean)
            return;
        const key = `${root}:${clean.toLowerCase()}`;
        if (seen.has(key))
            return;
        seen.add(key);
        roots.push({ id, label, root, subPath: clean });
    };
    if (activeStore) {
        const override = profile.storeFolderOverrides?.[activeStore];
        const myGamesFolder = override?.myGamesFolder || profile.myGamesFolder;
        const localAppDataFolder = override?.localAppDataFolder || profile.localAppDataFolder;
        const suffix = activeStore === 'steam' ? '' : `-${activeStore}`;
        add(`my-games${suffix}`, `文档 (My Games/${myGamesFolder})`, 'myGames', myGamesFolder);
        add(`local-app-data${suffix}`, `配置目录 (LocalAppData/${localAppDataFolder})`, 'localAppData', localAppDataFolder);
        return roots;
    }
    add('my-games', `文档 (My Games/${profile.myGamesFolder})`, 'myGames', profile.myGamesFolder);
    add('local-app-data', `配置目录 (LocalAppData/${profile.localAppDataFolder})`, 'localAppData', profile.localAppDataFolder);
    for (const [store, override] of Object.entries(profile.storeFolderOverrides || {})) {
        if (!override)
            continue;
        add(`my-games-${store}`, `文档 (My Games/${override.myGamesFolder})`, 'myGames', override.myGamesFolder);
        add(`local-app-data-${store}`, `配置目录 (LocalAppData/${override.localAppDataFolder})`, 'localAppData', override.localAppDataFolder);
    }
    return roots;
}
export function registerBethesdaGame(context, profile) {
    const runtime = context;
    const activeStore = normalizeBethesdaStore(runtime.platform?.platform);
    const scopedProfile = activeStore
        ? { ...profile, activeStoreOverride: activeStore }
        : profile;
    const modTypes = createBethesdaModTypeIds(scopedProfile.steamAppId);
    let cachedGamePath = typeof runtime.platform?.gamePath === 'string' && runtime.platform.gamePath.trim()
        ? runtime.platform.gamePath.trim()
        : undefined;
    const resolveGamePath = async () => {
        if (cachedGamePath)
            return cachedGamePath;
        cachedGamePath = await discoverBethesdaGamePath(context, scopedProfile);
        return cachedGamePath;
    };
    const scriptExtenderReq = createScriptExtenderRequirementSupport(scopedProfile, modTypes, resolveGamePath);
    const localModFeatures = scriptExtenderReq.getLocalModFeatures();
    context.registerGame({
        id: scopedProfile.steamAppId,
        name: scopedProfile.name,
        executable: () => scopedProfile.executable,
        queryPath: async (queryCtx) => {
            cachedGamePath = await discoverBethesdaGamePath(context, scopedProfile, queryCtx);
            return cachedGamePath;
        },
        setup: async (discovery) => {
            const gamePath = discovery?.path || discovery?.gamePath || (await resolveGamePath());
            if (gamePath) {
                cachedGamePath = gamePath;
                await ensureBethesdaArchiveInvalidation(scopedProfile, gamePath).catch(() => undefined);
                await backdateVanillaArchives(scopedProfile, gamePath).catch(() => undefined);
            }
        },
        requiredFiles: [scopedProfile.executable],
        externalRoots: buildBethesdaExternalRoots(scopedProfile, activeStore),
        ...(localModFeatures.length > 0 ? { localModFeatures } : null),
        environment: {
            SteamAPPId: String(scopedProfile.steamAppId),
        },
        details: {
            steamAppId: scopedProfile.steamAppId,
            nexusGameDomainName: scopedProfile.nexusGameDomainName,
            customOpenModsPath: 'Data',
        },
    });
    if (scriptExtenderReq.requirementConfigured) {
        runtime.registerExtensionAction(scopedProfile.steamAppId, 'getExtensionRequiredMods', () => (scriptExtenderReq.getRequiredMods()));
    }
    registerBethesdaIniMergers(runtime, scopedProfile, resolveGamePath);
    registerBethesdaInstallers(runtime, scopedProfile, modTypes, resolveGamePath, {
        guardInstructions: scriptExtenderReq.assertInstalledForInstructions,
    });
    const loadOrderController = registerBethesdaLoadOrder(runtime, scopedProfile, modTypes, resolveGamePath);
    registerBethesdaTools(runtime, scopedProfile, resolveGamePath, loadOrderController);
    registerBethesdaLaunchHooks(runtime, scopedProfile, resolveGamePath, loadOrderController);
    return true;
}
export * from './types.js';
export * from './files.js';
export * from './paths.js';
export * from './peVersion.js';
export * from './archiveParser.js';
export * from './pluginParser.js';
export * from './ini.js';
export * from './plugins.js';
export * from './loadOrder.js';
export * from './installers.js';
export * from './requirements.js';
export * from './launchHooks.js';
export * from './tools.js';
