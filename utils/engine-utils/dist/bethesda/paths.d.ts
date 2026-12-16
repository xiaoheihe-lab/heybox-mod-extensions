import type { IExtensionContext } from 'heybox-mod-api';
import type { BethesdaGameProfile, BethesdaStore } from './types.js';
export declare function normalizeBethesdaStore(platform?: string): BethesdaStore | undefined;
export declare function detectBethesdaStore(gamePath?: string, activePlatform?: string): Promise<BethesdaStore>;
export declare function clearBethesdaKnownFoldersCache(): void;
export declare function expandWindowsEnvVars(raw: string, env?: NodeJS.ProcessEnv, homeDir?: string): string;
export declare function resolveMyGamesDir(profile: BethesdaGameProfile, gamePath?: string): Promise<string>;
export declare function resolveLocalAppDataDir(profile: BethesdaGameProfile, gamePath?: string): Promise<string>;
export declare function resolveArchiveInvalidationIniPath(profile: BethesdaGameProfile, gamePath?: string): Promise<string>;
export declare function resolvePrefsIniPath(profile: BethesdaGameProfile, gamePath?: string): Promise<string | undefined>;
export declare function resolvePluginsTxtPath(profile: BethesdaGameProfile, gamePath?: string): Promise<string>;
export declare function resolveLoadOrderTxtPath(profile: BethesdaGameProfile, gamePath?: string): Promise<string>;
export declare function readWindowsRegistryValue(subKey: string, valueName: string): Promise<string | undefined>;
export declare function discoverBethesdaGamePath(context: IExtensionContext, profile: BethesdaGameProfile, queryContext?: {
    platform?: string;
    gamePath?: string;
}): Promise<string | undefined>;
export declare function expandPathTemplate(template: string, gamePath: string): string;
