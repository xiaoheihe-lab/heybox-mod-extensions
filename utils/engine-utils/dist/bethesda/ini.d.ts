import type { BethesdaGameProfile, BethesdaMergeContext, BethesdaMergeResult, BethesdaRuntime } from './types.js';
export interface IniChange {
    section: string;
    key: string;
    value: string | null;
}
export declare function iniKey(section: string, key: string): string;
export declare function parseIniValues(text: string): Map<string, IniChange>;
/**
 * Patches INI keys while preserving comments, formatting, and unrelated sections.
 */
export declare function patchIni(text: string, changes: Iterable<IniChange>): string;
export interface ArchiveInvalidationStatus {
    enabled: boolean;
    iniPath: string;
    prefsPath?: string;
    missingKeys: string[];
}
export declare function getArchiveInvalidationStatus(profile: BethesdaGameProfile, gamePath?: string): Promise<ArchiveInvalidationStatus>;
export declare function ensureBethesdaArchiveInvalidation(profile: BethesdaGameProfile, gamePath?: string): Promise<{
    updated: boolean;
    iniPath: string;
    prefsPath?: string;
}>;
export declare function isVanillaBethesdaArchive(profile: BethesdaGameProfile, fileName: string): boolean;
/**
 * Backdates vanilla `.bsa`/`.ba2` archives so loose mod files are always considered newer.
 * Best-effort: ignores ENOENT/EPERM errors.
 */
export declare function backdateVanillaArchives(profile: BethesdaGameProfile, gamePath: string): Promise<number>;
export declare function mergeBethesdaIni(context: BethesdaMergeContext, profile: BethesdaGameProfile): Promise<BethesdaMergeResult>;
export declare function registerBethesdaIniMergers(runtime: BethesdaRuntime, profile: BethesdaGameProfile, resolveGamePath: () => Promise<string | undefined>): void;
