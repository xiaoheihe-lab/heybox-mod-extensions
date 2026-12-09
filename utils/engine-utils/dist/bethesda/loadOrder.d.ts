import type { BethesdaGameProfile, BethesdaLoadOrderContext, BethesdaLoadOrderEntry, BethesdaModTypeIds, BethesdaRuntime } from './types.js';
export declare const BETHESDA_LOAD_ORDER_PROVIDER_ID = "bethesda-plugins";
export declare const BETHESDA_PLUGINS_ATTRIBUTE = "bethesdaPluginFiles";
export declare const BETHESDA_SORT_ACTION_NAME = "sortBethesdaLoadOrder";
export declare const BETHESDA_DEPLOY_ACTION_NAME = "deployBethesdaLoadOrder";
export declare function deserializeBethesdaLoadOrder(context: BethesdaLoadOrderContext, profile: BethesdaGameProfile, options?: {
    preferDiskOrder?: boolean;
}): Promise<BethesdaLoadOrderEntry[]>;
export interface BethesdaLoadOrderController {
    syncFromDisk(): Promise<unknown>;
}
export declare function registerBethesdaLoadOrder(runtime: BethesdaRuntime, profile: BethesdaGameProfile, modTypes: BethesdaModTypeIds, resolveGamePath: () => Promise<string | undefined>): BethesdaLoadOrderController;
