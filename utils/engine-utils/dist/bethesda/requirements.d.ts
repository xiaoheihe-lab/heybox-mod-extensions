import type { LocalModFeature } from 'heybox-mod-api';
import type { BethesdaGameProfile, BethesdaModTypeIds } from './types.js';
export declare const BETHESDA_REQUIRED_MODS_CODE = "EXTENSION_REQUIRED_MODS_MISSING";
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
    key: string;
    name: string;
    modId: string;
    mod_id: string;
    modType: string;
    openModDetailDialog: boolean;
    requirement: 'enabled';
}
export interface BethesdaScriptExtenderRequirementStatus {
    installed: boolean;
    gamePath: string;
    loaderPath: string;
    requirementConfigured: boolean;
    requirements: BethesdaScriptExtenderRequirementItem[];
}
export declare function createScriptExtenderRequirementSupport(profile: BethesdaGameProfile, modTypes: BethesdaModTypeIds, resolveGamePath: () => Promise<string | undefined>): {
    requirementConfigured: boolean;
    getRequirementItems: () => BethesdaScriptExtenderRequirementItem[];
    getStatus: (gamePath?: string) => Promise<BethesdaScriptExtenderRequirementStatus>;
    getRequiredMods: (gamePath?: string) => Promise<BethesdaScriptExtenderRequirementStatus | {
        code: string;
        requirement: {
            code: string;
            gameId: number;
            gamePath: string;
            requirements: BethesdaScriptExtenderRequirementItem[];
        };
        installed: boolean;
        gamePath: string;
        loaderPath: string;
        requirementConfigured: boolean;
        requirements: BethesdaScriptExtenderRequirementItem[];
    }>;
    assertInstalledForInstructions: (instructions: readonly InstructionLike[]) => Promise<void>;
    getLocalModFeatures: () => LocalModFeature[];
};
export {};
