import path from 'node:path';
import { findIncompatibleDataArchives } from './archiveParser.js';
import { isRegularFile, normalizeSlash } from './files.js';
import { backdateVanillaArchives, ensureBethesdaArchiveInvalidation, getArchiveInvalidationStatus, } from './ini.js';
import { BETHESDA_LOAD_ORDER_PROVIDER_ID } from './loadOrder.js';
import { expandPathTemplate } from './paths.js';
import { detectInstalledScriptExtenderDlls, gameVersionsMatch, readInstalledScriptExtenderVersion, readPeFileVersion, } from './peVersion.js';
export const BETHESDA_ENABLE_ARCHIVE_INVALIDATION_ACTION = 'enableBethesdaArchiveInvalidation';
function modHasPathMatching(mod, pattern) {
    const deployed = mod.deployedPaths;
    if (!Array.isArray(deployed))
        return false;
    return deployed.some((rel) => pattern.test(normalizeSlash(rel)));
}
async function resolveExternalToolExecutable(spec, gamePath, customExecutablePath) {
    const custom = String(customExecutablePath || '').trim();
    if (custom && (await isRegularFile(custom)))
        return custom;
    for (const template of spec.candidatePaths) {
        const candidate = expandPathTemplate(template, gamePath);
        if (await isRegularFile(candidate))
            return candidate;
    }
    return undefined;
}
export function registerBethesdaTools(runtime, profile, resolveGamePath, loadOrderController) {
    // Always expose the one-click Archive Invalidation action regardless of ModTool registration.
    runtime.registerExtensionAction(profile.steamAppId, BETHESDA_ENABLE_ARCHIVE_INVALIDATION_ACTION, async () => {
        const gamePath = await resolveGamePath();
        if (!gamePath)
            throw new Error(`未找到 ${profile.name} 游戏目录`);
        const iniResult = await ensureBethesdaArchiveInvalidation(profile, gamePath);
        const backdatedArchives = await backdateVanillaArchives(profile, gamePath);
        return {
            ...iniResult,
            backdatedArchives,
        };
    });
    if (typeof runtime.registerModTool !== 'function')
        return;
    const xse = profile.scriptExtender;
    const xsePluginPattern = new RegExp(`(?:^|/)data/${xse.dataFolder}/plugins/.*\\.dll$`, 'i');
    const xseModId = String(xse.requirementModId || '').trim();
    const xseFileId = String(xse.requirementFileId || '').trim();
    // 1. Script Extender Launcher Tool (F4SE / SKSE64 / SKSE)
    runtime.registerModTool({
        id: xse.id,
        title: `${xse.shortName} 启动游戏`,
        tier: 'core',
        downloadUrl: xse.website,
        ...(/^\d+$/.test(xseModId)
            ? {
                installMod: {
                    source: 'heybox',
                    modId: xseModId,
                    ...(/^\d+$/.test(xseFileId) ? { fileId: xseFileId } : null),
                },
            }
            : null),
        executable: async (context) => {
            const customPath = String(context.customExecutablePath || '').trim();
            if (customPath && (await isRegularFile(customPath))) {
                return {
                    path: customPath,
                    cwd: path.dirname(customPath),
                };
            }
            const loaderPath = path.join(context.gamePath, xse.loaderExe);
            if (!(await isRegularFile(loaderPath))) {
                throw new Error(`未检测到 ${xse.loaderExe}，请先安装 ${xse.name}（${xse.website}）`);
            }
            return {
                path: loaderPath,
                cwd: context.gamePath,
            };
        },
        status: async (context) => {
            const customPath = String(context.customExecutablePath || '').trim();
            const defaultLoaderPath = path.join(context.gamePath, xse.loaderExe);
            const [customInstalled, defaultInstalled, gameVersion, extenderVersion, dlls, archiveStatus, incompatibleArchives] = await Promise.all([
                customPath ? isRegularFile(customPath) : Promise.resolve(false),
                isRegularFile(defaultLoaderPath),
                readPeFileVersion(path.join(context.gamePath, profile.executable)),
                readInstalledScriptExtenderVersion(context.gamePath, xse.loaderExe),
                detectInstalledScriptExtenderDlls(context.gamePath, xse.dllPrefix),
                getArchiveInvalidationStatus(profile, context.gamePath),
                findIncompatibleDataArchives(profile, context.gamePath),
            ]);
            const resolvedLoaderPath = customInstalled ? customPath : (defaultInstalled ? defaultLoaderPath : undefined);
            const installed = Boolean(resolvedLoaderPath);
            const enabledXsePluginMods = context.mods.filter((mod) => mod.enabled && modHasPathMatching(mod, xsePluginPattern));
            const warnings = [];
            const actions = [];
            if (!archiveStatus.enabled) {
                warnings.push(`尚未开启宽松文件加载（${archiveStatus.missingKeys.join('；')}）`);
                actions.push({
                    id: 'enable-archive-invalidation',
                    label: '一键开启宽松文件加载',
                    actionName: BETHESDA_ENABLE_ARCHIVE_INVALIDATION_ACTION,
                });
            }
            let versionMatched = true;
            if (installed && gameVersion && dlls.length > 0) {
                versionMatched = dlls.some((dll) => gameVersionsMatch(gameVersion, dll.targetGameVersion));
                if (!versionMatched) {
                    const targets = dlls.map((dll) => dll.targetGameVersion).join(', ');
                    warnings.push(`${xse.shortName} 版本与游戏主程序不匹配：当前游戏 ${gameVersion}，已安装的 ${xse.shortName} 面向 ${targets}，请更新 ${xse.shortName}`);
                }
            }
            if (!installed && enabledXsePluginMods.length > 0) {
                warnings.push(`当前有 ${enabledXsePluginMods.length} 个已启用 Mod 包含 ${xse.shortName} DLL 插件，必须安装并通过 ${xse.shortName} 启动才会生效`);
            }
            if (incompatibleArchives.length > 0) {
                const preview = incompatibleArchives
                    .slice(0, 3)
                    .map((item) => item.reason)
                    .join('；');
                const extraCount = incompatibleArchives.length - 3;
                warnings.push(extraCount > 0
                    ? `检测到 ${incompatibleArchives.length} 个不兼容的归档文件（可能导致闪退）：${preview} 等`
                    : `检测到不兼容的归档文件（可能导致闪退）：${preview}`);
            }
            let summary;
            if (installed) {
                const versionHint = gameVersion ? `（游戏 v${gameVersion}）` : '';
                summary = versionMatched
                    ? `通过 ${xse.shortName} 启动游戏${versionHint}，启动前将自动同步插件加载顺序`
                    : `${xse.shortName} 版本与游戏主程序不匹配`;
            }
            else {
                summary = `未安装 ${xse.name}，如需使用脚本扩展类 Mod 请将 ${xse.shortName} 安装到游戏根目录（${xse.website}）`;
            }
            return {
                installed,
                attention: warnings.length > 0,
                message: summary,
                summary,
                ...(resolvedLoaderPath ? { executablePath: resolvedLoaderPath } : null),
                ...(warnings.length > 0 ? { warnings } : null),
                ...(actions.length > 0 ? { actions } : null),
                ...(gameVersion ? { gameVersion } : null),
                ...(extenderVersion ? { extenderVersion } : null),
                archiveInvalidationEnabled: archiveStatus.enabled,
                versionMatched,
                enabledXsePluginModCount: enabledXsePluginMods.length,
            };
        },
        beforeRun: async (context) => {
            await ensureBethesdaArchiveInvalidation(profile, context.gamePath).catch(() => undefined);
            await runtime.api.loadOrder.deploy(BETHESDA_LOAD_ORDER_PROVIDER_ID).catch(() => undefined);
        },
    });
    // 2. Ecosystem External Tools (BodySlide, Pandora/Nemesis/FNIS, LOOT, xEdit, Wrye Bash, Creation Kit)
    for (const spec of profile.tools) {
        runtime.registerModTool({
            id: spec.id,
            title: spec.title,
            tier: spec.tier ?? 'optional',
            ...(spec.downloadUrl ? { downloadUrl: spec.downloadUrl } : null),
            ...(spec.installMod ? { installMod: spec.installMod } : null),
            executable: async (context) => {
                const found = await resolveExternalToolExecutable(spec, context.gamePath, context.customExecutablePath);
                if (!found) {
                    throw new Error(`未检测到 ${spec.title}，请先安装并确认其位于游戏目录或默认安装路径`);
                }
                return {
                    path: found,
                    cwd: path.dirname(found),
                };
            },
            status: async (context) => {
                const found = await resolveExternalToolExecutable(spec, context.gamePath, context.customExecutablePath);
                const installed = Boolean(found);
                const relevantEnabled = spec.relevantFilePattern
                    ? context.mods.some((mod) => mod.enabled && modHasPathMatching(mod, spec.relevantFilePattern))
                    : false;
                const warnings = [];
                if (!installed && relevantEnabled) {
                    warnings.push(`检测到相关 Mod 已启用，建议安装并运行 ${spec.title}`);
                }
                const summary = spec.description;
                return {
                    installed,
                    attention: warnings.length > 0,
                    message: summary,
                    ...(found ? { executablePath: found } : null),
                    summary,
                    ...(warnings.length > 0 ? { warnings } : null),
                };
            },
            afterRun: async () => {
                if (!spec.refreshLoadOrderAfterRun)
                    return;
                if (loadOrderController) {
                    await loadOrderController.syncFromDisk();
                }
                else {
                    await runtime.api.loadOrder.deploy(BETHESDA_LOAD_ORDER_PROVIDER_ID);
                }
            },
        });
    }
}
