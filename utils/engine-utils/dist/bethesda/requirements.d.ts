import type { LocalModFeature } from 'heybox-mod-api';
import type { BethesdaGameProfile, BethesdaModTypeIds, BethesdaRequirementMode, BethesdaRequirementSelectionMode, BethesdaStore } from './types.js';
export declare const BETHESDA_REQUIRED_MODS_CODE = "EXTENSION_REQUIRED_MODS_MISSING";
export declare const BETHESDA_PLATFORM_UNSUPPORTED_CODE = "EXTENSION_PLATFORM_UNSUPPORTED";
type InstructionLike = {
    type?: string;
    destination?: string;
};
/**
 * Returns true when an installer's deployment plan writes at least one xSE DLL plugin
 * (`Data/<F4SE|SKSE>/Plugins/*.dll`). Pure textures, meshes, and regular .esp/.esl mods return false.
 */
export declare function needsScriptExtender(instructions: readonly InstructionLike[], profile: BethesdaGameProfile): boolean;
export interface BethesdaScriptExtenderRequirementItem {
    id?: string;
    key: string;
    name: string;
    label?: string;
    description?: string;
    tag?: string;
    modId: string;
    mod_id: string;
    fileId?: string;
    fileIds?: string[];
    modType: string;
    openModDetailDialog: boolean;
    requirement: 'installed' | 'enabled';
    recommended?: boolean;
    defaultSelected?: boolean;
    disabled?: boolean;
    disabledReason?: string;
    kind?: 'mod' | 'tool';
    externalTool?: boolean;
    requireFileSelection?: boolean;
    fileSelectionMode?: BethesdaRequirementSelectionMode;
    minFileSelect?: number;
    maxFileSelect?: number;
    url?: string;
}
export interface BethesdaScriptExtenderRequirementGroup {
    id: string;
    title?: string;
    description?: string;
    selectionMode: BethesdaRequirementSelectionMode;
    minSelect?: number;
    maxSelect?: number;
    required?: boolean;
    options: BethesdaScriptExtenderRequirementItem[];
}
export interface BethesdaScriptExtenderRequirementPayload {
    code: typeof BETHESDA_REQUIRED_MODS_CODE;
    mode?: BethesdaRequirementMode;
    title?: string;
    description?: string;
    selectionMode?: BethesdaRequirementSelectionMode;
    minSelect?: number;
    maxSelect?: number;
    required?: boolean;
    gameId: number;
    gamePath: string;
    requirements: BethesdaScriptExtenderRequirementItem[];
    groups?: BethesdaScriptExtenderRequirementGroup[];
}
export interface BethesdaScriptExtenderRequirementStatus {
    installed: boolean;
    gamePath: string;
    loaderPath: string;
    requirementConfigured: boolean;
    requirements: BethesdaScriptExtenderRequirementItem[];
    groups?: BethesdaScriptExtenderRequirementGroup[];
}
export declare function createScriptExtenderRequirementSupport(profile: BethesdaGameProfile, modTypes: BethesdaModTypeIds, resolveGamePath: () => Promise<string | undefined>): {
    requirementConfigured: boolean;
    getRequirementItems: () => BethesdaScriptExtenderRequirementItem[];
    getRequirementGroups: () => BethesdaScriptExtenderRequirementGroup[];
    getStatus: (gamePath?: string) => Promise<BethesdaScriptExtenderRequirementStatus & {
        unsupportedPlatform?: BethesdaStore;
    }>;
    getRequiredMods: (gamePath?: string) => Promise<(BethesdaScriptExtenderRequirementStatus & {
        unsupportedPlatform?: BethesdaStore;
    }) | {
        code: string;
        requirement: BethesdaScriptExtenderRequirementPayload;
        mode?: BethesdaRequirementMode | undefined;
        installed: boolean;
        gamePath: string;
        loaderPath: string;
        requirementConfigured: boolean;
        requirements: BethesdaScriptExtenderRequirementItem[];
        groups?: BethesdaScriptExtenderRequirementGroup[];
        unsupportedPlatform?: BethesdaStore;
    }>;
    assertInstalledForInstructions: (instructions: readonly InstructionLike[]) => Promise<void>;
    getLocalModFeatures: () => LocalModFeature[];
};
export {};
