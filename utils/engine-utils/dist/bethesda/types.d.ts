import type { IExtensionContext, LoadOrderContext, LoadOrderEntry, LoadOrderModSnapshot } from 'heybox-mod-api';
export type BethesdaStore = 'steam' | 'gog' | 'epic' | 'xbox';
export type BethesdaPluginTxtFormat = 'fallout4' | 'original';
export type BethesdaBadgeTone = 'neutral' | 'info' | 'warning' | 'danger' | 'success';
export interface BethesdaLoadOrderBadge {
    label: string;
    tone?: BethesdaBadgeTone;
    title?: string;
}
export interface BethesdaLoadOrderAction {
    id: string;
    label: string;
    actionName: string;
    args?: unknown[];
}
export interface BethesdaToolInstallModSpec {
    source: 'heybox' | (string & {});
    modId: number | string;
    fileId?: number | string;
}
export type BethesdaRequirementMode = 'simple' | 'complex';
export type BethesdaRequirementSelectionMode = 'single' | 'multiple';
export interface BethesdaRequirementOptionSpec {
    id?: string;
    key?: string;
    modId: string | number;
    fileId?: string | number;
    fileIds?: Array<string | number>;
    label?: string;
    name?: string;
    description?: string;
    tag?: string;
    recommended?: boolean;
    defaultSelected?: boolean;
    disabled?: boolean;
    disabledReason?: string;
    kind?: 'mod' | 'tool';
    externalTool?: boolean;
    requirement?: 'installed' | 'enabled';
    requireFileSelection?: boolean;
    fileSelectionMode?: BethesdaRequirementSelectionMode;
    minFileSelect?: number;
    maxFileSelect?: number;
    url?: string;
}
export interface BethesdaRequirementGroupSpec {
    id?: string;
    key?: string;
    title?: string;
    description?: string;
    selectionMode: BethesdaRequirementSelectionMode;
    minSelect?: number;
    maxSelect?: number;
    required?: boolean;
    options: BethesdaRequirementOptionSpec[];
}
export interface BethesdaScriptExtenderRequirementConfig {
    mode?: BethesdaRequirementMode;
    title?: string;
    description?: string;
    selectionMode?: BethesdaRequirementSelectionMode;
    minSelect?: number;
    maxSelect?: number;
    required?: boolean;
    groups?: BethesdaRequirementGroupSpec[];
    requirements?: BethesdaRequirementOptionSpec[];
}
export interface BethesdaScriptExtenderSpec {
    id: string;
    name: string;
    shortName: string;
    loaderExe: string;
    dllPrefix: string;
    dataFolder: string;
    fomodTag: 'f4se' | 'skse' | 'fose';
    website: string;
    /** Optional Heybox platform modId for one-click prerequisite/toolbox installation. */
    requirementModId?: string;
    /** Optional Heybox platform fileId to pin a specific file inside requirementModId. */
    requirementFileId?: string;
    /** Optional complex prerequisite configuration (groups, mutually exclusive/multi-select modId-fileId options, multi-main-file selection). */
    requirementConfig?: BethesdaScriptExtenderRequirementConfig;
    /** Whether to open the mod detail dialog instead of auto-installing the main file (default false). */
    openModDetailDialog?: boolean;
}
export interface BethesdaExternalToolSpec {
    id: string;
    title: string;
    description: string;
    /** Candidate paths relative to gamePath or absolute/env-expanded (e.g. '%LOCALAPPDATA%/LOOT/LOOT.exe'). */
    candidatePaths: string[];
    /** Official/external download page URL (`https://`, `http://`, or `steam://`). */
    downloadUrl?: string;
    /** Display tier in Toolbox: `'core'` shows directly; `'optional'` (default) collapses when uninstalled & warning-free. */
    tier?: 'core' | 'optional';
    /** Optional in-app Mod install target (normal VFS mod visible in local mod list). */
    installMod?: BethesdaToolInstallModSpec;
    /** Whether closing this tool should re-sync Load Order from plugins.txt / loadorder.txt. */
    refreshLoadOrderAfterRun?: boolean;
    /** Optional relative-path regex on deployed mod files indicating this tool is recommended. */
    relevantFilePattern?: RegExp;
}
export interface BethesdaStoreFolderOverride {
    myGamesFolder?: string;
    localAppDataFolder?: string;
}
export interface BethesdaGameProfile {
    steamAppId: number;
    /** 可选 Epic Games Store CatalogNamespace 列表（与宿主 `epic` 源对齐）。 */
    epicCatalogNamespaces?: string[];
    /** 可选 Epic Games Store AppName 列表。 */
    epicAppNames?: string[];
    /** 明确不支持脚本扩展（如 SKSE64 / F4SE）的平台列表；默认 ['epic', 'xbox']。 */
    unsupportedScriptExtenderPlatforms?: BethesdaStore[];
    /** 内部派生字段：当前运行实例明确绑定的商店平台（优先于目录特征嗅探）。 */
    activeStoreOverride?: BethesdaStore;
    name: string;
    shortName: string;
    nexusGameDomainName: string;
    executable: string;
    launcherExecutable?: string;
    registrySubKey?: string;
    registryValueName?: string;
    myGamesFolder: string;
    localAppDataFolder: string;
    storeFolderOverrides?: Partial<Record<BethesdaStore, BethesdaStoreFolderOverride>>;
    envDocumentsKey?: string;
    envLocalAppDataKey?: string;
    archiveInvalidationIni: string;
    prefsIni?: string;
    requireEnableFileSelection?: boolean;
    mergeableIniNames?: string[];
    pluginTxtFormat: BethesdaPluginTxtFormat;
    cccFile?: string;
    nativePlugins: string[];
    nativePluginPatterns?: RegExp[];
    supportsEsl: boolean;
    maxFullPlugins: number;
    maxLightPlugins: number;
    minPluginRevision?: number;
    archiveExtension: '.ba2' | '.bsa';
    /** Expected binary archive header versions (e.g. `[105]` for Skyrim SE BSA, `[104, 103]` for Skyrim LE BSA, `[1, 7, 8]` for Fallout 4 BA2). */
    supportedArchiveVersions?: number[];
    vanillaArchivePrefixes: string[];
    scriptExtender: BethesdaScriptExtenderSpec;
    extraStopFolders?: string[];
    ignoreConflictFilenames?: string[];
    tools: BethesdaExternalToolSpec[];
}
export interface BethesdaPluginHeader {
    fileName: string;
    isMaster: boolean;
    isLight: boolean;
    isLocalized: boolean;
    isDummy: boolean;
    hasMasterFlag: boolean;
    hasLightFlag: boolean;
    formVersion: number;
    author: string;
    description: string;
    masterList: string[];
    parseFailed?: boolean;
}
export type BethesdaArchiveFormat = 'bsa' | 'ba2' | 'unknown';
export interface BethesdaArchiveHeader {
    fileName: string;
    format: BethesdaArchiveFormat;
    version: number;
    parseFailed?: boolean;
}
export interface BethesdaPluginRecord {
    id: string;
    fileName: string;
    ownerModKey: string;
    ownerModName?: string;
    external: boolean;
    native: boolean;
    enabled: boolean;
    ownerEnabled: boolean;
    header?: BethesdaPluginHeader;
    /** Associated `.bsa`/`.ba2` archives found in `Data/` for this plugin. */
    archives?: BethesdaArchiveHeader[];
    existsOnDisk: boolean;
}
export interface BethesdaLoadOrderEntry extends LoadOrderEntry {
    external?: boolean;
    locked?: boolean;
    indexLabel?: string;
    badges?: BethesdaLoadOrderBadge[];
    warning?: string;
    canToggle?: boolean;
}
export interface BethesdaLoadOrderContext extends LoadOrderContext {
    savedEnabled?: Record<string, boolean>;
    deploymentStatus?: string;
}
export interface BethesdaMergeContext {
    gamePath: string;
    targetPath: string;
    reason: 'enable' | 'disable' | 'reorder';
    baseFile?: string;
    previousFile?: string;
    liveFile: string;
    state?: Record<string, unknown>;
    files: Array<{
        modKey: string;
        path: string;
        metaInfo: Record<string, unknown>;
    }>;
}
export interface BethesdaMergeResult {
    data: string;
    encoding?: 'utf8' | 'utf16le';
    baseData?: string;
    state?: Record<string, unknown>;
}
export interface BethesdaToolContext {
    gamePath: string;
    mods: LoadOrderModSnapshot[];
    customExecutablePath?: string;
}
export interface BethesdaModToolRegistration {
    id: string;
    title: string;
    installMod?: BethesdaToolInstallModSpec;
    downloadUrl?: string;
    tier?: 'core' | 'optional';
    executable(context: BethesdaToolContext): Promise<{
        path: string;
        cwd?: string;
        args?: string[];
    }>;
    status?(context: BethesdaToolContext): Promise<Record<string, unknown>>;
    beforeRun?(context: BethesdaToolContext): Promise<void>;
    afterRun?(context: BethesdaToolContext & {
        exitCode: number | null;
    }): Promise<void>;
}
export interface BethesdaLoadOrderRegistration {
    id: string;
    gameId: number | string;
    title: string;
    usageInstructions?: string | string[];
    modTypes: string[];
    allowExternalEntries?: boolean;
    allowToggleEnabled?: boolean;
    actions?: BethesdaLoadOrderAction[];
    isModRelevant?(mod: LoadOrderModSnapshot): boolean | Promise<boolean>;
    deserializeLoadOrder(context: BethesdaLoadOrderContext): BethesdaLoadOrderEntry[] | Promise<BethesdaLoadOrderEntry[]>;
    validate?(previous: BethesdaLoadOrderEntry[], current: BethesdaLoadOrderEntry[], context: BethesdaLoadOrderContext): void | Promise<void>;
    serializeLoadOrder(entries: BethesdaLoadOrderEntry[], context: BethesdaLoadOrderContext): void | Promise<void>;
    onDidDeploy?(entries: BethesdaLoadOrderEntry[], context: BethesdaLoadOrderContext): void | Promise<void>;
}
export interface BethesdaGameLaunchHookRegistration {
    id: string;
    title: string;
    description: string;
    stage: 'before-launch' | 'after-exit';
    defaultEnabled?: boolean;
    order?: number;
    platforms?: string[];
    run(context: {
        readonly appid: number;
        readonly platform: string;
        readonly instanceKey: string;
        readonly gamePath: string;
        readonly mods: LoadOrderModSnapshot[];
        readonly stage: 'before-launch' | 'after-exit';
        readonly outcome?: {
            readonly reason: 'exited' | 'stopped' | 'terminated' | 'failed';
            readonly endedAt?: string;
            readonly durationMs?: number;
        };
    }): Promise<void> | void;
}
export type BethesdaRuntime = IExtensionContext & {
    registerLoadOrder(registration: BethesdaLoadOrderRegistration): void;
    registerFileMerge?(registration: {
        id: string;
        test(targetPath: string, gamePath: string): boolean | Promise<boolean>;
        merge(context: BethesdaMergeContext): BethesdaMergeResult | Promise<BethesdaMergeResult>;
    }): void;
    registerModTool?(registration: BethesdaModToolRegistration): void;
    registerGameLaunchHook?(registration: BethesdaGameLaunchHookRegistration): void;
};
export interface BethesdaModTypeIds {
    fomod: string;
    scriptExtender: string;
    enb: string;
    rootInjector: string;
    xsePlugin: string;
    data: string;
    root: string;
}
export declare function createBethesdaModTypeIds(steamAppId: number): BethesdaModTypeIds;
