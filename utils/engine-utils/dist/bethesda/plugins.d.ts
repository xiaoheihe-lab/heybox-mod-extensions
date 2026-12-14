import type { BethesdaGameProfile, BethesdaLoadOrderBadge, BethesdaPluginHeader, BethesdaPluginRecord, BethesdaPluginTxtFormat } from './types.js';
export declare function isPluginFilename(fileName: string, supportsEsl: boolean): boolean;
export declare function pluginKey(fileName: string): string;
export declare function readNativePlugins(profile: BethesdaGameProfile, gamePath?: string): Promise<string[]>;
export interface ParsedPluginsTxtEntry {
    fileName: string;
    key: string;
    enabled: boolean;
}
export declare function parsePluginsTxt(text: string, format: BethesdaPluginTxtFormat): ParsedPluginsTxtEntry[];
export declare function parseLoadOrderTxt(text: string): string[];
export declare function serializePluginsTxt(plugins: Array<{
    fileName: string;
    enabled: boolean;
}>, format: BethesdaPluginTxtFormat, nativeSet: ReadonlySet<string>): string;
export declare function serializeLoadOrderTxt(plugins: Array<{
    fileName: string;
}>): string;
export declare function writeBethesdaPluginLists(profile: BethesdaGameProfile, gamePath: string, plugins: Array<{
    fileName: string;
    enabled: boolean;
}>, nativeSet: ReadonlySet<string>): Promise<void>;
export interface DiskPluginOrderState {
    orderedKeys: string[];
    enabledByKey: Map<string, boolean>;
}
export declare function readDiskPluginOrder(profile: BethesdaGameProfile, gamePath: string): Promise<DiskPluginOrderState>;
export declare function scanDataPlugins(profile: BethesdaGameProfile, gamePath: string): Promise<Map<string, {
    fileName: string;
    header: BethesdaPluginHeader;
}>>;
export interface PluginSlotDiagnostics {
    indexLabel: string;
    badges: BethesdaLoadOrderBadge[];
    warning?: string;
    fullIndex?: number;
    lightIndex?: number;
}
export declare function analyzePluginLoadOrder(plugins: BethesdaPluginRecord[], profile: BethesdaGameProfile): Map<string, PluginSlotDiagnostics>;
export declare function validatePluginOrder(plugins: Array<{
    fileName: string;
    enabled: boolean;
    native: boolean;
    isMaster: boolean;
    masterList: string[];
}>): void;
/**
 * Sorts Bethesda plugins deterministically:
 * 1. Official/native plugins locked at the top in canonical order
 * 2. Remaining Master-flagged plugins (.esm/.esl/ESM-flagged .esp), topologically sorted by MAST dependencies
 * 3. Remaining regular .esp plugins, topologically sorted by MAST dependencies
 */
export declare function autoSortPlugins<T extends {
    fileName: string;
    native: boolean;
    isMaster: boolean;
    masterList: string[];
}>(plugins: T[], nativeOrder: readonly string[]): T[];
