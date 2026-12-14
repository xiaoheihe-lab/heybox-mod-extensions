import { type FomodOutputInstruction, type ResolvedFomodDependencies } from '@heybox-mod-extensions/fomod-utils';
import type { BethesdaGameProfile, BethesdaModTypeIds, BethesdaRuntime } from './types.js';
export interface BethesdaCopyInstruction {
    type: 'copy';
    source: string;
    destination: string;
    verification?: 'exists';
    conflictPolicy?: 'overwrite';
}
export interface BethesdaInstallerResult {
    instructions: Array<BethesdaCopyInstruction | Record<string, unknown>>;
    modTypeId?: string;
    modType?: string;
}
export interface ArchiveEntry {
    source: string;
    relative: string;
    segments: string[];
    lowerSegments: string[];
    baseLower: string;
    extLower: string;
}
export interface BethesdaStoredArchiveRoot {
    schemaVersion: 1;
    filesFingerprint: string;
    prefix: string;
    targetId: 'data' | 'gameRoot';
    selectedFiles?: string[];
}
export interface BethesdaArchiveRootSelection {
    prefix: string;
    targetId: 'data' | 'gameRoot';
    selectedFiles?: string[];
}
export interface BethesdaInstallOptions {
    mod?: {
        modKey?: string;
        name?: string;
        version?: string;
    };
    storedArchiveRoot?: unknown;
    [key: string]: unknown;
}
export declare const BETHESDA_STOP_FOLDERS: Set<string>;
export declare function parseArchiveEntries(files: string[]): ArchiveEntry[];
export declare function resolveBethesdaFomodDependencies(profile: BethesdaGameProfile, gamePath: string | undefined, filePaths: string[]): Promise<ResolvedFomodDependencies>;
export declare function transformBethesdaFomodInstructions(instructions: FomodOutputInstruction[], profile: BethesdaGameProfile, myGamesDir?: string): Array<BethesdaCopyInstruction | Record<string, unknown>>;
export declare function isScriptExtenderArchive(files: string[], profile: BethesdaGameProfile): boolean;
export declare function buildScriptExtenderInstructions(files: string[], profile: BethesdaGameProfile): BethesdaCopyInstruction[];
export declare function isEnbArchive(files: string[]): boolean;
export declare function buildEnbInstructions(files: string[], profile: BethesdaGameProfile): BethesdaCopyInstruction[];
export declare function isRootInjectorArchive(files: string[], profile: BethesdaGameProfile): boolean;
export declare function buildRootInjectorInstructions(files: string[], profile: BethesdaGameProfile): BethesdaCopyInstruction[];
export declare function isBareXsePluginArchive(files: string[], profile: BethesdaGameProfile): boolean;
export declare function buildBareXsePluginInstructions(files: string[], profile: BethesdaGameProfile): BethesdaCopyInstruction[];
export interface BethesdaDataRootCandidate {
    /** Lowercase normalized prefix segments leading to the effective Data root (empty array = archive root). */
    prefixSegments: string[];
    /** Display label for multi-variant selection dialog. */
    label: string;
    /** Whether this root was explicitly named `Data`. */
    explicitData: boolean;
    /** Count of files underneath this root. */
    fileCount: number;
}
export declare function findBethesdaDataRoots(files: string[], profile: BethesdaGameProfile): BethesdaDataRootCandidate[];
export declare function isBethesdaDataArchive(files: string[], profile: BethesdaGameProfile): boolean;
export declare function buildBethesdaDataInstructions(files: string[], profile: BethesdaGameProfile, options?: {
    selectedPrefix?: string[];
    myGamesDir?: string;
}): BethesdaCopyInstruction[];
export declare function isBethesdaFallbackArchive(files: string[], _profile: BethesdaGameProfile): boolean;
export declare function buildBethesdaFallbackInstructions(files: string[], profile: BethesdaGameProfile, myGamesDir?: string): BethesdaCopyInstruction[];
export declare function computeArchiveFilesFingerprint(files: string[]): string;
export declare function shouldPromptBethesdaArchiveRoot(files: string[], profile: BethesdaGameProfile, myGamesDir?: string): boolean;
export declare function buildBethesdaCustomRootInstructions(files: string[], profile: BethesdaGameProfile, selection: BethesdaArchiveRootSelection, myGamesDir?: string): Array<BethesdaCopyInstruction | Record<string, unknown>>;
export declare function registerBethesdaInstallers(runtime: BethesdaRuntime, profile: BethesdaGameProfile, modTypes: BethesdaModTypeIds, resolveGamePath: () => Promise<string | undefined>, options?: {
    guardInstructions?: (instructions: ReadonlyArray<{
        type?: string;
        destination?: string;
    }>) => Promise<void>;
}): void;
