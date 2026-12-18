import path from 'node:path';
import { isRegularFile, normalizeSlash } from './files.js';
import { detectBethesdaStore } from './paths.js';
export const BETHESDA_REQUIRED_MODS_CODE = 'EXTENSION_REQUIRED_MODS_MISSING';
export const BETHESDA_PLATFORM_UNSUPPORTED_CODE = 'EXTENSION_PLATFORM_UNSUPPORTED';
const DEFAULT_UNSUPPORTED_SCRIPT_EXTENDER_STORES = ['epic', 'xbox'];
function escapeRegExp(text) {
    return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
function parsePositiveIdString(value) {
    const clean = String(value ?? '').trim();
    return /^[1-9]\d*$/.test(clean) && Number.isSafeInteger(Number(clean)) ? clean : undefined;
}
function parsePositiveIdStringList(values) {
    if (!Array.isArray(values))
        return [];
    const out = [];
    const seen = new Set();
    for (const raw of values) {
        const id = parsePositiveIdString(raw);
        if (!id || seen.has(id))
            continue;
        seen.add(id);
        out.push(id);
    }
    return out;
}
/**
 * Returns true when an installer's deployment plan writes at least one xSE DLL plugin
 * (`Data/<F4SE|SKSE>/Plugins/*.dll`). Pure textures, meshes, and regular .esp/.esl mods return false.
 */
export function needsScriptExtender(instructions, profile) {
    const xseDir = escapeRegExp(profile.scriptExtender.dataFolder);
    const dllPattern = new RegExp(`(?:^|/)data/${xseDir}/plugins/.+\\.dll$`, 'i');
    return instructions.some((inst) => {
        if (inst?.type !== 'copy' && inst?.type !== 'generatefile')
            return false;
        const dest = normalizeSlash(String(inst.destination || ''));
        return dllPattern.test(dest);
    });
}
function buildOptionItem(opt, fallbackKey, profile, modTypes) {
    const modId = parsePositiveIdString(opt.modId);
    if (!modId)
        return null;
    const fileId = parsePositiveIdString(opt.fileId);
    const fileIds = parsePositiveIdStringList(opt.fileIds);
    return {
        ...(opt.id ? { id: opt.id } : null),
        key: String(opt.key || opt.id || fallbackKey),
        name: String(opt.name || opt.label || profile.scriptExtender.name),
        ...(opt.label ? { label: opt.label } : null),
        ...(opt.description ? { description: opt.description } : null),
        ...(opt.tag ? { tag: opt.tag } : null),
        modId,
        mod_id: modId,
        ...(fileId ? { fileId } : null),
        ...(fileIds.length > 0 ? { fileIds } : null),
        modType: modTypes.scriptExtender,
        openModDetailDialog: false,
        requirement: opt.requirement === 'installed' ? 'installed' : 'enabled',
        ...(opt.recommended === true ? { recommended: true } : null),
        ...(opt.defaultSelected === true ? { defaultSelected: true } : null),
        ...(opt.disabled === true ? { disabled: true } : null),
        ...(opt.disabledReason ? { disabledReason: opt.disabledReason } : null),
        ...(opt.kind ? { kind: opt.kind } : null),
        ...(opt.externalTool === true ? { externalTool: true } : null),
        ...(opt.requireFileSelection !== undefined ? { requireFileSelection: opt.requireFileSelection } : null),
        ...(opt.fileSelectionMode ? { fileSelectionMode: opt.fileSelectionMode } : null),
        ...(opt.minFileSelect !== undefined ? { minFileSelect: opt.minFileSelect } : null),
        ...(opt.maxFileSelect !== undefined ? { maxFileSelect: opt.maxFileSelect } : null),
        ...(opt.url ? { url: opt.url } : null),
    };
}
function normalizeComplexConfig(config, profile, modTypes) {
    if (!config) {
        return { configured: false, mode: 'simple', requirements: [], groups: [], allModIds: [] };
    }
    const groups = [];
    const requirements = [];
    const modIds = new Set();
    if (Array.isArray(config.groups)) {
        config.groups.forEach((rawGroup, groupIdx) => {
            const groupId = String(rawGroup.id || rawGroup.key || `${profile.scriptExtender.id}-group-${groupIdx}`);
            const options = (Array.isArray(rawGroup.options) ? rawGroup.options : [])
                .map((opt, optIdx) => buildOptionItem(opt, `${groupId}-${optIdx}`, profile, modTypes))
                .filter((item) => Boolean(item));
            if (options.length === 0)
                return;
            for (const opt of options)
                modIds.add(Number(opt.modId));
            groups.push({
                id: groupId,
                ...(rawGroup.title ? { title: rawGroup.title } : null),
                ...(rawGroup.description ? { description: rawGroup.description } : null),
                selectionMode: rawGroup.selectionMode === 'single' ? 'single' : 'multiple',
                ...(rawGroup.minSelect !== undefined ? { minSelect: rawGroup.minSelect } : null),
                ...(rawGroup.maxSelect !== undefined ? { maxSelect: rawGroup.maxSelect } : null),
                ...(rawGroup.required !== undefined ? { required: rawGroup.required } : null),
                options,
            });
        });
    }
    if (Array.isArray(config.requirements)) {
        config.requirements.forEach((rawOpt, optIdx) => {
            const item = buildOptionItem(rawOpt, `${profile.scriptExtender.id}-${optIdx}`, profile, modTypes);
            if (!item)
                return;
            modIds.add(Number(item.modId));
            requirements.push(item);
        });
    }
    return {
        configured: groups.length > 0 || requirements.length > 0,
        mode: config.mode || 'complex',
        ...(config.title ? { title: config.title } : null),
        ...(config.description ? { description: config.description } : null),
        ...(config.selectionMode ? { selectionMode: config.selectionMode } : null),
        ...(config.minSelect !== undefined ? { minSelect: config.minSelect } : null),
        ...(config.maxSelect !== undefined ? { maxSelect: config.maxSelect } : null),
        ...(config.required !== undefined ? { required: config.required } : null),
        requirements,
        groups,
        allModIds: [...modIds],
    };
}
export function createScriptExtenderRequirementSupport(profile, modTypes, resolveGamePath) {
    const complex = normalizeComplexConfig(profile.scriptExtender.requirementConfig, profile, modTypes);
    const validSimpleModId = parsePositiveIdString(profile.scriptExtender.requirementModId);
    const validSimpleFileId = parsePositiveIdString(profile.scriptExtender.requirementFileId);
    const requirementConfigured = complex.configured || Boolean(validSimpleModId);
    const getRequirementItems = () => {
        if (complex.configured)
            return complex.requirements;
        if (!validSimpleModId)
            return [];
        return [{
                key: profile.scriptExtender.id,
                name: profile.scriptExtender.name,
                modId: validSimpleModId,
                mod_id: validSimpleModId,
                ...(validSimpleFileId ? { fileId: validSimpleFileId } : null),
                modType: modTypes.scriptExtender,
                openModDetailDialog: profile.scriptExtender.openModDetailDialog === true,
                requirement: 'enabled',
            }];
    };
    const getRequirementGroups = () => (complex.configured ? complex.groups : []);
    const buildPayload = (gamePath) => {
        const requirements = getRequirementItems();
        const groups = getRequirementGroups();
        return {
            code: BETHESDA_REQUIRED_MODS_CODE,
            ...(complex.configured ? { mode: complex.mode } : null),
            ...(complex.title ? { title: complex.title } : null),
            ...(complex.description ? { description: complex.description } : null),
            ...(complex.selectionMode ? { selectionMode: complex.selectionMode } : null),
            ...(complex.minSelect !== undefined ? { minSelect: complex.minSelect } : null),
            ...(complex.maxSelect !== undefined ? { maxSelect: complex.maxSelect } : null),
            ...(complex.required !== undefined ? { required: complex.required } : null),
            gameId: profile.steamAppId,
            gamePath,
            requirements,
            ...(groups.length > 0 ? { groups } : null),
        };
    };
    const unsupportedStores = profile.unsupportedScriptExtenderPlatforms ?? DEFAULT_UNSUPPORTED_SCRIPT_EXTENDER_STORES;
    const isStoreUnsupported = (store) => (Boolean(store && unsupportedStores.includes(store)));
    const formatStoreLabel = (store) => (store === 'epic' ? 'Epic' : store === 'xbox' ? 'Xbox / Microsoft Store' : store.toUpperCase());
    const getStatus = async (gamePath) => {
        const resolvedGamePath = String(gamePath || (await resolveGamePath()) || '');
        const store = await detectBethesdaStore(resolvedGamePath || undefined, profile.activeStoreOverride);
        if (isStoreUnsupported(store)) {
            return {
                installed: false,
                gamePath: resolvedGamePath,
                loaderPath: '',
                requirementConfigured: false,
                requirements: [],
                unsupportedPlatform: store,
            };
        }
        const loaderPath = resolvedGamePath
            ? path.join(resolvedGamePath, profile.scriptExtender.loaderExe)
            : '';
        const installed = Boolean(loaderPath) && await isRegularFile(loaderPath);
        const groups = installed ? [] : getRequirementGroups();
        return {
            installed,
            gamePath: resolvedGamePath,
            loaderPath,
            requirementConfigured,
            requirements: installed ? [] : getRequirementItems(),
            ...(groups.length > 0 ? { groups } : null),
        };
    };
    const getRequiredMods = async (gamePath) => {
        const status = await getStatus(gamePath);
        if (status.unsupportedPlatform || status.installed || !requirementConfigured)
            return status;
        const payload = buildPayload(status.gamePath);
        return {
            ...status,
            ...(payload.mode ? { mode: payload.mode } : null),
            code: BETHESDA_REQUIRED_MODS_CODE,
            requirement: payload,
        };
    };
    const assertInstalledForInstructions = async (instructions) => {
        if (!needsScriptExtender(instructions, profile))
            return;
        const status = await getStatus();
        if (status.unsupportedPlatform) {
            throw Object.assign(new Error(`当前 ${formatStoreLabel(status.unsupportedPlatform)} 版本暂不支持 ${profile.scriptExtender.name}（${profile.scriptExtender.shortName}）脚本扩展插件，请仅安装材质、模型或常规 ESP/ESL 模组。`), {
                code: BETHESDA_PLATFORM_UNSUPPORTED_CODE,
                platform: status.unsupportedPlatform,
            });
        }
        if (!requirementConfigured || status.installed)
            return;
        throw Object.assign(new Error(`请先安装并启用 ${profile.scriptExtender.name}，再启用包含 ${profile.scriptExtender.shortName} DLL 插件的 Mod。`), {
            code: BETHESDA_REQUIRED_MODS_CODE,
            result: buildPayload(status.gamePath),
        });
    };
    const getLocalModFeatures = () => {
        if (isStoreUnsupported(profile.activeStoreOverride))
            return [];
        const modIds = complex.configured
            ? complex.allModIds
            : (validSimpleModId ? [Number(validSimpleModId)] : []);
        return modIds.map((modId) => ({
            modId,
            marked: true,
            mark: { type: 'prerequisite', label: '前置框架' },
        }));
    };
    return {
        requirementConfigured,
        getRequirementItems,
        getRequirementGroups,
        getStatus,
        getRequiredMods,
        assertInstalledForInstructions,
        getLocalModFeatures,
    };
}
