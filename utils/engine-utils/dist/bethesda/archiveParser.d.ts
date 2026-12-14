import type { BethesdaArchiveHeader, BethesdaGameProfile } from './types.js';
export interface BethesdaArchiveCompatibility {
    compatible: boolean;
    badgeLabel?: string;
    reason?: string;
}
export interface BethesdaArchiveCompatibilityIssue {
    header: BethesdaArchiveHeader;
    badgeLabel: string;
    reason: string;
}
/**
 * Pure-JS Bethesda BSA / BA2 binary header parser (reads only the first 8 bytes, zero native deps).
 * - BSA magic: `BSA\0` + UInt32LE version (103 = Oblivion, 104 = FO3/FNV/Skyrim LE, 105 = Skyrim SE/AE/VR)
 * - BA2 magic: `BTDX` + UInt32LE version (1/7/8 = Fallout 4, 1/2/3 = Starfield)
 */
export declare function parseBethesdaArchiveHeaderBuffer(buf: Buffer, fileName: string): BethesdaArchiveHeader;
export declare function parseBethesdaArchiveHeader(filePath: string): Promise<BethesdaArchiveHeader>;
export declare function describeBethesdaArchiveOrigin(header: BethesdaArchiveHeader): string;
export declare function isBethesdaArchiveCompatible(header: BethesdaArchiveHeader, profile: BethesdaGameProfile): BethesdaArchiveCompatibility;
export declare function scanDataArchives(gamePath: string): Promise<Map<string, BethesdaArchiveHeader>>;
/**
 * Finds `.bsa`/`.ba2` archives in `Data/` that the Bethesda engine automatically loads
 * alongside `pluginFileName` (`<stem>.bsa` or `<stem> - <suffix>.bsa`).
 */
export declare function findPluginAssociatedArchives(pluginFileName: string, archives: ReadonlyMap<string, BethesdaArchiveHeader>): BethesdaArchiveHeader[];
export declare function findIncompatibleDataArchives(profile: BethesdaGameProfile, gamePath: string): Promise<BethesdaArchiveCompatibilityIssue[]>;
