import { type BethesdaLoadOrderController } from './loadOrder.js';
import type { BethesdaGameProfile, BethesdaRuntime } from './types.js';
export declare const BETHESDA_ENABLE_ARCHIVE_INVALIDATION_ACTION = "enableBethesdaArchiveInvalidation";
export declare function registerBethesdaTools(runtime: BethesdaRuntime, profile: BethesdaGameProfile, resolveGamePath: () => Promise<string | undefined>, loadOrderController?: BethesdaLoadOrderController): void;
