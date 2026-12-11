import { backdateVanillaArchives, ensureBethesdaArchiveInvalidation, registerBethesdaIniMergers } from './ini.js';
import { registerBethesdaInstallers } from './installers.js';
import { registerBethesdaLoadOrder } from './loadOrder.js';
import { discoverBethesdaGamePath } from './paths.js';
import { createScriptExtenderRequirementSupport } from './requirements.js';
import { registerBethesdaTools } from './tools.js';
import { createBethesdaModTypeIds, } from './types.js';
function buildBethesdaExternalRoots(profile) {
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
    const modTypes = createBethesdaModTypeIds(profile.steamAppId);
    let cachedGamePath;
    const resolveGamePath = async () => {
        if (cachedGamePath)
            return cachedGamePath;
        cachedGamePath = await discoverBethesdaGamePath(context, profile);
        return cachedGamePath;
    };
    const scriptExtenderReq = createScriptExtenderRequirementSupport(profile, modTypes, resolveGamePath);
    const localModFeatures = scriptExtenderReq.getLocalModFeatures();
    context.registerGame({
        id: profile.steamAppId,
        name: profile.name,
        executable: () => profile.executable,
        queryPath: async () => {
            cachedGamePath = await discoverBethesdaGamePath(context, profile);
            return cachedGamePath;
        },
        setup: async (discovery) => {
            const gamePath = discovery?.path || discovery?.gamePath || (await resolveGamePath());
            if (gamePath) {
                cachedGamePath = gamePath;
                await ensureBethesdaArchiveInvalidation(profile, gamePath).catch(() => undefined);
                await backdateVanillaArchives(profile, gamePath).catch(() => undefined);
            }
        },
        requiredFiles: [profile.executable],
        externalRoots: buildBethesdaExternalRoots(profile),
        ...(localModFeatures.length > 0 ? { localModFeatures } : null),
        environment: {
            SteamAPPId: String(profile.steamAppId),
        },
        details: {
            steamAppId: profile.steamAppId,
            nexusGameDomainName: profile.nexusGameDomainName,
            customOpenModsPath: 'Data',
        },
    });
    if (scriptExtenderReq.requirementConfigured) {
        runtime.registerExtensionAction(profile.steamAppId, 'getExtensionRequiredMods', () => (scriptExtenderReq.getRequiredMods()));
    }
    registerBethesdaIniMergers(runtime, profile, resolveGamePath);
    registerBethesdaInstallers(runtime, profile, modTypes, resolveGamePath, {
        guardInstructions: scriptExtenderReq.assertInstalledForInstructions,
    });
    const loadOrderController = registerBethesdaLoadOrder(runtime, profile, modTypes, resolveGamePath);
    registerBethesdaTools(runtime, profile, resolveGamePath, loadOrderController);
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
export * from './tools.js';
