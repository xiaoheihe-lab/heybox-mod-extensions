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
export interface BethesdaScriptExtenderSpec {
    id: string;
    name: string;
    shortName: string;
    loaderExe: string;
    dllPrefix: string;
    dataFolder: string;
    fomodTag: 'f4se' | 'skse' | 'fose';
    website: string;
    /** Optional Heybox platform modId for one-click prerequisite installation when a Mod deploys xSE DLL plugins. */
    requirementModId?: string;
    /** Whether to open the mod detail dialog instead of auto-installing the main file (default false). */
    openModDetailDialog?: boolean;
}
export interface BethesdaExternalToolSpec {
    id: string;
    title: string;
    description: string;
    /** Candidate paths relative to gamePath or absolute/env-expanded (e.g. '%LOCALAPPDATA%/LOOT/LOOT.exe'). */
    candidatePaths: string[];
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
}
export interface BethesdaModToolRegistration {
    id: string;
    title: string;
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
export type BethesdaRuntime = IExtensionContext & {
    registerLoadOrder(registration: BethesdaLoadOrderRegistration): void;
    registerFileMerge?(registration: {
        id: string;
        test(targetPath: string, gamePath: string): boolean | Promise<boolean>;
        merge(context: BethesdaMergeContext): BethesdaMergeResult | Promise<BethesdaMergeResult>;
    }): void;
    registerModTool?(registration: BethesdaModToolRegistration): void;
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
